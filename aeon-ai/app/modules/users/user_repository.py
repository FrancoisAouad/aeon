from contextlib import AbstractContextManager
from typing import Callable, AsyncContextManager
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Final

from app.modules.users.user_schema import User
from app.modules.base.base_repository import BaseRepository
AsyncSessionFactory = Callable[..., AsyncContextManager[AsyncSession]]

class UserRepository(BaseRepository):
    """
    Concrete repository for the User entity.
    """
    def __init__(self, session_factory: AsyncSessionFactory):
        """
        Initializes the UserRepository with the asynchronous session factory.

        Args:
            session_factory: A callable that returns an asynchronous context manager 
                             yielding an AsyncSession.
        """
        # Store the async factory
        self.session_factory: Final[AsyncSessionFactory] = session_factory
        
        # Pass the factory and the User model to the asynchronous BaseRepository
        super().__init__(session_factory, User)