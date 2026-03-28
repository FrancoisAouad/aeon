from dependency_injector.wiring import Provide
from fastapi import APIRouter, Depends
from typing import Dict, Any

from app.core.service_factory import ServiceFactory
from app.core.dependencies import get_current_active_user
from app.util.decorators import inject
from app.modules.auth.auth_schema import SignIn, SignInResponse, SignUp
from app.modules.users.user_schema import User
from app.modules.auth.auth_service import AuthService

router = APIRouter(
    prefix="/auth",
    tags=["auth"],
)


@router.post("/sign-in", response_model=SignInResponse)
@inject
async def sign_in(
    user_info: SignIn, 
    service: AuthService = Depends(Provide[ServiceFactory.services.auth_service]) 
) -> Dict[str, Any]:
    """
    Handles user authentication. Takes email and password, returns JWT token and user info.
    """
    return await service.sign_in(user_info)


@router.post("/sign-up", response_model=User)
@inject
async def sign_up(
    user_info: SignUp, 
    service: AuthService = Depends(Provide[ServiceFactory.services.auth_service])
) -> User:
    """
    Registers a new user account.
    """
    return await service.sign_up(user_info)


@router.get("/me", response_model=User)
@inject
async def get_me(
    current_user: User = Depends(get_current_active_user)
) -> User:
    """
    Retrieves the detailed profile information for the currently authenticated and active user.
    """
    return current_user