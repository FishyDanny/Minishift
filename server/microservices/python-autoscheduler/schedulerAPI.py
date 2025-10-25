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

@router.post("/generate-schedule")
async def generate_schedule(request_data: ScheduleRequest):
    """
    Generate an optimal shift schedule
    """
    try:
        # Create scheduler
        scheduler = ShiftAutoScheduler(
            request_data.company_id,
            request_data.month,
            request_data.year
        )
        
        # Convert availabilities from employee_id dict to worker_id dict
        employee_id_list = list(request_data.availabilities.keys())
        worker_id_map = {emp_id: idx for idx, emp_id in enumerate(employee_id_list)}
        
        # Transform availabilities to scheduler format
        availabilities_for_solver = {}
        for employee_id, avail_list in request_data.availabilities.items():
            worker_id = worker_id_map[employee_id]
            availabilities_for_solver[worker_id] = [
                (
                    datetime.fromisoformat(a["start"].replace('Z', '+00:00')),
                    datetime.fromisoformat(a["end"].replace('Z', '+00:00'))
                )
                for a in avail_list
            ]
        
        # Ensure shifts have proper format
        shifts_data = request_data.shifts

        # Generate schedule
        result = scheduler.generate_schedule(
            shifts=shifts_data,
            availabilities=availabilities_for_solver
        )
        
        # Map worker_ids back to employee_ids in the result
        if result.get("scheduled_shifts"):
            for shift in result["scheduled_shifts"]:
                worker_id = shift["worker_id"]
                shift["employee_id"] = employee_id_list[worker_id]
                del shift["worker_id"]
        
        if result.get("status") == "infeasible":
            raise HTTPException(status_code=400, detail=result.get("message"))
        
        print("Schedule generated successfully:", result)
        return {"success": True, "data": result}
    
    except KeyError as e:
        raise HTTPException(status_code=400, detail=f"Missing required field: {str(e)}")
    except ValueError as e:
        raise HTTPException(status_code=400, detail=f"Invalid data format: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal error: {str(e)}")