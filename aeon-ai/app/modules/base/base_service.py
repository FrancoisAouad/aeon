from typing import TypeVar, Type, Generic, List, Optional
from pydantic import BaseModel, Field
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.ext.declarative import DeclarativeMeta

from app.modules.base.base_repository import BaseRepository, AsyncSessionFactory
from app.util.query_builder import dict_to_sqlalchemy_filter_options 

ModelType = TypeVar("ModelType", bound=DeclarativeMeta)
CreateSchemaType = TypeVar("CreateSchemaType", bound=BaseModel)
UpdateSchemaType = TypeVar("UpdateSchemaType", bound=BaseModel)
FindSchemaType = TypeVar("FindSchemaType", bound=BaseModel)
ResultSchemaType = TypeVar("ResultSchemaType", bound=BaseModel)

class BaseService(Generic[ModelType, CreateSchemaType, UpdateSchemaType, FindSchemaType, ResultSchemaType]):
    """
    Generic asynchronous service class providing standard CRUD operations.
    
    Attributes:
        repository: An instance of the BaseRepository customized for ModelType.
    """

    def __init__(
        self, 
        session_factory: AsyncSessionFactory, 
        model: Type[ModelType], 
    ):
        """
        Initializes the service by setting up its associated asynchronous repository.
        """
        self.repository: BaseRepository[ModelType] = BaseRepository(
            session_factory=session_factory, 
            model=model
        )
        self.model = model

    async def get_by_id(self, id: int) -> ModelType:
        """Fetch a single record by its primary key ID."""
        record = await self.repository.read_by_id(id)
        if not record:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"{self.model.__name__} with id {id} not found."
            )
        return record

    async def get_list(self, find_query: FindSchemaType) -> ResultSchemaType:
        """Fetch a list of records with filtering, pagination, and ordering."""
        
        filter_options = dict_to_sqlalchemy_filter_options(
            self.model, find_query.model_dump(exclude_none=True)
        )
        
        records, total_count = await self.repository.read_by_options(
            filter_options=filter_options,
            page=find_query.page,
            page_size=find_query.page_size,
            ordering=find_query.ordering
        )
        
        return {
            "items": records,
            "total_count": total_count,
            "page": find_query.page,
            "page_size": find_query.page_size
        }

    async def add(self, create_schema: CreateSchemaType) -> ModelType:
        """Create a new record from a Pydantic schema."""
        return await self.repository.create(create_schema.model_dump())

    async def patch(self, id: int, update_schema: UpdateSchemaType) -> ModelType:
        """Partially update an existing record by ID."""
        existing_record = await self.get_by_id(id)
        update_data = update_schema.model_dump(exclude_unset=True)
        updated_record = await self.repository.update(existing_record, update_data)
        
        return updated_record

    async def remove_by_id(self, id: int) -> None:
        """Delete a record by its primary key ID."""
        await self.get_by_id(id) 
        await self.repository.delete_by_id(id)

BaseServiceType = BaseService