"""
Service decorator combining conditional DI wiring with execution logging.
"""
from __future__ import annotations

import asyncio
import logging
import time
from functools import wraps
from typing import Any, Callable, TypeVar, cast, get_type_hints

from dependency_injector.wiring import Provide, inject as di_inject

from app.core.configs.logging_config import correlation_id_var

logger = logging.getLogger(__name__)

F = TypeVar("F", bound=Callable[..., Any])


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def _needs_wiring(func: Callable) -> bool:
    """
    Returns True only when the function has at least one ``Provide[...]``
    annotation — the sole condition under which ``@di_inject`` is required.

    Checking at decoration time (not call time) means zero overhead per
    invocation and no spurious DIWiringWarning on un-wired functions.
    """
    try:
        hints = get_type_hints(func, include_extras=True)
    except Exception:
        return False

    return any(
        hasattr(hint, "__class__") and isinstance(hint, type(Provide[None]))  # type: ignore[valid-type]
        for hint in hints.values()
    )


# ---------------------------------------------------------------------------
# Decorator
# ---------------------------------------------------------------------------


def inject(func: F) -> F:
    """
    Decorator that:
      1. Wires ``dependency_injector`` **only** when ``Provide[...]`` markers
         are present in the signature (suppresses DIWiringWarning otherwise).
      2. Logs execution start, success, and failure with duration.
      3. Handles both ``async def`` and plain ``def`` functions.
    """
    # Conditionally apply DI wiring
    wired = di_inject(func) if _needs_wiring(func) else func

    if asyncio.iscoroutinefunction(func):

        @wraps(func)
        async def async_wrapper(*args: Any, **kwargs: Any) -> Any:
            return await _run_with_logging(wired, args, kwargs, is_async=True)

        return cast(F, async_wrapper)

    else:

        @wraps(func)
        def sync_wrapper(*args: Any, **kwargs: Any) -> Any:
            return asyncio.get_event_loop().run_until_complete(
                _run_with_logging(wired, args, kwargs, is_async=False)
            )

        return cast(F, sync_wrapper)


# ---------------------------------------------------------------------------
# Shared execution + logging logic
# ---------------------------------------------------------------------------


async def _run_with_logging(
    func: Callable,
    args: tuple,
    kwargs: dict,
    *,
    is_async: bool,
) -> Any:
    name = func.__name__
    correlation_id = correlation_id_var.get() or "no-correlation"
    t0 = time.perf_counter()

    logger.debug(
        "%s started",
        name,
        extra={
            "event":          {"action": "function_start"},
            "function":       name,
            "module":         func.__module__,
            "correlation_id": correlation_id,
        },
    )

    try:
        result = await func(*args, **kwargs) if is_async else await asyncio.get_running_loop().run_in_executor(None, func, *args)
        logger.debug(
            "%s completed in %.2fms",
            name,
            (time.perf_counter() - t0) * 1_000,
            extra={"event": {"action": "function_success"}},
        )
        return result

    except Exception:
        logger.error(
            "%s failed after %.2fms",
            name,
            (time.perf_counter() - t0) * 1_000,
            extra={"event": {"action": "function_error"}},
            exc_info=True,
        )
        raise