from dependency_injector.wiring import Provide
from fastapi import APIRouter, Depends
from typing import List, Dict, Any

from app.core.service_factory import ServiceFactory
from app.core.dependencies import get_current_super_user 
from app.util.decorators import inject 
from app.modules.base.base_schema import Blank

from app.modules.users.user_schema import (
    UserFilter,
    FindUserResult,
    UserUpdate,
    User,
    UserCreate
)
from app.modules.users.user_service import UserService

router = APIRouter(prefix="/user", tags=["user"])


@router.get("", response_model=FindUserResult)
@inject
async def get_user_list(
    find_query: UserFilter = Depends(), 
    service: UserService = Depends(Provide[ServiceFactory.services.user_service]),
    current_user: User = Depends(get_current_super_user), 
) -> FindUserResult:
    """
    Retrieves a list of users, supporting filtering, pagination, and ordering. (Superuser required)
    """
    return await service.get_list(find_query)


@router.get("/{user_id}", response_model=User)
@inject
async def get_user(
    user_id: int,
    service: UserService = Depends(Provide[ServiceFactory.services.user_service]),
    current_user: User = Depends(get_current_super_user),
) -> User:
    """
    Retrieves a single user by ID. (Superuser required)
    """
    return await service.get_by_id(user_id)


@router.post("", response_model=User)
@inject
async def create_user(
    user: UserCreate, 
    service: UserService = Depends(Provide[ServiceFactory.services.user_service]),
    current_user: User = Depends(get_current_super_user),
) -> User:
    """
    Creates a new user record. (Superuser required)
    """
    return await service.add(user)


@router.patch("/{user_id}", response_model=User)
@inject
async def update_user(
    user_id: int,
    user: UserUpdate, 
    service: UserService = Depends(Provide[ServiceFactory.services.user_service]),
    current_user: User = Depends(get_current_super_user),
) -> User:
    """
    Partially updates an existing user record. (Superuser required)
    """
    return await service.patch(user_id, user)


@router.delete("/{user_id}", response_model=Blank)
@inject
async def delete_user(
    user_id: int,
    service: UserService = Depends(Provide[ServiceFactory.services.user_service]),
    current_user: User = Depends(get_current_super_user),
) -> Blank:
    """
    Deletes a user record by ID. (Superuser required)
    """
    await service.remove_by_id(user_id)
    return Blank()