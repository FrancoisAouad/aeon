"""
ASGIMiddleware for structured logging of all incoming HTTP requests.

Sets the correlation ID context variable for end-to-end tracing.
"""
import time
import logging
import uuid
from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.requests import Request
from starlette.responses import Response, JSONResponse 
from starlette import status 
from starlette.types import ASGIApp

from app.core.configs.logging_config import correlation_id_var, log_api_request 
from app.core.configs.config import configs 

logger = logging.getLogger("app.api") 

class APILoggingMiddleware(BaseHTTPMiddleware):
    """
    Middleware that logs the access details of every API request, 
    calculates latency, and sets the Correlation ID context variable.
    """
    async def dispatch(
        self, request: Request, call_next: RequestResponseEndpoint
    ) -> Response:
        
        correlation_id = request.headers.get("X-Correlation-ID") or str(uuid.uuid4())
        token = correlation_id_var.set(correlation_id)
        
        start_time = time.perf_counter()
        response: Response
        
        try:
            response = await call_next(request)
            
        except Exception as ex:
            logger.error(
                f"Request failed with unhandled exception: {ex.__class__.__name__}", 
                exc_info=True,
                extra={"correlation_id": correlation_id}
            )
            
            response = JSONResponse(
                {"detail": "Internal Server Error"}, 
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
            
            raise 
            
        finally:
            process_time = time.perf_counter() - start_time
            duration_ms = round(process_time * 1000, 2)
            
            status_code = getattr(response, 'status_code', status.HTTP_500_INTERNAL_SERVER_ERROR)

            log_api_request(
                logger=logger,
                method=request.method,
                endpoint=request.url.path,
                status_code=status_code, 
                duration_ms=duration_ms,
                correlation_id=correlation_id,
                client_host=request.client.host if request.client else "unknown"
            )
            
            correlation_id_var.reset(token)

        return response