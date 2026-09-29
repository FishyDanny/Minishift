"""
Venue local time
----------------
Converts the UTC instants the database stores into the venue's local
wall-clock time, which is the frame every scheduling rule is written in
(a "day" for the daily cap is the venue's day, not a UTC day).

With an IANA zone name (e.g. "Australia/Sydney") each instant is converted
on its own, so a solve that straddles a daylight-saving change gets the right
offset for every shift. Without one, a fixed hour offset is applied, which is
how older callers still work.
"""

from datetime import datetime, timedelta, timezone
from typing import Callable, Optional, Union
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError


def resolve_zone(timezone_name: Optional[str]) -> Optional[ZoneInfo]:
    """
    Look up an IANA zone by name.

    Args:
        timezone_name: Zone name such as "Australia/Sydney", or None

    Returns:
        The zone, or None when no name was given

    Raises:
        ValueError: If the name is not a known zone. zoneinfo raises a mix of
            KeyError, ValueError and OSError subclasses depending on the name,
            so they are all folded into one error the API can turn into a 400.
    """
    if timezone_name is None:
        return None
    try:
        return ZoneInfo(timezone_name)
    except (ZoneInfoNotFoundError, ValueError, OSError, TypeError) as e:
        raise ValueError(f"Unknown timezone: {timezone_name!r}") from e


def parse_instant(value: Union[str, datetime]) -> datetime:
    """Parse an ISO 8601 string (a trailing "Z" is accepted) into a datetime."""
    if isinstance(value, datetime):
        return value
    return datetime.fromisoformat(value.replace("Z", "+00:00"))


def to_venue_local(
    dt: datetime,
    zone: Optional[ZoneInfo] = None,
    offset_hours: float = 0,
) -> datetime:
    """
    Convert an instant to naive venue-local wall-clock time.

    Args:
        dt: Timezone-aware datetime, or a naive one taken to be UTC
        zone: Venue zone; when given it wins over offset_hours
        offset_hours: Fixed offset east of UTC, used only without a zone

    Returns:
        Naive local datetime
    """
    aware = dt if dt.tzinfo is not None else dt.replace(tzinfo=timezone.utc)
    if zone is not None:
        return aware.astimezone(zone).replace(tzinfo=None)
    utc_naive = aware.astimezone(timezone.utc).replace(tzinfo=None)
    return utc_naive + timedelta(hours=offset_hours)


def make_local_converter(
    timezone_name: Optional[str] = None, offset_hours: float = 0
) -> Callable[[Union[str, datetime]], datetime]:
    """
    Build a function that turns an ISO string or datetime into venue-local
    naive time.

    Raises:
        ValueError: If timezone_name is not a known zone
    """
    zone = resolve_zone(timezone_name)

    def convert(value: Union[str, datetime]) -> datetime:
        return to_venue_local(parse_instant(value), zone, offset_hours)

    return convert
