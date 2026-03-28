"""
Enterprise dependency injection decorator with comprehensive logging.
This content was originally provided as middleware.py.
"""
import asyncio
import time
import logging
from functools import wraps
from typing import Any, Callable, TypeVar, cast

from dependency_injector.wiring import inject as di_inject

from app.core.configs.logging_config import (
    correlation_id_var,
    log_database_query
)

class BaseService:
    pass 
    
logger = logging.getLogger(__name__)

F = TypeVar('F', bound=Callable[..., Any])


# The core decorator logic that combines DI and Logging/Metrics
def handle_service_cleanup(func: F) -> F:
    """
    Unified decorator for dependency-injected functions with enterprise logging.
    """
    # Note: di_inject handles wiring based on type hints
    @di_inject
    @wraps(func)
    async def async_wrapper(*args, **kwargs) -> Any:
        
        func_name = func.__name__
        module_name = func.__module__
        correlation_id = correlation_id_var.get() or "no-correlation" 
        
        start_time = time.perf_counter()
        
        logger.debug(
            f"Executing {func_name}",
            extra={
                "event_type": "function_start",
                "function": func_name,
                "module": module_name,
                "correlation_id": correlation_id,
                "kwargs_keys": list(kwargs.keys())
            }
        )
        
        result = None
        
        try:
            if asyncio.iscoroutinefunction(func):
                result = await func(*args, **kwargs)
            else:
                loop = asyncio.get_event_loop()
                result = await loop.run_in_executor(None, func, *args, **kwargs)
            
            duration_ms = (time.perf_counter() - start_time) * 1000
            
            logger.info(
                f"{func_name} completed successfully",
                extra={
                    "event_type": "function_success",
                    "duration_ms": round(duration_ms, 2),
                }
            )
            
        except Exception as e:
            duration_ms = (time.perf_counter() - start_time) * 1000
            
            logger.error(
                f"{func_name} failed with {type(e).__name__}",
                extra={
                    "event_type": "function_error",
                    "duration_ms": round(duration_ms, 2),
                    "exception_type": type(e).__name__,
                },
                exc_info=True
            )
            raise
        
        finally:
            pass 
        
        return result
    
    return cast(F, async_wrapper)

inject = handle_service_cleanup