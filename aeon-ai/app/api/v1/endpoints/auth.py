from dependency_injector.wiring import Provide
from fastapi import APIRouter, Depends

from app.util.decorators import inject
from app.modules.users.user_schema import User

router = APIRouter(
    prefix="/auth",
    tags=["auth"],
)

@router.get("/me", response_model=User)
@inject
async def get_me() -> User:
    """
    Retrieves the detailed profile information for the currently authenticated and active user.
    """
    return "Hello world"