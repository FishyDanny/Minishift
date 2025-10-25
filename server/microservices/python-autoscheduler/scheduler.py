"""
Shift rostering solver using Google OR-Tools CP-SAT
---------------------------------------------------
Assigns workers to shifts for the month based on availability and labour law constraints:
- Max daily hours
- Max monthly hours
- Minimum rest hours (applies only when shifts cross days)
"""

from datetime import datetime
from collections import defaultdict
from ortools.sat.python import cp_model
import itertools
from typing import List, Dict, Tuple
import calendar

class ShiftAutoScheduler:
    # Labour law configuration
    LABOUR_LAW_CONFIG = {
        "maxDailyHours": 12,
        "maxMonthlyHours": 152,
        "minRestHours": 10,
    }
    
    MAX_DAILY_MINS = LABOUR_LAW_CONFIG["maxDailyHours"] * 60
    MAX_MONTHLY_MINS = LABOUR_LAW_CONFIG["maxMonthlyHours"] * 60
    MIN_REST_MINS = LABOUR_LAW_CONFIG["minRestHours"] * 60
    
    def __init__(self, company_id: str, month: int, year: int):
        """
        Initialize the scheduler for a specific company and month
        
        Args:
            company_id: The company identifier
            month: Month number (1-12)
            year: Year
        """
        self.company_id = company_id
        self.month = month
        self.year = year
        self.model = None
        self.assign = None
        
        # Calculate the date range for this month
        self.month_start = datetime(year, month, 1)
        last_day = calendar.monthrange(year, month)[1]
        self.month_end = datetime(year, month, last_day, 23, 59, 59)
    
    def _make_naive(self, dt: datetime) -> datetime:
        """Convert timezone-aware datetime to naive datetime (UTC)"""
        if dt.tzinfo is not None:
            # Convert to UTC and remove timezone info
            return dt.replace(tzinfo=None)
        return dt
    
    def _is_in_month(self, dt: datetime) -> bool:
        """Check if a datetime is within the target month"""
        # Make sure both datetimes are naive for comparison
        naive_dt = self._make_naive(dt)
        return self.month_start <= naive_dt <= self.month_end
    
    def _filter_shifts_by_month(self, shifts: List[Dict]) -> List[Dict]:
        """Filter shifts to only include those in the target month"""
        return [s for s in shifts if self._is_in_month(s["start"])]
    
    def _preprocess_shifts(self, shifts: List[Dict]) -> List[Dict]:
        """
        Preprocess shifts: filter by month and calculate durations
        
        Args:
            shifts: List of shift dictionaries with 'id', 'start', 'end'
        
        Returns:
            Filtered and processed list of shifts
        """

        # Ensures all shifts have datetime objects
        for s in shifts:
            if isinstance(s["start"], str):
                s["start"] = datetime.fromisoformat(s["start"].replace('Z', '+00:00'))
            if isinstance(s["end"], str):
                s["end"] = datetime.fromisoformat(s["end"].replace('Z', '+00:00'))
        
        # Filter shifts by month
        filtered_shifts = self._filter_shifts_by_month(shifts)
        
        # Calculate duration in minutes
        for s in filtered_shifts:
            s["duration_mins"] = int((s["end"] - s["start"]).total_seconds() / 60)
        
        return filtered_shifts
    
    def _create_model(
        self,
        shifts: List[Dict],
        availabilities: Dict[int, List[Tuple[datetime, datetime]]]
    ) -> Tuple[cp_model.CpModel, Dict]:
        """
        Create the CP-SAT model with all constraints
        
        Args:
            shifts: List of shift dictionaries
            availabilities: Dict mapping worker_id to list of (start, end) tuples
        
        Returns:
            Tuple of (model, assignment_variables)
        """
        model = cp_model.CpModel()
        num_workers = len(availabilities)
        num_shifts = len(shifts)
        
        # Decision variables: assign[(worker_id, shift_idx)]
        assign = {}
        for w in range(num_workers):
            for s in range(num_shifts):
                shift_start = shifts[s]["start"]
                shift_end = shifts[s]["end"]
                
                # Check if worker is available for this shift
                available = any(
                    a_start <= shift_start and a_end >= shift_end
                    for (a_start, a_end) in availabilities.get(w, [])
                )
                
                if available:
                    assign[(w, s)] = model.NewBoolVar(f'assign_w{w}_s{s}')
                else:
                    # Worker not available - force to 0
                    assign[(w, s)] = model.NewConstant(0)
        
        # Constraint 1: Each shift can have at most one worker - allows for unfilled shifts
        for s in range(num_shifts):
            model.Add(sum(assign[(w, s)] for w in range(num_workers)) <= 1)
        
        # Constraint 2: Daily hour limits
        for w in range(num_workers):
            days_in_shifts = set(s["start"].date() for s in shifts)
            
            for day in days_in_shifts:
                daily_minutes = sum(
                    assign[(w, s_idx)] * shifts[s_idx]["duration_mins"]
                    for s_idx, s in enumerate(shifts)
                    if s["start"].date() == day
                )
                model.Add(daily_minutes <= self.MAX_DAILY_MINS)
        
        # Constraint 3: Monthly hour limits
        for w in range(num_workers):
            monthly_minutes = sum(
                assign[(w, s_idx)] * shifts[s_idx]["duration_mins"]
                for s_idx in range(num_shifts)
            )
            model.Add(monthly_minutes <= self.MAX_MONTHLY_MINS)
        
        # Constraint 4: Rest period constraint (only when shifts cross days)
        for w in range(num_workers):
            for s1, s2 in itertools.permutations(range(num_shifts), 2):
                end1 = shifts[s1]["end"]
                start2 = shifts[s2]["start"]
                
                # Only apply rest constraint if shifts are on different days
                if start2.date() != end1.date() and start2 > end1:
                    rest_mins = int((start2 - end1).total_seconds() / 60)
                    
                    # If rest period is less than minimum, worker can't do both
                    if rest_mins < self.MIN_REST_MINS:
                        model.Add(assign[(w, s1)] + assign[(w, s2)] <= 1)
        
        # Objective: Maximize total number of assigned shifts. Does not guarantee fairness
        total_assigned = sum(
            assign[(w, s)]
            for w in range(num_workers)
            for s in range(num_shifts)
        )
        model.Maximize(total_assigned)
        
        return model, assign
    
    def generate_schedule(
        self,
        shifts: List[Dict],
        availabilities: Dict[int, List[Tuple[datetime, datetime]]],
        max_solve_time_seconds: int = 10
    ) -> Dict:
        """
        Generate an optimal shift schedule for the company and month
        
        Args:
            shifts: List of shift dicts with 'id', 'start', 'end'
            availabilities: Dict mapping worker_id to availability windows
            max_solve_time_seconds: Maximum time for solver (default: 10s)
        
        Returns:
            Dict with 'status', 'scheduled_shifts', and 'statistics'
        """
        # Preprocess shifts (filter by month and calculate durations)
        processed_shifts = self._preprocess_shifts(shifts)
        
        if not processed_shifts:
            return {
                "status": "no_shifts",
                "message": f"No shifts found for {self.month}/{self.year}",
                "scheduled_shifts": [],
                "statistics": {
                    "total_shifts_requested": 0,
                    "total_shifts_scheduled": 0,
                    "unassigned_shifts": 0,
                }
            }
        
        # Create and solve the model
        self.model, self.assign = self._create_model(processed_shifts, availabilities)
        
        solver = cp_model.CpSolver()
        solver.parameters.max_time_in_seconds = max_solve_time_seconds
        status = solver.Solve(self.model)
        
        if status in (cp_model.OPTIMAL, cp_model.FEASIBLE):
            return self._extract_solution(processed_shifts, availabilities, solver, status)
        else:
            return {
                "status": "infeasible",
                "message": "No feasible schedule found with current constraints",
                "scheduled_shifts": [],
                "statistics": {
                    "total_shifts_requested": len(processed_shifts),
                    "total_shifts_scheduled": 0,
                    "unassigned_shifts": len(processed_shifts),
                }
            }
    
    def _extract_solution(
        self,
        shifts: List[Dict],
        availabilities: Dict,
        solver: cp_model.CpSolver,
        status: int
    ) -> Dict:
        """
        Extract the solution from the solver
        
        Args:
            shifts: List of shifts
            availabilities: Worker availabilities
            solver: The CP-SAT solver with solution
            status: Solution status
        
        Returns:
            Dict with scheduled shifts and statistics
        """
        num_workers = len(availabilities)
        num_shifts = len(shifts)
        
        scheduled_shifts = []
        unassigned_shifts = []
        
        for s_idx in range(num_shifts):
            shift = shifts[s_idx]
            assigned_worker = None
            
            for w in range(num_workers):
                if solver.Value(self.assign[(w, s_idx)]) == 1:
                    assigned_worker = w
                    break
            
            if assigned_worker is not None:
                scheduled_shifts.append({
                    "shift_id": shift["id"],
                    "worker_id": assigned_worker,
                    "start": shift["start"].isoformat(),
                    "end": shift["end"].isoformat(),
                    "duration_mins": shift["duration_mins"],
                })
            else:
                unassigned_shifts.append({
                    "shift_id": shift["id"],
                    "start": shift["start"].isoformat(),
                    "end": shift["end"].isoformat(),
                })
        
        # Calculate worker statistics
        worker_hours = defaultdict(int)
        for assigned_shift in scheduled_shifts:
            worker_hours[assigned_shift["worker_id"]] += assigned_shift["duration_mins"]
        
        return {
            "status": "optimal" if status == cp_model.OPTIMAL else "feasible",
            "company_id": self.company_id,
            "month": self.month,
            "year": self.year,
            "scheduled_shifts": scheduled_shifts,
            "unassigned_shifts": unassigned_shifts,
            "statistics": {
                "total_shifts_requested": len(shifts),
                "total_shifts_scheduled": len(scheduled_shifts),
                "unassigned_shifts": len(unassigned_shifts),
                "workers_used": len(worker_hours),
                "worker_hours": {w: mins // 60 for w, mins in worker_hours.items()},
            }
        }
