from datetime import datetime
from typing import List, Optional, Union, Any, Dict

from pydantic import BaseModel, Field, conint, conlist
from app.core.configs.config  import configs

class ModelBaseInfo(BaseModel):
    """
    Base schema for metadata fields present on all database models.
    """
    id: int = Field(..., description="The unique primary key identifier.")
    created_at: datetime = Field(..., description="Timestamp of creation.")
    updated_at: datetime = Field(..., description="Timestamp of the last update.")
    
    class Config:
        frozen = True 


class FindBase(BaseModel):
    """
    Base schema for pagination and ordering parameters used in API query strings.
    """
    ordering: Optional[str] = Field(
        default=configs.ORDERING, 
        description="Field used for sorting results (e.g., 'name' for ASC, '-id' for DESC)."
    )
    page: Optional[conint(ge=1)] = Field(
        default=configs.PAGE, 
        description="The page number to retrieve (must be >= 1)."
    )
    page_size: Optional[Union[conint(ge=1), str]] = Field(
        default=configs.PAGE_SIZE, 
        description="Number of results per page, or 'all' to retrieve every record."
    )


class SearchOptions(FindBase):
    """
    Finalized search options returned as part of the API response, includes total count.
    """
    total_count: Optional[int] = Field(
        default=None, 
        description="The total number of unfiltered records found in the database."
    )
    
    class Config:
        frozen = True


class FindResult(BaseModel):
    """
    Standardized schema for all API list endpoints.
    """
    founds: Optional[List[Any]] = Field(
        default=[], 
        description="List of found records (model schemas)."
    )
    search_options: Optional[SearchOptions] = Field(
        default=None, 
        description="Metadata detailing pagination and total count."
    )


class FindDateRange(BaseModel):
    """
    Schema for date range filters typically used in query parameters.
    """
    created_at__lt: Optional[str] = Field(
        default=None, 
        description="Filter: Created before this date/time (ISO 8601 string)."
    )
    created_at__lte: Optional[str] = Field(
        default=None, 
        description="Filter: Created on or before this date/time (ISO 8601 string)."
    )
    created_at__gt: Optional[str] = Field(
        default=None, 
        description="Filter: Created after this date/time (ISO 8601 string)."
    )
    created_at__gte: Optional[str] = Field(
        default=None, 
        description="Filter: Created on or after this date/time (ISO 8601 string)."
    )


class Blank(BaseModel):
    """
    A placeholder schema used when a function or endpoint requires a Pydantic model 
    but accepts no parameters (e.g., internal triggers or simple GETs).
    """
    pass