from datetime import timedelta
from typing import List, Dict, Any, Optional

from app.core.configs.config  import configs
from app.core.globals.exceptions import AuthError, DuplicatedError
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