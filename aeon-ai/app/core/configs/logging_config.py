"""
Logging Configuration
=====================
Single-module logging setup for ELK/Loki ingestion.

Design goals
------------
* All output is **structured JSON** — every log line is a valid JSON object
  readable by Logstash, Fluentd, or the Loki Docker driver.
* Fields follow the **Elastic Common Schema (ECS)** so dashboards and
  Kibana queries work without custom index mappings.
* Context (correlation / request / user IDs) travels via ``contextvars``
  so async handlers automatically attach the right trace data.
* PII (emails, JWTs) is scrubbed before any bytes leave the process.
* Decorators remain drop-in compatible: ``@log_execution_time(logger)``
  and ``@inject_with_metrics("tag")`` both still work.

Entry point
-----------
Call ``configure_logging`` once at application startup — before the ASGI
server starts serving requests — typically in ``main.py`` or ``lifespan``:

.. code-block:: python

    from app.core.configs.logging_config import configure_logging
    configure_logging(service_name="aeon", version="1.0.0", environment="production")

Context injection (middleware example)
---------------------------------------
.. code-block:: python

    from app.core.configs.logging_config import correlation_id_var, request_id_var
    import uuid

    @app.middleware("http")
    async def attach_trace_ids(request: Request, call_next):
        token_c = correlation_id_var.set(request.headers.get("X-Correlation-Id", str(uuid.uuid4())))
        token_r = request_id_var.set(str(uuid.uuid4()))
        try:
            return await call_next(request)
        finally:
            correlation_id_var.reset(token_c)
            request_id_var.reset(token_r)
"""

from __future__ import annotations

import asyncio
import functools
import logging
import logging.config
import re
import time
from contextvars import ContextVar
from datetime import datetime, timezone
from typing import Any, Callable, Optional, TypeVar

from pythonjsonlogger import jsonlogger


# ---------------------------------------------------------------------------
# Type aliases
# ---------------------------------------------------------------------------

F = TypeVar("F", bound=Callable[..., Any])


# ---------------------------------------------------------------------------
# A. Request context — propagated automatically through async call chains
# ---------------------------------------------------------------------------

correlation_id_var: ContextVar[Optional[str]] = ContextVar("correlation_id", default=None)
request_id_var:     ContextVar[Optional[str]] = ContextVar("request_id",     default=None)
user_id_var:        ContextVar[Optional[str]] = ContextVar("user_id",         default=None)


# ---------------------------------------------------------------------------
# B. Filters
# ---------------------------------------------------------------------------


class _CorrelationFilter(logging.Filter):
    """
    Injects trace context into every log record.

    ECS fields emitted: ``trace.id``, ``transaction.id``, ``user.id``.
    """

    def filter(self, record: logging.LogRecord) -> bool:
        record.trace_id       = correlation_id_var.get() or "no-correlation-id"
        record.transaction_id = request_id_var.get()     or "no-request-id"
        record.user_id        = user_id_var.get()        or "anonymous"
        return True


class _ServiceContextFilter(logging.Filter):
    """
    Stamps every record with static service metadata.

    ECS fields emitted: ``service.name``, ``service.version``,
    ``service.environment``.
    """

    __slots__ = ("_name", "_version", "_env")

    def __init__(self, service_name: str, version: str, environment: str) -> None:
        super().__init__()
        self._name    = service_name
        self._version = version
        self._env     = environment

    def filter(self, record: logging.LogRecord) -> bool:
        record.service_name    = self._name
        record.service_version = self._version
        record.service_env     = self._env
        return True


class _PIISanitizerFilter(logging.Filter):
    """
    Redacts emails and JWTs from the rendered message before it is serialised.

    Operates on ``record.msg`` and ``record.args`` so the substitution
    happens regardless of which formatter is in use.
    """

    _EMAIL = re.compile(r"\b[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}\b")
    _JWT   = re.compile(r"\beyJ[A-Za-z0-9_\-]*\.eyJ[A-Za-z0-9_\-]*\.[A-Za-z0-9_\-]*\b")

    def filter(self, record: logging.LogRecord) -> bool:
        record.msg = self._redact(str(record.msg))
        if record.args:
            record.args = tuple(
                self._redact(str(a)) if isinstance(a, str) else a
                for a in record.args
            )
        return True

    def _redact(self, text: str) -> str:
        text = self._EMAIL.sub("[EMAIL]",  text)
        text = self._JWT.sub(  "[JWT]",    text)
        return text


# ---------------------------------------------------------------------------
# C. Formatter — ECS-compliant JSON
# ---------------------------------------------------------------------------


