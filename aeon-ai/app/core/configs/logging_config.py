"""
Simplified, robust logging configuration for the application.

Defines custom formatters/filters for structured JSON output and uses Python's
standard dictConfig for setup, maximizing stability and readability.
"""
import logging
import logging.config
import re
import time
import functools
import asyncio
from contextvars import ContextVar
from typing import Any, Optional, Callable, TypeVar, Dict
from datetime import datetime, timezone

from pythonjsonlogger import jsonlogger


# =====================================================================
# A. CORE LOGGING COMPONENTS (FORMATTERS, FILTERS, CONTEXT)
# =====================================================================

F = TypeVar('F', bound=Callable[..., Any])

correlation_id_var: ContextVar[Optional[str]] = ContextVar("correlation_id", default=None)
request_id_var: ContextVar[Optional[str]] = ContextVar("request_id", default=None)
user_id_var: ContextVar[Optional[str]] = ContextVar("user_id", default=None)


class CorrelationIdFilter(logging.Filter):
    """Inject correlation_id, request_id, and user_id into every log record."""
    def filter(self, record: logging.LogRecord) -> bool:
        record.correlation_id = correlation_id_var.get() or "no-correlation-id"
        record.request_id = request_id_var.get() or "no-request-id"
        record.user_id = user_id_var.get() or "anonymous"
        return True


class ServiceContextFilter(logging.Filter):
    """Add service metadata (name, version, environment) to all logs."""
    def __init__(self, service_name: str, version: str, environment: str, name: str = ""):
        super().__init__(name)
        self.service_name = service_name
        self.version = version
        self.environment = environment
    
    def filter(self, record: logging.LogRecord) -> bool:
        record.service_name = self.service_name
        record.service_version = self.version
        record.environment = self.environment
        return True


