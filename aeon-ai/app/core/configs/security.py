from datetime import datetime, timedelta, timezone
from typing import Tuple, Dict, Any, Optional

from fastapi import Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import jwt, JWTError 
from passlib.context import CryptContext
from pydantic import SecretStr

from app.core.configs.config  import configs
from app.core.globals.exceptions import AuthError

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
ALGORITHM = "HS256"

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verifies a plain-text password against a hashed password."""
    return pwd_context.verify(plain_password, hashed_password)


def get_password_hash(password: str) -> str:
    """Generates a secure hash for a given plain-text password."""
    return pwd_context.hash(password)

def create_access_token(
    subject: Dict[str, Any], 
    expires_delta: Optional[timedelta] = None
) -> Tuple[str, str]:
    """
    Creates and encodes a JWT token with an expiration time.

    Args:
        subject: The data to encode (e.g., {"id": user_id}).
        expires_delta: Optional time delta for expiration; uses default config if None.

    Returns:
        A tuple containing (encoded_jwt_token, expiration_datetime_string).
    """
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=configs.ACCESS_TOKEN_EXPIRE_MINUTES)
        
    payload = {"exp": int(expire.timestamp()), **subject}
    
    secret_key_value: str = configs.SECRET_KEY.get_secret_value() 
    
    encoded_jwt = jwt.encode(payload, secret_key_value, algorithm=ALGORITHM)
    
    expiration_datetime_str = expire.isoformat().replace('+00:00', 'Z')
    
    return encoded_jwt, expiration_datetime_str


def decode_jwt(token: str) -> Dict[str, Any]:
    """
    Decodes a JWT token. Handles all JWT-related errors.
    
    Raises:
        AuthError: If the token is invalid, malformed, or expired.
    """
    secret_key_value: str = configs.SECRET_KEY.get_secret_value() 
    
    try:
        decoded_token = jwt.decode(token, secret_key_value, algorithms=[ALGORITHM])
        return decoded_token
        
    except JWTError:
        raise AuthError(message="Invalid, malformed, or expired token.")
    except Exception:
        raise AuthError(message="Token validation failed due to internal error.")

class JWTBearer(HTTPBearer):
    """
    A FastAPI dependency class that handles extracting the JWT from the 
    Authorization header and performing basic verification.
    """
    def __init__(self, auto_error: bool = True):
        super(JWTBearer, self).__init__(auto_error=auto_error)

    async def __call__(self, request: Request) -> str:
        """
        The main call method for the FastAPI dependency.
        """
        credentials: HTTPAuthorizationCredentials = await super(JWTBearer, self).__call__(request)
        
        if not credentials:
            raise AuthError(message="Authorization header missing.")

        if not credentials.scheme == "Bearer":
            raise AuthError(message="Invalid authentication scheme. Must be 'Bearer'.")
            
        self.verify_jwt(credentials.credentials) 
        return credentials.credentials

    def verify_jwt(self, jwt_token: str) -> bool:
        """
        Verifies the JWT token and raises AuthError on failure.
        
        NOTE: This delegates the core validation logic to decode_jwt.
        """
        decode_jwt(jwt_token)
        return True