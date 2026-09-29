"""
Scheduler API Routes
====================
FastAPI router providing shift scheduling endpoints.

This module defines the REST API interface for the shift auto-scheduler,
including request validation, data transformation, and response formatting.
"""

from datetime import datetime
from typing import Any, Dict, List, Optional, Tuple

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from constraints import LABOUR_LAW_CONFIG
from explain import SOURCE_EXISTING, explain_unfilled
from scheduler import ShiftAutoScheduler
from venue_time import make_local_converter, parse_instant, resolve_zone

router = APIRouter()


class ScheduleRequest(BaseModel):
    """
    Request model for shift schedule generation.

    Attributes:
        company_id: Unique identifier for the company
        month: Target month (1-12)
        year: Target year
        shifts: List of shifts to schedule (must include 'role_tag')
        availabilities: Employee availability windows (employee_id -> windows)
        employee_roles: Employee role mapping (employee_id -> role)
        existing_shifts: Previously assigned shifts for overlap/rest checks
        timezone_offset_hours: Hours to add for timezone correction (default 11)
        timezone_name: IANA venue zone; wins over timezone_offset_hours
    """

    company_id: str
    month: int
    year: int
    shifts: List[Dict[str, Any]]  # Must include 'role_tag' field
    availabilities: Dict[str, List[Dict[str, str]]]
    employee_roles: Dict[str, str]  # Map of employee_id -> role
    existing_shifts: List[Dict[str, Any]] = []
    # Venue offset east of UTC, used to convert every timestamp to local
    # wall-clock time (11 for Sydney/AEDT, 10 for AEST). Only a fallback for
    # callers that do not send timezone_name.
    timezone_offset_hours: int = 11
    # IANA zone such as "Australia/Sydney". Converts each timestamp with the
    # offset in force at that instant, so daylight saving is right per shift.
    timezone_name: Optional[str] = None
    # Per-company compliance thresholds. Omitted means the statutory defaults
    # in LABOUR_LAW_CONFIG.
    max_daily_hours: Optional[float] = None
    max_monthly_hours: Optional[float] = None
    min_rest_hours: Optional[float] = None


class ExplainRequest(BaseModel):
    """
    Request model for explaining unfilled shifts without solving.

    Attributes:
        shifts: Unfilled shifts with 'id', 'start', 'end', 'role_tag' (UTC ISO)
        assigned_shifts: Shifts people already hold, each with 'employee_id',
            'start', 'end' and optional 'shift_id'. All are treated as
            source "existing".
        availabilities: Employee availability windows (employee_id -> windows)
        employee_roles: Employee role mapping (employee_id -> role)
        timezone_name: IANA venue zone; wins over timezone_offset_hours
        timezone_offset_hours: Fallback fixed offset (default 11)
        max_daily_hours / max_monthly_hours / min_rest_hours: Company limits;
            omitted means the statutory defaults in LABOUR_LAW_CONFIG
    """

    shifts: List[Dict[str, Any]]
    assigned_shifts: List[Dict[str, Any]] = []
    availabilities: Dict[str, List[Dict[str, str]]] = {}
    employee_roles: Dict[str, str]
    timezone_name: Optional[str] = None
    timezone_offset_hours: int = 11
    max_daily_hours: Optional[float] = None
    max_monthly_hours: Optional[float] = None
    min_rest_hours: Optional[float] = None


def _check_timezone(timezone_name: Optional[str]) -> None:
    """Reject an unknown zone name with a 400 before any other work."""
    try:
        resolve_zone(timezone_name)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e


def _check_role_tags(shifts: List[Dict[str, Any]]) -> None:
    """Every shift must say which role it needs."""
    for shift in shifts:
        if "role_tag" not in shift:
            raise HTTPException(
                status_code=400,
                detail=f"Shift {shift.get('id', 'unknown')} is missing 'role_tag' field",
            )


def _parse_availabilities(
    availabilities_raw: Dict[str, List[Dict[str, str]]],
) -> Dict[str, List[Tuple[datetime, datetime]]]:
    """Convert availability windows to datetime objects."""
    return {
        employee_id: [
            (parse_instant(a["start"]), parse_instant(a["end"])) for a in avail_list
        ]
        for employee_id, avail_list in availabilities_raw.items()
    }


def _minutes_or_default(hours: Optional[float], config_key: str) -> int:
    """Company limit in minutes, or the statutory default."""
    if hours is None:
        hours = LABOUR_LAW_CONFIG[config_key]
    return int(hours * 60)


