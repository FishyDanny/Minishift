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
    shifts: List[Dict[str, Any]]
    availabilities: Dict[str, List[Dict[str, str]]]
    existing_shifts: List[Dict[str, Any]] = []

@router.post("/generate-schedule")
async def generate_schedule(request: ScheduleRequest):
    try:
        request_data = request.model_dump()
        
        company_id = request_data["company_id"]
        month = request_data["month"]
        year = request_data["year"]
        shifts = request_data["shifts"]
        availabilities_raw = request_data["availabilities"]
        existing_shifts = request_data.get("existing_shifts", [])
        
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

        result = scheduler.generate_schedule(shifts, availabilities)
        
        # Check if scheduling failed
        if result.get("status") == "infeasible":
            raise HTTPException(status_code=400, detail=result.get("message"))
        
        return {"success": True, "data": result}
    
    except KeyError as e:
        raise HTTPException(status_code=400, detail=f"Missing required field: {str(e)}")
    except ValueError as e:
        raise HTTPException(status_code=400, detail=f"Invalid data format: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal error: {str(e)}")