class _ECSJsonFormatter(jsonlogger.JsonFormatter):
    """
    Emits JSON structured according to the Elastic Common Schema (ECS).

    Key ECS mappings
    ----------------
    Python record field           → ECS path
    ─────────────────────────────────────────
    created (epoch float)         → @timestamp
    levelname                     → log.level
    name                          → log.logger
    pathname + lineno + funcName  → log.origin
    process + thread              → process
    service_name / version / env  → service
    trace_id / transaction_id     → trace / transaction
    user_id                       → user.id

    The ``message`` key is kept as-is — ELK ingest pipelines expect it
    at the top level.
    """

    # Fields already promoted to the ECS structure; remove them from the root.
    _COLLAPSE: frozenset[str] = frozenset({
        "asctime", "created", "exc_info", "exc_text", "filename",
        "funcName", "levelname", "levelno", "lineno", "module",
        "msecs", "message", "msg", "name", "pathname", "process",
        "processName", "relativeCreated", "stack_info", "thread",
        "threadName",
        # custom attrs promoted below
        "service_name", "service_version", "service_env",
        "trace_id", "transaction_id", "user_id",
        "color_message",            # uvicorn injects this
    })

    def add_fields(
        self,
        log_record: dict,
        record: logging.LogRecord,
        message_dict: dict,
    ) -> None:
        super().add_fields(log_record, record, message_dict)

        # ── @timestamp ────────────────────────────────────────────────
        log_record["@timestamp"] = datetime.fromtimestamp(
            record.created, tz=timezone.utc
        ).isoformat(timespec="milliseconds")

        # ── log (ECS) ─────────────────────────────────────────────────
        log_record["log"] = {
            "level":  record.levelname.lower(),
            "logger": record.name,
            "origin": {
                "file":     {"name": record.filename, "path": record.pathname},
                "function": record.funcName,
                "line":     record.lineno,
            },
        }

        # ── process (ECS) ─────────────────────────────────────────────
        log_record["process"] = {
            "pid":    record.process,
            "thread": {"name": record.threadName},
        }

        # ── service (ECS) ─────────────────────────────────────────────
        if hasattr(record, "service_name"):
            log_record["service"] = {
                "name":        record.service_name,
                "version":     record.service_version,
                "environment": record.service_env,
            }

        # ── trace / transaction / user (ECS) ──────────────────────────
        if hasattr(record, "trace_id"):
            log_record["trace"]       = {"id": record.trace_id}
            log_record["transaction"] = {"id": record.transaction_id}
            log_record["user"]        = {"id": record.user_id}

        # ── error (ECS) — populated on exc_info records ───────────────
        if record.exc_info and record.exc_info[0] is not None:
            exc_type, exc_val, _ = record.exc_info
            log_record["error"] = {
                "type":    exc_type.__name__ if exc_type else "Unknown",
                "message": str(exc_val),
            }

        # ── strip fields already promoted above ───────────────────────
        for key in self._COLLAPSE:
            log_record.pop(key, None)


# ---------------------------------------------------------------------------
# D. Decorators
# ---------------------------------------------------------------------------


def log_execution_time(tag_or_logger: Any = None) -> Callable[[F], F]:
    """
    Times a sync or async function and logs duration at DEBUG level.

    Accepts three calling conventions (all remain valid):

    .. code-block:: python

        @log_execution_time(logger)          # explicit Logger instance
        @log_execution_time("my_metric")     # string tag → module logger
        @log_execution_time()                # no-arg → module logger
    """
    def decorator(func: F) -> F:
        if isinstance(tag_or_logger, logging.Logger):
            fn_logger = tag_or_logger
            tag: Optional[str] = None
        elif isinstance(tag_or_logger, str):
            fn_logger = logging.getLogger(func.__module__)
            tag = tag_or_logger
        else:
            fn_logger = logging.getLogger(func.__module__)
            tag = None

        extra = {"metric_tag": tag} if tag else {}

        @functools.wraps(func)
        async def _async(*args: Any, **kwargs: Any) -> Any:
            t0 = time.perf_counter()
            try:
                result = await func(*args, **kwargs)
                fn_logger.debug(
                    "%s completed in %.2fms",
                    func.__qualname__,
                    (time.perf_counter() - t0) * 1_000,
                    extra=extra,
                )
                return result
            except Exception:
                fn_logger.error(
                    "%s failed after %.2fms",
                    func.__qualname__,
                    (time.perf_counter() - t0) * 1_000,
                    exc_info=True,
                    extra=extra,
                )
                raise

        @functools.wraps(func)
        def _sync(*args: Any, **kwargs: Any) -> Any:
            t0 = time.perf_counter()
            try:
                result = func(*args, **kwargs)
                fn_logger.debug(
                    "%s completed in %.2fms",
                    func.__qualname__,
                    (time.perf_counter() - t0) * 1_000,
                    extra=extra,
                )
                return result
            except Exception:
                fn_logger.error(
                    "%s failed after %.2fms",
                    func.__qualname__,
                    (time.perf_counter() - t0) * 1_000,
                    exc_info=True,
                    extra=extra,
                )
                raise

        return _async if asyncio.iscoroutinefunction(func) else _sync  # type: ignore[return-value]

    # Allow @log_execution_time without parentheses when passed a function
    if callable(tag_or_logger) and not isinstance(tag_or_logger, logging.Logger):
        result = decorator(tag_or_logger)  # type: ignore[arg-type]
        return result  # type: ignore[return-value]

    return decorator  # type: ignore[return-value]


# Alias kept for backwards compatibility with existing usages
inject_with_metrics = log_execution_time


