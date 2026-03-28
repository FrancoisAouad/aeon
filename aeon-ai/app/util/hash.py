import uuid
from typing import Final, Annotated
from pydantic import conint, Field

LengthType = Annotated[conint(ge=1, le=32), Field(description="The desired length of the resulting hash (max 32).")]

def get_rand_hash(length: LengthType = 16) -> str:
    """
    Generates a random, truncated hexadecimal string using a UUID4.

    Args:
        length: The desired length of the resulting hash string (max 32).

    Returns:
        A random hexadecimal string of the specified length.
    """
    return uuid.uuid4().hex[:length]