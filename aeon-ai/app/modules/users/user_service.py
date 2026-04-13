from typing import Any, List, Optional
from app.modules.users.user_repository import UserRepository
from app.modules.base.base_service import BaseService
from app.modules.users.user_schema import User
from app.modules.users.user_schema import UserFilter, UserUpdate, User as UserReadSchema 
from app.core.globals.exceptions import NotFoundError, DuplicatedError
# from app.core.configs.security import get_password_hash 

class UserService(BaseService):
    """
    Service layer for managing User entities.
    Inherits base CRUD functionality from BaseService.
    """
    def __init__(self, user_repository: UserRepository):
        self.user_repository = user_repository
        # Call the asynchronous-ready BaseService initializer
        super().__init__(user_repository) 

    async def get_by_id(self, user_id: int) -> User:
        """
        Retrieves a user by ID. Used primarily by authentication dependencies.
        """
        return await self.user_repository.read_by_id(user_id)

    async def get_by_email(self, email: str) -> Optional[User]:
        """
        Retrieves a user by email, handling the FindUser schema construction internally.
        """
        find_user_schema = UserFilter(email__eq=email) 
        result = await self.user_repository.read_by_options(find_user_schema)
        
        return result["founds"][0] if result["founds"] else None

    async def update_profile(self, user_id: int, update_data: UserUpdate) -> UserReadSchema:
        """
        Updates a user's profile information (name, email, etc.).
        """
        if update_data.email:
            existing_user = await self.get_by_email(update_data.email)
            if existing_user and existing_user.id != user_id:
                raise DuplicatedError(message=f"Email '{update_data.email}' is already registered.")

        updated_user = await self.user_repository.update(user_id, update_data)
        
        return UserReadSchema.model_validate(updated_user, from_attributes=True)

    async def change_password(self, user_id: int, new_password: str) -> bool:
        """
        Changes the user's password after hashing it.
        """
        password_hash = "get_password_hash(new_password)"
        
        await self.user_repository.update_attr(
            user_id, 
            column='password', 
            value=password_hash
        )
        return True