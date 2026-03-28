from sqlmodel import Field, SQLModel, Relationship
from typing import Optional, List
from app.modules.base.base_model import BaseModel

class User(BaseModel, table=True):
    """
    Database model representing a single user account.

    The table name is automatically inferred as 'user' from the class name.
    """
    email: str = Field(
        unique=True, 
        nullable=False,
        index=True,
        description="The unique email address of the user (used for login)."
    )
    
    password: str = Field(
        nullable=False,
        description="The secure hash of the user's password (e.g., bcrypt hash)."
    )
    
    user_token: str = Field(
        unique=True,
        nullable=False,
        description="A unique token often used for session tracking or deep linking."
    )

    name: Optional[str] = Field(
        default=None, 
        nullable=True,
        description="The user's display name."
    )
    
    is_active: bool = Field(
        default=True,
        nullable=False,
        description="Account status: True if the user can log in."
    )
    
    is_superuser: bool = Field(
        default=False,
        nullable=False,
        description="Authorization flag: True if the user has administrative privileges."
    )
    class Config:
        from_attributes = True