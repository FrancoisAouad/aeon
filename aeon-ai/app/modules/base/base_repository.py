from contextlib import AbstractContextManager
from typing import Any, Callable, Type, TypeVar, Dict, List, Optional, Awaitable, AsyncContextManager

from sqlalchemy import select, func, update, delete
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload, defaultload, Load

from app.core.configs.config  import configs
from app.core.globals.exceptions import DuplicatedError, NotFoundError, AeonBaseError
from app.modules.base.base_model import BaseModel
from app.util.query_builder import dict_to_sqlalchemy_filter_options 


T = TypeVar("T", bound=BaseModel)
AsyncSessionFactory = Callable[..., AsyncContextManager[AsyncSession]]

class BaseRepository:
    def __init__(
        self, 
        session_factory: AsyncSessionFactory, 
        model: Type[T]
    ) -> None:
        """
        Initializes the repository with the async session factory and model type.
        """
        self.session_factory = session_factory
        self.model = model

    async def read_by_options(self, schema: Any, eager: bool = False) -> Dict[str, Any]:
        """
        Reads records based on filter schema, supporting pagination and eager loading.
        """
        async with self.session_factory() as session:
            schema_as_dict: Dict[str, Any] = schema.dict(exclude_none=True)
            
            stmt = select(self.model)
            
            filter_options = dict_to_sqlalchemy_filter_options(self.model, schema_as_dict)
            if filter_options is not None:
                stmt = stmt.where(filter_options)
            
            ordering: str = schema_as_dict.get("ordering", configs.ORDERING)
            sort_column = getattr(self.model, ordering.lstrip('-'))
            if ordering.startswith("-"):
                stmt = stmt.order_by(sort_column.desc())
            else:
                stmt = stmt.order_by(sort_column.asc())

            if eager:
                options: List[Load] = [
                    joinedload(getattr(self.model, eager_attr))
                    for eager_attr in getattr(self.model, "eagers", [])
                ]
                stmt = stmt.options(*options)

            count_stmt = select(func.count()).select_from(self.model).where(filter_options)
            total_count_result = await session.execute(count_stmt)
            total_count = total_count_result.scalar_one()

            page = schema_as_dict.get("page", configs.PAGE)
            page_size = schema_as_dict.get("page_size", configs.PAGE_SIZE)
            
            if page_size != "all":
                page_size = int(page_size) 
                stmt = stmt.limit(page_size).offset((page - 1) * page_size)

            result = await session.execute(stmt)
            founds = result.scalars().all() 

            return {
                "founds": founds,
                "search_options": {
                    "page": page,
                    "page_size": page_size,
                    "ordering": ordering,
                    "total_count": total_count,
                },
            }

    async def read_by_id(self, id: int, eager: bool = False) -> T:
        """Reads a single record by its primary ID."""
        async with self.session_factory() as session:
            stmt = select(self.model).where(self.model.id == id)
            
            if eager:
                options: List[Load] = [
                    joinedload(getattr(self.model, eager_attr))
                    for eager_attr in getattr(self.model, "eagers", [])
                ]
                stmt = stmt.options(*options)
                
            result = await session.execute(stmt)
            query: Optional[T] = result.scalars().first()
            
            if not query:
                raise NotFoundError(message=f"Resource not found with id: {id}")
            return query

    async def create(self, schema: Any) -> T:
        """Creates a new record and handles IntegrityError for duplicates."""
        async with self.session_factory() as session:
            query = self.model(**schema.dict())
            
            try:
                session.add(query)
                await session.commit()
                await session.refresh(query)
            except IntegrityError as e:
                await session.rollback() 
                raise DuplicatedError(message=f"Duplicate entry error: {str(e.orig)}")
            except Exception as e:
                await session.rollback()
                raise AeonBaseError(status_code=500, message=f"Database creation failed: {str(e)}")
                
            return query

    async def update(self, id: int, schema: Any) -> T:
        """Updates attributes present in the schema (partial update)."""
        async with self.session_factory() as session:
            stmt = (
                update(self.model)
                .where(self.model.id == id)
                .values(**schema.dict(exclude_none=True))
            )
            await session.execute(stmt)
            await session.commit()
            
            return await self.read_by_id(id)

    async def whole_update(self, id: int, schema: Any) -> T:
        """Updates all attributes in the schema (full update)."""
        async with self.session_factory() as session:
            stmt = (
                update(self.model)
                .where(self.model.id == id)
                .values(**schema.dict())
            )
            await session.execute(stmt)
            await session.commit()
            
            return await self.read_by_id(id)

    async def update_attr(self, id: int, column: str, value: Any) -> T:
        """Updates a single attribute by column name."""
        async with self.session_factory() as session:
            stmt = (
                update(self.model)
                .where(self.model.id == id)
                .values({column: value})
            )
            await session.execute(stmt)
            await session.commit()
            
            return await self.read_by_id(id)

    async def delete_by_id(self, id: int) -> None:
        """Deletes a record by its primary ID."""
        async with self.session_factory() as session:
            stmt = delete(self.model).where(self.model.id == id)
            
            result = await session.execute(stmt)
            
            if result.rowcount == 0:
                raise NotFoundError(message=f"Cannot delete: Resource not found with id: {id}")
                
            await session.commit()