@router.post("/generate-schedule")
async def generate_schedule(request: ScheduleRequest):
    """
    Generate an optimal shift schedule with role-based assignment

    Request body should include:
    - company_id: Company identifier
    - month: Month number (1-12)
    - year: Year
    - shifts: List of shifts with 'id', 'start', 'end', 'role_tag' fields
    - availabilities: Map of employee_id to list of availability windows
    - employee_roles: Map of employee_id to role ('employee', 'team_leader', 'manager', 'admin')
    - existing_shifts: Optional list of existing shifts for rest period validation
    - timezone_name: Optional IANA zone, e.g. "Australia/Sydney" (preferred)
    - timezone_offset_hours: Fixed offset, used without timezone_name (default: 11)

    Each unassigned shift in the response carries 'blockers' (who could not
    take it and why) and 'unexplained' (who had no rule against it).
    """
    try:
        request_data = request.model_dump()

        company_id = request_data["company_id"]
        month = request_data["month"]
        year = request_data["year"]
        shifts = request_data["shifts"]
        availabilities_raw = request_data["availabilities"]
        employee_roles = request_data["employee_roles"]
        existing_shifts = request_data.get("existing_shifts", [])
        timezone_offset_hours = request_data.get("timezone_offset_hours", 11)
        timezone_name = request_data.get("timezone_name")

        _check_timezone(timezone_name)
        _check_role_tags(shifts)

        # Validate that all employees in availabilities have roles
        for employee_id in availabilities_raw.keys():
            if employee_id not in employee_roles:
                raise HTTPException(
                    status_code=400,
                    detail=f"Employee {employee_id} is missing role information",
                )

        availabilities = _parse_availabilities(availabilities_raw)

        # Timezone conversion is applied in the scheduler's _preprocess_shifts method
        # Create scheduler and generate schedule
        scheduler = ShiftAutoScheduler(
            company_id=company_id,
            month=month,
            year=year,
            existing_shifts=existing_shifts,
            timezone_offset_hours=timezone_offset_hours,
            max_daily_hours=request_data.get("max_daily_hours"),
            max_monthly_hours=request_data.get("max_monthly_hours"),
            min_rest_hours=request_data.get("min_rest_hours"),
            timezone_name=timezone_name,
        )

        result = scheduler.generate_schedule(
            shifts=shifts, availabilities=availabilities, employee_roles=employee_roles
        )

        # Should return infeasible if autoscheduler fails
        if result.get("status") == "infeasible":
            raise HTTPException(status_code=400, detail=result.get("message"))

        return {"success": True, "data": result}

    except HTTPException:
        # Re-raise HTTPExceptions as-is
        raise
    except KeyError as e:
        raise HTTPException(
            status_code=400, detail=f"Missing required field: {str(e)}"
        ) from e
    except ValueError as e:
        raise HTTPException(
            status_code=400, detail=f"Invalid data format: {str(e)}"
        ) from e
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal error: {str(e)}") from e


@router.post("/explain")
async def explain_unfilled_shifts(request: ExplainRequest):
    """
    Explain why shifts are unfilled, without solving.

    Checks each non-admin staff member against the same rules the solver
    uses (availability, role, overlap, daily and monthly caps, rest) and
    returns, per shift, who was blocked and why. Every assigned shift sent in
    is treated as source "existing".

    Returns:
        {"success": True, "data": {"unassigned_shifts": [...]}}
    """
    try:
        _check_timezone(request.timezone_name)
        _check_role_tags(request.shifts)

        to_local = make_local_converter(
            request.timezone_name, request.timezone_offset_hours
        )
        assigned = [
            {
                "shift_id": a.get("shift_id"),
                "employee_id": a["employee_id"],
                "start": a["start"],
                "end": a["end"],
                "source": SOURCE_EXISTING,
            }
            for a in request.assigned_shifts
        ]
        limits = {
            "max_daily_mins": _minutes_or_default(
                request.max_daily_hours, "maxDailyHours"
            ),
            "max_monthly_mins": _minutes_or_default(
                request.max_monthly_hours, "maxMonthlyHours"
            ),
            "min_rest_mins": _minutes_or_default(
                request.min_rest_hours, "minRestHours"
            ),
        }

        unassigned = explain_unfilled(
            unfilled_shifts=request.shifts,
            assigned_shifts=assigned,
            availabilities=_parse_availabilities(request.availabilities),
            employee_roles=request.employee_roles,
            limits=limits,
            to_local=to_local,
        )
        return {"success": True, "data": {"unassigned_shifts": unassigned}}

    except HTTPException:
        raise
    except KeyError as e:
        raise HTTPException(
            status_code=400, detail=f"Missing required field: {str(e)}"
        ) from e
    except ValueError as e:
        raise HTTPException(
            status_code=400, detail=f"Invalid data format: {str(e)}"
        ) from e
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal error: {str(e)}") from e
