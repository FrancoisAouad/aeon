from typing import Any, Dict, Optional
from fastapi import HTTPException, status

class AeonBaseError(HTTPException):
    """
    Base class for all custom application-specific exceptions.
    Ensures a consistent interface for raising business logic errors.
    """
    def __init__(
        self, 
        status_code: int,
        message: str = "An application error occurred.",
        headers: Optional[Dict[str, Any]] = None
    ) -> None:
        """
        Initializes the base exception.
        
        Args:
            status_code: The HTTP status code to return.
            message: The specific detail message for the error.
            headers: Optional headers to include in the response.
        """
        super().__init__(status_code=status_code, detail=message, headers=headers)


class DuplicatedError(AeonBaseError):
    """
    Raised when an attempt is made to create a resource that already exists.
    Maps to HTTP Status 409 Conflict.
    """
    def __init__(
        self, 
        message: str = "Resource already exists.",
        headers: Optional[Dict[str, Any]] = None
    ) -> None:
        super().__init__(status.HTTP_409_CONFLICT, message, headers)


class AuthError(AeonBaseError):
    """
    Raised when a request is forbidden, typically due to insufficient permissions
    or unauthorized access after authentication failure (401 is for missing auth).
    Maps to HTTP Status 403 Forbidden.
    """
    def __init__(
        self, 
        message: str = "Authentication failed or permissions denied.",
        headers: Optional[Dict[str, Any]] = None
    ) -> None:
        super().__init__(status.HTTP_403_FORBIDDEN, message, headers)


class NotFoundError(AeonBaseError):
    """
    Raised when a requested resource (e.g., User, Post, File) could not be found.
    Maps to HTTP Status 404 Not Found.
    """
    def __init__(
        self, 
        message: str = "Resource not found.",
        headers: Optional[Dict[str, Any]] = None
    ) -> None:
        super().__init__(status.HTTP_404_NOT_FOUND, message, headers)


class ValidationError(AeonBaseError):
    """
    Raised when request data fails business logic validation (not Pydantic validation).
    Maps to HTTP Status 422 Unprocessable Entity.
    """
    def __init__(
        self, 
        message: str = "Request data failed validation.",
        headers: Optional[Dict[str, Any]] = None
    ) -> None:
        super().__init__(status.HTTP_422_UNPROCESSABLE_ENTITY, message, headers)