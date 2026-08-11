"""
Inter-service authentication
=============================
aeon-ai has no user store of its own. aeon-backend authenticates the end
user and mints a JWT carrying the tenant/user identity; aeon-ai's only job
is to verify that token's signature and expiry locally (via the shared
``SECRET_KEY``) and trust its claims — no callback to aeon-backend, no
local user lookup.
"""
from __future__ import annotations

import jwt
from pydantic import ValidationError

from app.core.config import configs
from app.core.auth.token_schema import TokenPayload
from app.core.exceptions import AuthError


def decode_token(token: str) -> TokenPayload:
    """
    Verifies *token*'s signature and expiry, then parses its claims.

    Raises:
        AuthError: if the token is missing, malformed, expired, or fails
            signature verification.
    """
    try:
        payload = jwt.decode(
            token,
            configs.SECRET_KEY.get_secret_value(),
            algorithms=[configs.JWT_ALGORITHM],
        )
        return TokenPayload(**payload)
    except (jwt.InvalidTokenError, ValidationError) as exc:
        raise AuthError(message="Invalid or expired authentication token.") from exc
