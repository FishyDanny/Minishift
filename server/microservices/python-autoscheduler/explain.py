"""
Why couldn't this shift be filled?
----------------------------------
For each unfilled shift, names every non-admin staff member and the rule or
rules that ruled them out. This is plain Python (no CP-SAT) so it can run
after a solve or on its own for a roster built by hand.

The checks mirror the solver's constraints in constraints.py exactly, so the
reasons shown are the reasons the solver had:
- availability: one window must cover the whole shift
  (a_start <= shift_start and a_end >= shift_end)
- role: ROLE_HIERARCHY level must be at least the shift's
- overlap: start1 < end2 and start2 < end1
- rest: only between shifts on different local days where the later one
  starts after the earlier ends; the gap must be at least the minimum
- daily cap: grouped by the local calendar date of each shift's start
- monthly cap: grouped by the local (year, month) of each shift's start

Everything is compared in venue-local naive time. Times in the output are
local ISO strings ("YYYY-MM-DDTHH:MM:SS") and hours are rounded to 2 dp.
"""

from datetime import datetime, timedelta
from typing import Any, Callable, Dict, List, Optional, Sequence, Tuple, Union

from constraints import ROLE_HIERARCHY

Instant = Union[str, datetime]
ToLocal = Optional[Callable[[Instant], datetime]]

SOURCE_EXISTING = "existing"
SOURCE_ROSTER = "roster"


def _local(value: Instant, to_local: ToLocal) -> datetime:
    """
    Bring a value into local naive time.

    With to_local, every value goes through it. Without one, values must
    already be local naive (datetimes, or ISO strings with no offset).
    """
    if to_local is not None:
        return to_local(value)
    if isinstance(value, str):
        value = datetime.fromisoformat(value)
    if value.tzinfo is not None:
        raise ValueError(
            "explain_unfilled needs to_local to convert timezone-aware times"
        )
    return value


def _minutes(start: datetime, end: datetime) -> int:
    """Whole minutes between two times, truncated the way the solver does."""
    return int((end - start).total_seconds() / 60)


def _iso(dt: datetime) -> str:
    return dt.isoformat(timespec="seconds")


def _hours(minutes: int) -> float:
    return round(minutes / 60, 2)


def _source(assignments: Sequence[Dict[str, Any]]) -> str:
    """'roster' if any contributing assignment came from this solve."""
    if any(a["source"] == SOURCE_ROSTER for a in assignments):
        return SOURCE_ROSTER
    return SOURCE_EXISTING


def _short_rest(earlier_end: datetime, later_start: datetime, min_rest: int):
    """
    Rest gap in minutes if it breaks the rest rule, otherwise None.

    Matches the solver: the rule only applies when the later shift starts
    after the earlier one ends and on a different local day from that end.
    """
    if later_start > earlier_end and later_start.date() != earlier_end.date():
        gap = _minutes(earlier_end, later_start)
        if gap < min_rest:
            return gap
    return None


def _staff_in_order(
    employee_roles: Dict[str, str], availabilities: Dict[str, List]
) -> List[str]:
    """Everyone with a role, then anyone who only appears in availabilities."""
    ordered = list(employee_roles.keys())
    ordered += [e for e in availabilities.keys() if e not in employee_roles]
    return ordered


