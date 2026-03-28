from datetime import timedelta
from typing import List, Dict, Any, Optional

from app.core.configs.config  import configs
from app.core.globals.exceptions import AuthError, DuplicatedError
from app.core.configs.security import create_access_token, get_password_hash, verify_password 
from app.modules.users.user_schema import User
from app.modules.users.user_repository import UserRepository
from app.modules.auth.auth_schema import Payload, SignIn, SignUp
from app.modules.users.user_schema import UserFilter, User as UserSchema
from app.modules.base.base_service import BaseService
from app.util.hash import get_rand_hash 

class AuthService(BaseService):
    """
    Service layer for user authentication and authorization.
    """
    def __init__(self, user_repository: UserRepository):
        self.user_repository = user_repository
        super().__init__(user_repository) 

    async def sign_in(self, sign_in_info: SignIn) -> Dict[str, Any]:
        """
        Authenticates a user by email and password and generates a JWT.
        """
        find_user = UserFilter(email__eq=sign_in_info.email) 
        
        search_result = await self.user_repository.read_by_options(find_user)
        user_list: List[User] = search_result["founds"]

        if len(user_list) != 1:
            raise AuthError(message="Incorrect email or password.")
            
        found_user = user_list[0]
        
        if not found_user.is_active:
            raise AuthError(message="Account is inactive. Please contact support.")
            
        password_str: str = sign_in_info.password.get_secret_value() 
        
        if not verify_password(password_str, found_user.password):
            raise AuthError(message="Incorrect email or password.") 

        user_info_schema = UserSchema.model_validate(found_user, from_attributes=True) 

        payload = Payload(
            id=user_info_schema.id,
            email=user_info_schema.email,
            name=user_info_schema.name,
            is_superuser=user_info_schema.is_superuser,
        )
        
        token_lifespan = timedelta(minutes=configs.ACCESS_TOKEN_EXPIRE_MINUTES)
        
        access_token, expiration_datetime_str = create_access_token(
            payload.model_dump(),
            token_lifespan
        )
        
        sign_in_result = {
            "access_token": access_token,
            "expiration": expiration_datetime_str,
            "user_info": user_info_schema,
        }
        return sign_in_result

    async def sign_up(self, user_info: SignUp) -> UserSchema:
        """
        Registers a new user, hashes the password, and persists the record.
        """
        
        user_token = get_rand_hash() 
        
        user_data = user_info.model_dump(exclude_none=True, exclude={'password'})
        user_data.update(
            is_active=True, 
            is_superuser=False, 
            user_token=user_token
        )
        
        new_user = User(**user_data) 
        
        password_str: str = user_info.password.get_secret_value()
        new_user.password = get_password_hash(password_str)
        
        created_user: User = await self.user_repository.create(new_user)
        
        return UserSchema.model_validate(created_user, from_attributes=True)