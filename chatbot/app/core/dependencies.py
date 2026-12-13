from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.auth.security import decode_token
from app.core.auth.token_schema import TokenPayload

bearer_scheme = HTTPBearer(
    description="Inter-service JWT issued by aeon-backend for the calling user/tenant.",
)


async def get_current_tenant(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
) -> TokenPayload:
    """
    Verifies the bearer token issued by aeon-backend and returns its claims.

    This is the only authentication aeon-ai performs — no user lookup, no
    callback to aeon-backend. Endpoints depend on this to require a valid
    caller identity without aeon-ai owning any user data itself.
    """
    return decode_token(credentials.credentials)
