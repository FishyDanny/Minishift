from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Dict, Any
from datetime import datetime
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
        
        # Create scheduler and generate schedule
        scheduler = ShiftAutoScheduler(
            company_id=company_id,
            month=month,
            year=year,
            existing_shifts=existing_shifts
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
