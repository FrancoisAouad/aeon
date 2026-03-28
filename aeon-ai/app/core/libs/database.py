import logging
from contextlib import asynccontextmanager 
from typing import Any, AsyncGenerator, Callable

from sqlalchemy.ext.asyncio import (
    create_async_engine, 
    AsyncSession, 
    AsyncEngine
)
from sqlalchemy.ext.declarative import as_declarative, declared_attr
from sqlalchemy.orm import sessionmaker

logger = logging.getLogger(__name__)

@as_declarative()
class BaseModel:
    """
    Base class which provides automated table name
    and primary key type to all declarative models.
    """
    id: Any
    __name__: str

    @declared_attr
    def __tablename__(cls) -> str:
        """
        Generates __tablename__ automatically from class name 
        (e.g., 'User' -> 'user', 'FileContent' -> 'filecontent').
        """
        return cls.__name__.lower()

class Database:
    """
    A Singleton class responsible for managing the asynchronous SQLAlchemy 
    Engine and providing a scoped Session Factory.
    
    This class is intended to be initialized once in the Dependency Injection ServiceFactory.
    """
    def __init__(self, db_url: str) -> None:
        """
        Initializes the asynchronous database engine.
        
        Args:
            db_url (str): The connection string (must use 'postgresql+asyncpg://').
        """
        self._engine: AsyncEngine = create_async_engine(
            db_url, 
            echo=False,  # Set to True for debugging SQL queries
            pool_recycle=3600, # Recycle connections after one hour
        )
        
        self._session_factory: Callable[..., AsyncSession] = sessionmaker(
            self._engine, 
            autocommit=False,
            autoflush=False,
            expire_on_commit=False, # Keep objects loaded after commit
            class_=AsyncSession,
        )
        
    async def initialize(self) -> None:
        """
        Establishes the connection and verifies the database schema is present.
        Called during FastAPI startup event.
        """
        logger.info("Initializing database connection pool.")
        async with self._engine.begin() as conn:
            await conn.run_sync(BaseModel.metadata.create_all)
        logger.info("Database schema validated/created successfully.")

    async def dispose(self) -> None:
        """
        Disposes of the engine, closing all open database connections.
        Called during FastAPI shutdown event.
        """
        logger.info("Disposing of database engine and closing connections.")
        await self._engine.dispose()
    
    @property
    def session(self) -> Callable[..., AsyncGenerator[AsyncSession, None]]:
        """
        Provides an asynchronous context manager for session management.
        
        Usage:
            async with db.session() as session:
                result = await session.execute(...)
        """
        @asynccontextmanager 
        async def session_context() -> AsyncGenerator[AsyncSession, None]:
            session: AsyncSession = self._session_factory()
            try:
                yield session
                await session.commit()
            except Exception:
                await session.rollback()
                raise
            finally:
                await session.close()
                
        return session_context