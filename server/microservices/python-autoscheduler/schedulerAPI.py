from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Dict, Any
from datetime import datetime, timedelta, timezone
from scheduler import ShiftAutoScheduler

router = APIRouter()

class ScheduleRequest(BaseModel):
    company_id: str
    month: int
    year: int
    shifts: List[Dict[str, Any]]  # Must include 'role_tag' field
    availabilities: Dict[str, List[Dict[str, str]]]
    employee_roles: Dict[str, str]  # Map of employee_id -> role
    existing_shifts: List[Dict[str, Any]] = []
    timezone_offset_hours: int = 1  # Offset to correct Supabase timestamps (Currently hardcoded - change later)

def apply_timezone_offset(dt: datetime, offset_hours: int) -> datetime:
    """
    Apply timezone offset to correct Supabase timestamp storage issues.
    
    Args:
        dt: DateTime object to adjust
        offset_hours: Hours to add (e.g., 11 for Sydney/AEDT)
    
    Returns:
        Adjusted datetime
    """
    return dt + timedelta(hours=offset_hours)

def correct_shift_times(shifts: List[Dict[str, Any]], offset_hours: int) -> List[Dict[str, Any]]:
    """
    Correct shift times by applying timezone offset.
    
    Args:
        shifts: List of shift dictionaries
        offset_hours: Hours to add to correct timestamps
    
    Returns:
        List of shifts with corrected times
    """
    corrected_shifts = []
    
    for shift in shifts:
        corrected_shift = shift.copy()
        
        # Parse and correct start time
        if isinstance(shift["start"], str):
            start_dt = datetime.fromisoformat(shift["start"].replace('Z', '+00:00'))
        else:
            start_dt = shift["start"]
        corrected_shift["start"] = apply_timezone_offset(start_dt, offset_hours)
        
        # Parse and correct end time
        if isinstance(shift["end"], str):
            end_dt = datetime.fromisoformat(shift["end"].replace('Z', '+00:00'))
        else:
            end_dt = shift["end"]
        corrected_shift["end"] = apply_timezone_offset(end_dt, offset_hours)
        
        corrected_shifts.append(corrected_shift)
    
    return corrected_shifts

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
    - employee_roles: Map of employee_id to role ('team_member', 'team_leader', 'manager', 'admin')
    - existing_shifts: Optional list of existing shifts for rest period validation
    - timezone_offset_hours: Hours to add to correct Supabase timestamps (default: 0)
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
        timezone_offset_hours = request_data.get("timezone_offset_hours", 0)
        
        # Validate that all shifts have role_tag
        for shift in shifts:
            if "role_tag" not in shift:
                raise HTTPException(
                    status_code=400, 
                    detail=f"Shift {shift.get('id', 'unknown')} is missing 'role_tag' field"
                )
        
        # Validate that all employees in availabilities have roles
        for employee_id in availabilities_raw.keys():
            if employee_id not in employee_roles:
                raise HTTPException(
                    status_code=400,
                    detail=f"Employee {employee_id} is missing role information"
                )
        
        # Convert availabilities to datetime objects
        availabilities = {}
        for employee_id, avail_list in availabilities_raw.items():
            availabilities[employee_id] = [
                (
                    datetime.fromisoformat(a["start"].replace('Z', '+00:00')),
                    datetime.fromisoformat(a["end"].replace('Z', '+00:00'))
                )
                for a in avail_list
            ]
        
        # Apply timezone offset correction to shifts only (availabilities are stored correctly)
        # Note: We do this in the API AND in the scheduler for redundancy
        if timezone_offset_hours != 0:
            shifts = correct_shift_times(shifts, timezone_offset_hours)
            if existing_shifts:
                existing_shifts = correct_shift_times(existing_shifts, timezone_offset_hours)
        
        # Create scheduler and generate schedule
        scheduler = ShiftAutoScheduler(
            company_id=company_id,
            month=month,
            year=year,
            existing_shifts=existing_shifts,
            timezone_offset_hours=timezone_offset_hours  # Pass the offset to scheduler
        )

        result = scheduler.generate_schedule(
            shifts=shifts,
            availabilities=availabilities,
            employee_roles=employee_roles
        )
        
        # Check if scheduling failed
        if result.get("status") == "infeasible":
            raise HTTPException(status_code=400, detail=result.get("message"))
        
        return {"success": True, "data": result}
    
    except KeyError as e:
        raise HTTPException(status_code=400, detail=f"Missing required field: {str(e)}")
    except ValueError as e:
        raise HTTPException(status_code=400, detail=f"Invalid data format: {str(e)}")
    except HTTPException:
        # Re-raise HTTPExceptions as-is
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal error: {str(e)}")
