from typing import Optional
from dependency_injector.wiring import Provide, inject
from fastapi import Depends
from pydantic import ValidationError, SecretStr 
from jose import jwt, JWTError

from app.core.configs.config  import configs
from app.core.service_factory import ServiceFactory
from app.core.globals.exceptions import AuthError
# from app.core.configs.security import ALGORITHM, JWTBearer 
from app.modules.users.user_schema import User
from app.modules.auth.auth_schema import Payload
from app.modules.users.user_service import UserService

async def get_current_user(
    token: str = "Depends(JWTBearer())",
    service: UserService = Depends(Provide[ServiceFactory.services.user_service]), 
) -> User:
    """
    Validates the JWT token, decodes the payload, and retrieves the User object 
    from the database asynchronously.
    """
    secret_key_value = configs.SECRET_KEY.get_secret_value() 

    try:
        payload = jwt.decode(token, secret_key_value, algorithms=["ALGORITHM"])
        token_data = Payload(**payload)
        
    except (JWTError, ValidationError, AttributeError):
        raise AuthError(message="Invalid or malformed authentication token.")

    current_user: User = await service.get_by_id(token_data.id) 
    
    if not current_user:
        raise AuthError(message="Authenticated user not found in the system.")
        
    return current_user


async def get_current_active_user(current_user: User = Depends(get_current_user)) -> User:
    """
    Dependency that ensures the current user is active.
    """
    if not current_user.is_active:
        raise AuthError(message="User account is inactive. Please contact support.")
    return current_user


async def get_current_super_user(current_user: User = Depends(get_current_active_user)) -> User:
    """
    Dependency that ensures the current user is active AND is a superuser.
    
    NOTE: We now chain this dependency from get_current_active_user for consolidation.
    """
    if not current_user.is_superuser:
        raise AuthError(message="Authorization failed: Superuser privileges required.")
    return current_user

async def get_current_user_with_no_exception(
    token_user: Optional[User] = Depends(get_current_user),
) -> Optional[User]:
    """
    Dependency that attempts to get the current user but returns None on failure.
    
    This is achieved by wrapping the main dependency in a try/except in the route 
    or by creating a wrapper function that swallows AuthError. 
    """
    try:
        return await get_current_user(token_user)
    except AuthError:
        return None