class PIISanitizerFilter(logging.Filter):
    """Sanitize Personally Identifiable Information from logs."""
    
    EMAIL_PATTERN = re.compile(r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b')
    JWT_PATTERN = re.compile(r'\beyJ[A-Za-z0-9_-]*\.eyJ[A-Za-z0-9_-]*\.[A-Za-z0-9_-]*\b')
    
    def _sanitize(self, text: str) -> str:
        text = self.EMAIL_PATTERN.sub('***EMAIL_REDACTED***', text)
        text = self.JWT_PATTERN.sub('***JWT_REDACTED***', text)
        return text
    
    def filter(self, record: logging.LogRecord) -> bool:
        record.msg = self._sanitize(str(record.msg))
        if record.args:
            record.args = tuple(
                self._sanitize(str(arg)) if isinstance(arg, str) else arg 
                for arg in record.args
            )
        return True


class EnhancedJsonFormatter(jsonlogger.JsonFormatter):
    """Custom JSON formatter with enhanced metadata fields, preserving JSON output structure."""
    
    def add_fields(self, log_record: dict, record: logging.LogRecord, message_dict: dict) -> None:
        super().add_fields(log_record, record, message_dict)
        
        log_record.pop('color_message', None)

        log_record["@timestamp"] = datetime.fromtimestamp(
            record.created, tz=timezone.utc
        ).isoformat(timespec='milliseconds')
        
        log_record["severity"] = {"level": record.levelname}
        
        log_record["source"] = {
            "file": record.pathname,
            "line": record.lineno,
            "function": record.funcName
        }
        
        log_record["runtime"] = {
            "process_id": record.process,
            "thread_name": record.threadName
        }
        
        if hasattr(record, "service_name"):
            log_record["service"] = {
                "name": record.service_name,
                "version": record.service_version,
                "environment": record.environment
            }
        
        if hasattr(record, "correlation_id"):
            log_record["trace"] = {
                "correlation_id": record.correlation_id,
                "request_id": getattr(record, "request_id", None),
                "user_id": getattr(record, "user_id", None)
            }


# =====================================================================
# D. LOGGING DECORATORS AND HELPERS
# =====================================================================

def log_execution_time(tag_or_logger: Optional[Any] = None):
    """
    Decorator to log the execution time of sync and async functions.
    Handles optional Logger object OR string tag gracefully.
    """
    def decorator(func: F) -> F:
        # 1. Determine the logger instance and any tag
        func_logger: logging.Logger
        tag: Optional[str] = None
        
        if isinstance(tag_or_logger, logging.Logger):
            # Case 1: Logger object passed explicitly (@log_execution_time(logger))
            func_logger = tag_or_logger
        elif isinstance(tag_or_logger, str):
            # Case 2: String tag passed (@inject_with_metrics("tag"))
            tag = tag_or_logger
            func_logger = logging.getLogger(func.__module__) # Default to module logger
        else:
            # Case 3: No argument passed (@log_execution_time())
            func_logger = logging.getLogger(func.__module__)
        
        @functools.wraps(func)
        async def async_wrapper(*args, **kwargs):
            start = time.perf_counter()
            try:
                result = await func(*args, **kwargs)
                duration_ms = (time.perf_counter() - start) * 1000
                func_logger.debug(f"{func.__name__} executed in {duration_ms:.2f}ms", extra={"metric_tag": tag})
                return result
            except Exception as e:
                duration_ms = (time.perf_counter() - start) * 1000
                func_logger.error(f"{func.__name__} failed after {duration_ms:.2f}ms", exc_info=True, extra={"metric_tag": tag})
                raise
        
        @functools.wraps(func)
        def sync_wrapper(*args, **kwargs):
            start = time.perf_counter()
            try:
                result = func(*args, **kwargs)
                duration_ms = (time.perf_counter() - start) * 1000
                func_logger.debug(f"{func.__name__} executed in {duration_ms:.2f}ms", extra={"metric_tag": tag})
                return result
            except Exception as e:
                duration_ms = (time.perf_counter() - start) * 1000
                func_logger.error(f"{func.__name__} failed after {duration_ms:.2f}ms", exc_info=True, extra={"metric_tag": tag})
                raise
            
        return async_wrapper if asyncio.iscoroutinefunction(func) else sync_wrapper
    return decorator


def log_api_request(logger: logging.Logger, method: str, endpoint: str, 
                    status_code: int, duration_ms: float, **kwargs):
    """Log API request with structured metadata."""
    logger.info(
        f"{method} {endpoint} - {status_code}",
        extra={
            "method": method,
            "endpoint": endpoint,
            "status_code": status_code,
            "duration_ms": duration_ms,
            "event_type": "api_request",
            **kwargs
        }
    )


def log_database_query(logger: logging.Logger, query_type: str, 
                       duration_ms: float, rows_affected: int = 0, **kwargs):
    """Log database query with performance metrics."""
    logger.debug(
        f"DB Query: {query_type}",
        extra={
            "query_type": query_type,
            "duration_ms": duration_ms,
            "rows_affected": rows_affected,
            "event_type": "database_query",
            **kwargs
        }
    )


def log_external_api_call(logger: logging.Logger, service: str, 
                         endpoint: str, status_code: int, duration_ms: float, **kwargs):
    """Log external API calls for observability."""
    logger.info(
        f"External API: {service} - {endpoint}",
        extra={
            "external_service": service,
            "endpoint": endpoint,
            "status_code": status_code,
            "duration_ms": duration_ms,
            "event_type": "external_api_call",
            **kwargs
        }
    )

inject_with_metrics = log_execution_time


# =====================================================================
# B. STATIC DICT CONFIGURATION (The simple setup logic)
# =====================================================================

def get_logging_config(service_name: str, version: str, environment: str) -> Dict[str, Any]:
    """
    Returns the complete logging configuration dictionary.
    """
    module_path = __name__

    return {
        "version": 1,
        "disable_existing_loggers": False,
        
        "formatters": {
            "enhanced_json": {
                "()": f"{module_path}.EnhancedJsonFormatter", 
            },
        },
        
        "filters": {
            "correlation_id": {
                "()": f"{module_path}.CorrelationIdFilter",
            },
            "service_context": {
                "()": f"{module_path}.ServiceContextFilter",
                "service_name": service_name, 
                "version": version, 
                "environment": environment
            },
            "pii_sanitizer": {
                "()": f"{module_path}.PIISanitizerFilter",
            }
        },
        
        "handlers": {
            "console": {
                "class": "logging.StreamHandler",
                "formatter": "enhanced_json", 
                "filters": ["correlation_id", "service_context", "pii_sanitizer"],
                "stream": "ext://sys.stderr",
            },
        },
        
        "root": {
            "handlers": ["console"],
            "level": "INFO",
        },
        
        "loggers": {
            "uvicorn.access": {"level": "WARNING", "handlers": ["console"], "propagate": False},
            "sqlalchemy.engine": {"level": "WARNING", "handlers": ["console"], "propagate": False},
            "asyncio": {"level": "WARNING", "handlers": ["console"], "propagate": False},
            "app": {"level": "INFO", "propagate": False, "handlers": ["console"]},
        }
    }


# =====================================================================
# C. APPLICATION ENTRY POINT FUNCTION
# =====================================================================

def configure_app_logging(service_name: str, version: str, environment: str) -> None:
    """
    Main function to configure logging using dictConfig.
    """
    root_logger = logging.getLogger()
    if root_logger.hasHandlers():
        root_logger.handlers.clear()
        
    config = get_logging_config(service_name, version, environment)
    logging.config.dictConfig(config)

    logging.getLogger("app").info(
        f"Application logging configured for {service_name} (Env: {environment})."
    )