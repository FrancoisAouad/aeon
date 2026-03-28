from datetime import datetime, timezone
from typing import Final, Annotated
from pytz import timezone as pytz_timezone 


UTC_TIMEZONE: Final = pytz_timezone("UTC")

def get_now() -> datetime:
    """
    Returns the current time as a timezone-aware datetime object set to UTC.

    Returns:
        datetime: The current time in UTC.
    """
    return datetime.now(tz=UTC_TIMEZONE)