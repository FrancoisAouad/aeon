"""
Token Schema
============
Claims of the inter-service JWT issued by aeon-backend and verified by
aeon-ai (see ``app.core.auth.security.decode_token``).

This is the authentication contract between the two services. If the
claims aeon-backend embeds in the token change, update ``TokenPayload``
here to match.
"""
from __future__ import annotations

from pydantic import BaseModel, Field


class TokenPayload(BaseModel):
    """Claims of the inter-service JWT issued by aeon-backend."""

    tenant_id: str = Field(..., description="Tenant the caller belongs to.")
    sub: str = Field(..., description="Subject — the authenticated user's ID in aeon-backend.")
    scopes: list[str] = Field(default_factory=list, description="Granted scopes/permissions.")
    exp: int = Field(..., description="Expiration time (Unix timestamp).")

    class Config:
        frozen = True