def _reasons_for(
    shift: Dict[str, Any],
    employee_role: str,
    windows: Optional[List[Tuple[datetime, datetime]]],
    assignments: List[Dict[str, Any]],
    limits: Dict[str, int],
) -> List[Dict[str, Any]]:
    """Every rule that stops one person taking one shift."""
    reasons: List[Dict[str, Any]] = []
    start, end = shift["start"], shift["end"]
    shift_mins = _minutes(start, end)

    # Availability
    if not windows:
        reasons.append({"code": "no_availability", "source": SOURCE_EXISTING})
    elif not any(a_start <= start and a_end >= end for a_start, a_end in windows):
        day_start = datetime(start.year, start.month, start.day)
        day_end = day_start + timedelta(days=1)
        reasons.append(
            {
                "code": "unavailable",
                "source": SOURCE_EXISTING,
                "windows": [
                    {"start": _iso(a_start), "end": _iso(a_end)}
                    for a_start, a_end in sorted(windows)
                    if a_start < day_end and a_end > day_start
                ],
            }
        )

    # Role
    shift_role = shift["role_tag"]
    if ROLE_HIERARCHY.get(employee_role, 0) < ROLE_HIERARCHY.get(shift_role, 0):
        reasons.append(
            {
                "code": "role",
                "source": SOURCE_EXISTING,
                "employee_role": employee_role,
                "shift_role": shift_role,
            }
        )

    # Overlap with any shift this person already holds
    for a in assignments:
        if a["start"] < end and start < a["end"]:
            reasons.append(
                {
                    "code": "overlap",
                    "source": a["source"],
                    "other_start": _iso(a["start"]),
                    "other_end": _iso(a["end"]),
                }
            )

    # Daily cap, grouped by the local date of each shift's start
    same_day = [a for a in assignments if a["start"].date() == start.date()]
    day_mins = sum(_minutes(a["start"], a["end"]) for a in same_day)
    if day_mins + shift_mins > limits["max_daily_mins"]:
        reasons.append(
            {
                "code": "daily",
                "source": _source(same_day),
                "date": start.date().isoformat(),
                "hours_already": _hours(day_mins),
                "shift_hours": _hours(shift_mins),
                "limit_hours": _hours(limits["max_daily_mins"]),
            }
        )

    # Monthly cap, grouped by the local (year, month) of each shift's start
    same_month = [
        a
        for a in assignments
        if (a["start"].year, a["start"].month) == (start.year, start.month)
    ]
    month_mins = sum(_minutes(a["start"], a["end"]) for a in same_month)
    if month_mins + shift_mins > limits["max_monthly_mins"]:
        reasons.append(
            {
                "code": "monthly",
                "source": _source(same_month),
                "month": f"{start.year:04d}-{start.month:02d}",
                "hours_already": _hours(month_mins),
                "shift_hours": _hours(shift_mins),
                "limit_hours": _hours(limits["max_monthly_mins"]),
            }
        )

    # Rest between shifts on different days
    for a in assignments:
        if a["start"] < end and start < a["end"]:
            continue
        gap = _short_rest(a["end"], start, limits["min_rest_mins"])
        if gap is None:
            gap = _short_rest(end, a["start"], limits["min_rest_mins"])
        if gap is not None:
            reasons.append(
                {
                    "code": "rest",
                    "source": a["source"],
                    "other_start": _iso(a["start"]),
                    "other_end": _iso(a["end"]),
                    "rest_hours": _hours(gap),
                    "limit_hours": _hours(limits["min_rest_mins"]),
                }
            )

    return reasons


def explain_unfilled(
    unfilled_shifts: List[Dict[str, Any]],
    assigned_shifts: List[Dict[str, Any]],
    availabilities: Dict[str, List[Tuple[Instant, Instant]]],
    employee_roles: Dict[str, str],
    limits: Dict[str, int],
    to_local: ToLocal = None,
) -> List[Dict[str, Any]]:
    """
    Explain why each unfilled shift has nobody on it.

    Args:
        unfilled_shifts: Shift dicts with 'id' (or 'shift_id'), 'start',
            'end' and 'role_tag'
        assigned_shifts: Shifts people already hold, each with 'employee_id',
            'start', 'end', optional 'shift_id', and 'source': "existing"
            (on the roster before this run) or "roster" (placed by this solve)
        availabilities: employee_id -> list of (start, end) windows
        employee_roles: employee_id -> role
        limits: 'max_daily_mins', 'max_monthly_mins' and 'min_rest_mins'
        to_local: Converts any input time to local naive time. Leave it out
            when every time is already local naive.

    Returns:
        One entry per unfilled shift:
        {"shift_id", "start", "end", "role_tag",
         "blockers": [{"employee_id", "reasons": [...]}],
         "unexplained": [employee_id, ...]}
        Admins are never listed. People with no reason at all (they could
        have taken the shift) go in "unexplained".
    """
    local_windows: Dict[str, List[Tuple[datetime, datetime]]] = {
        emp_id: [(_local(a, to_local), _local(b, to_local)) for a, b in windows]
        for emp_id, windows in availabilities.items()
    }

    held: Dict[str, List[Dict[str, Any]]] = {}
    for a in assigned_shifts:
        emp_id = a.get("employee_id")
        if emp_id is None:
            continue
        held.setdefault(emp_id, []).append(
            {
                "shift_id": a.get("shift_id"),
                "start": _local(a["start"], to_local),
                "end": _local(a["end"], to_local),
                "source": a.get("source", SOURCE_EXISTING),
            }
        )

    staff = _staff_in_order(employee_roles, availabilities)

    results = []
    for raw in unfilled_shifts:
        shift_id = raw.get("id", raw.get("shift_id"))
        shift = {
            "start": _local(raw["start"], to_local),
            "end": _local(raw["end"], to_local),
            "role_tag": raw.get("role_tag") or "employee",
        }

        blockers = []
        unexplained = []
        for emp_id in staff:
            role = employee_roles.get(emp_id, "employee")
            if role == "admin":
                continue
            assignments = [
                a
                for a in held.get(emp_id, [])
                if shift_id is None or a["shift_id"] != shift_id
            ]
            reasons = _reasons_for(
                shift, role, local_windows.get(emp_id), assignments, limits
            )
            if reasons:
                blockers.append({"employee_id": emp_id, "reasons": reasons})
            else:
                unexplained.append(emp_id)

        results.append(
            {
                "shift_id": shift_id,
                "start": _iso(shift["start"]),
                "end": _iso(shift["end"]),
                "role_tag": shift["role_tag"],
                "blockers": blockers,
                "unexplained": unexplained,
            }
        )

    return results
