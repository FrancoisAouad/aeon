from datetime import datetime
from pydantic import BaseModel, Field, SecretStr
from typing import Optional, Any

from app.modules.users.user_schema import User

class SignIn(BaseModel):
    """
    Schema for user sign-in request (request body).
    """
    email: str = Field(..., description="The user's login email address.")
    password: SecretStr = Field(..., description="The user's plain-text password.")


class SignUp(BaseModel):
    """
    Schema for new user registration (request body).
    """
    email: str = Field(..., description="The user's desired registration email.")
    password: SecretStr = Field(..., description="The user's desired registration password.")
    name: str = Field(..., description="The user's full name.")


class Payload(BaseModel):
    """
    Schema representing the decoded JWT payload data. 
    Token data should be treated as immutable once decoded.
    """
    id: int = Field(..., description="The primary key ID of the user.")
    email: str = Field(..., description="The user's email.")
    name: str = Field(..., description="The user's name.")
    is_superuser: bool = Field(False, description="Flag indicating superuser status.")

    class Config:
        frozen = True 


class SignInResponse(BaseModel):
    """
    Schema for the successful sign-in API response (response body).
    """
    access_token: str = Field(..., description="The generated JWT access token.")
    expiration: str = Field(..., description="The token's expiration date/time in ISO 8601 format.")
    user_info: User = Field(..., description="Details of the authenticated user.")