"""
Scheduler API Routes
====================
FastAPI router providing shift scheduling endpoints.

This module defines the REST API interface for the shift auto-scheduler,
including request validation, data transformation, and response formatting.
"""

from datetime import datetime
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from scheduler import ShiftAutoScheduler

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
    """

    company_id: str
    month: int
    year: int
    shifts: List[Dict[str, Any]]  # Must include 'role_tag' field
    availabilities: Dict[str, List[Dict[str, str]]]
    employee_roles: Dict[str, str]  # Map of employee_id -> role
    existing_shifts: List[Dict[str, Any]] = []
    # Venue offset east of UTC, used to convert every timestamp to local
    # wall-clock time (11 for Sydney/AEDT, 10 for AEST).
    timezone_offset_hours: int = 11
    # Per-company compliance thresholds. Omitted means the statutory defaults
    # in LABOUR_LAW_CONFIG.
    max_daily_hours: Optional[float] = None
    max_monthly_hours: Optional[float] = None
    min_rest_hours: Optional[float] = None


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
    - timezone_offset_hours: Hours to add to correct Supabase timestamps (default: 11)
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

        # Validate that all shifts have role_tag
        for shift in shifts:
            if "role_tag" not in shift:
                raise HTTPException(
                    status_code=400,
                    detail=f"Shift {shift.get('id', 'unknown')} is missing 'role_tag' field",
                )

        # Validate that all employees in availabilities have roles
        for employee_id in availabilities_raw.keys():
            if employee_id not in employee_roles:
                raise HTTPException(
                    status_code=400,
                    detail=f"Employee {employee_id} is missing role information",
                )

        # Convert availabilities to datetime objects
        availabilities = {}
        for employee_id, avail_list in availabilities_raw.items():
            availabilities[employee_id] = [
                (
                    datetime.fromisoformat(a["start"].replace("Z", "+00:00")),
                    datetime.fromisoformat(a["end"].replace("Z", "+00:00")),
                )
                for a in avail_list
            ]

        # Timezone offset is applied in the scheduler's _preprocess_shifts method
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
        )

        result = scheduler.generate_schedule(
            shifts=shifts, availabilities=availabilities, employee_roles=employee_roles
        )

        # Should return infeasible if autoscheduler fails
        if result.get("status") == "infeasible":
            raise HTTPException(status_code=400, detail=result.get("message"))

        return {"success": True, "data": result}

    except KeyError as e:
        raise HTTPException(
            status_code=400, detail=f"Missing required field: {str(e)}"
        ) from e
    except ValueError as e:
        raise HTTPException(
            status_code=400, detail=f"Invalid data format: {str(e)}"
        ) from e
    except HTTPException:
        # Re-raise HTTPExceptions as-is
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal error: {str(e)}") from e