# ---------------------------------------------------------------------------
# E. Structured event helpers (optional — use where you need rich fields)
# ---------------------------------------------------------------------------


def log_api_request(
    logger: logging.Logger,
    method: str,
    endpoint: str,
    status_code: int,
    duration_ms: float,
    **extra: Any,
) -> None:
    """Emits a structured ``api_request`` event record."""
    logger.info(
        "%s %s → %d",
        method,
        endpoint,
        status_code,
        extra={
            "event": {"action": "api_request"},
            "http": {
                "request":  {"method": method.upper()},
                "response": {"status_code": status_code},
            },
            "url":         {"path": endpoint},
            "duration_ms": duration_ms,
            **extra,
        },
    )


def log_db_query(
    logger: logging.Logger,
    query_type: str,
    duration_ms: float,
    rows_affected: int = 0,
    **extra: Any,
) -> None:
    """Emits a structured ``db_query`` event record."""
    logger.debug(
        "db %s — %d rows in %.2fms",
        query_type,
        rows_affected,
        duration_ms,
        extra={
            "event":       {"action": "db_query"},
            "db":          {"operation": query_type},
            "duration_ms": duration_ms,
            "rows":        rows_affected,
            **extra,
        },
    )


def log_external_call(
    logger: logging.Logger,
    service: str,
    endpoint: str,
    status_code: int,
    duration_ms: float,
    **extra: Any,
) -> None:
    """Emits a structured ``external_api_call`` event record."""
    logger.info(
        "ext %s %s → %d",
        service,
        endpoint,
        status_code,
        extra={
            "event":       {"action": "external_api_call"},
            "service":     {"target": {"name": service, "address": endpoint}},
            "http":        {"response": {"status_code": status_code}},
            "duration_ms": duration_ms,
            **extra,
        },
    )


# ---------------------------------------------------------------------------
# F. Config factory
# ---------------------------------------------------------------------------

_MODULE = __name__  


def _build_config(service_name: str, version: str, environment: str) -> dict:
    """Returns a ``logging.config.dictConfig``-compatible dictionary."""
    return {
        "version":                  1,
        "disable_existing_loggers": False,

        "formatters": {
            "ecs_json": {
                "()": f"{_MODULE}._ECSJsonFormatter",
                # Only ``message`` at root — everything else is under ECS keys.
                "format": "%(message)s",
            },
        },

        "filters": {
            "correlation":   {"()": f"{_MODULE}._CorrelationFilter"},
            "service":       {
                "()":          f"{_MODULE}._ServiceContextFilter",
                "service_name": service_name,
                "version":     version,
                "environment": environment,
            },
            "pii_sanitizer": {"()": f"{_MODULE}._PIISanitizerFilter"},
        },

        "handlers": {
            "console": {
                "class":     "logging.StreamHandler",
                "formatter": "ecs_json",
                "filters":   ["correlation", "service", "pii_sanitizer"],
                "stream":    "ext://sys.stderr",
            },
        },

        "root": {
            "handlers": ["console"],
            "level":    "INFO",
        },

        "loggers": {
            # ── application code ──────────────────────────────────────
            "app": {
                "handlers":  ["console"],
                "level":     "DEBUG" if environment == "development" else "INFO",
                "propagate": False,
            },

            # ── web server ────────────────────────────────────────────
            "uvicorn":        {"handlers": ["console"], "level": "INFO",    "propagate": False},
            "uvicorn.access": {"handlers": ["console"], "level": "WARNING", "propagate": False},
            "uvicorn.error":  {"handlers": ["console"], "level": "WARNING", "propagate": False},

            # ── database ──────────────────────────────────────────────
            # query issues — SQLAlchemy echoes full SQL at this level.
            "sqlalchemy.engine": {"handlers": ["console"], "level": "WARNING", "propagate": False},
            "sqlalchemy.pool":   {"handlers": ["console"], "level": "WARNING", "propagate": False},

            # ── noisy third-party libs ────────────────────────────────
            "asyncio":             {"handlers": ["console"], "level": "WARNING", "propagate": False},
            "grpc":                {"handlers": ["console"], "level": "WARNING", "propagate": False},
            "grpc._cython.cygrpc": {"handlers": ["console"], "level": "WARNING", "propagate": False},
        },
    }


# ---------------------------------------------------------------------------
# G. Public entry point
# ---------------------------------------------------------------------------


def configure_logging(
    service_name: str,
    version: str,
    environment: str,
) -> None:
    """
    Configure application-wide JSON logging for ELK/Loki ingestion.

    Safe to call multiple times — clears existing root handlers first.

    Args:
        service_name: Logical service name  (e.g. ``"aeon-backend"``).
        version:      Semantic version       (e.g. ``"1.2.3"``).
        environment:  Deployment environment (``"development"`` enables
                      DEBUG level on the ``app`` namespace).
    """
    root = logging.getLogger()
    if root.handlers:
        root.handlers.clear()

    logging.config.dictConfig(_build_config(service_name, version, environment))

    logging.getLogger("app").info(
        "Logging configured",
        extra={
            "event":   {"action": "logging_configured"},
            "service": {"name": service_name, "version": version, "environment": environment},
        },
    )