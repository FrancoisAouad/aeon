from typing import List, Optional, Any
from pydantic import BaseModel, Field, SecretStr
from app.modules.base.base_schema import FindBase, ModelBaseInfo, SearchOptions 

class PartialUpdateMixin(BaseModel):
    """
    Mixin to generate a partial schema where all original fields are optional.
    This is the Pydantic V2-safe way to achieve the 'AllOptional' effect 
    for inherited schemas without using complex metaclasses.
    """
    def __init__(self, **kwargs):
        super().__init__(**kwargs)

class BaseUser(BaseModel):
    """
    Core attributes of a User record.
    Used for creation/update operations where the database ID is not yet known.
    """
    email: str = Field(..., description="The user's unique email address.")
    user_token: str = Field(..., description="A unique token identifying the user (e.g., UUID/session ID).")
    name: str = Field(..., description="The user's display name.")
    is_active: bool = Field(True, description="Account status flag.")
    is_superuser: bool = Field(False, description="Administrative privileges flag.")
    
    model_config = {
        "from_attributes": True 
    }


class UserCreate(BaseUser):
    """
    Schema used for initial user creation (POST). 
    Requires password, which is usually hashed by the service layer.
    """
    password: SecretStr = Field(..., description="The user's plaintext password.")


class User(ModelBaseInfo, BaseUser): 
    """
    The full User schema, combining ModelBaseInfo (ID, dates) with BaseUser attributes.
    Used for READ/RETRIEVAL operations (database models and API responses).
    All fields are REQUIRED by default in a read operation.
    """
    pass
class UserUpdate(BaseModel):
    """
    Schema for updating a user record (PATCH/PUT). 
    All fields are explicitly set to Optional for partial updates.
    """
    email: Optional[str] = Field(None, description="The user's unique email address.")
    user_token: Optional[str] = Field(None, description="A unique token identifying the user.")
    name: Optional[str] = Field(None, description="The user's display name.")
    is_active: Optional[bool] = Field(None, description="Account status flag.")
    is_superuser: Optional[bool] = Field(None, description="Administrative privileges flag.")
    password: Optional[SecretStr] = Field(None, description="New password hash.")

class UserFilter(FindBase):
    """
    Schema used for filtering user records (API query parameters).
    Combines BaseUser attributes with pagination/ordering (FindBase).
    All filter fields are optional.
    """
    email: Optional[str] = Field(None, description="Filter: User's email address.")
    user_token: Optional[str] = Field(None, description="Filter: User token.")
    name: Optional[str] = Field(None, description="Filter: User display name.")
    is_active: Optional[bool] = Field(None, description="Filter: Account status.")
    is_superuser: Optional[bool] = Field(None, description="Filter: Administrative status.")
    
    email__eq: Optional[str] = Field(None, description="Filter: Exact match for email address.")


class FindUserResult(BaseModel):
    """
    Standardized schema for the response of a search endpoint.
    """
    founds: Optional[List[User]] = Field(None, description="List of User objects found.")
    search_options: Optional[SearchOptions] = Field(None, description="Pagination and total count metadata.")