"""
Shift rostering solver using Google OR-Tools CP-SAT
---------------------------------------------------
Assigns workers to shifts for the month based on constraints:
- (1) Each shift must be assigned to at most one worker
- (2) Workers can only be assigned to shifts they are available for
- (3) Workers cannot exceed daily and monthly hour limits
- (4) Minimum rest periods between shifts on consecutive days
- (5) No overlapping shifts for the same worker
- (6) Workers must have appropriate role level for the shift
"""

import calendar
import itertools
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from typing import Dict, List, Tuple

from ortools.sat.python import cp_model


class ShiftAutoScheduler:
    """
    Shift Auto-Scheduler using Google OR-Tools CP-SAT Solver.

    This class provides optimal shift assignment for employees based on multiple
    constraints including availability, labour laws, role requirements, and rest
    periods. Uses constraint programming to find feasible schedules that maximize
    the number of assigned shifts while respecting all business rules.

    Attributes:
        LABOUR_LAW_CONFIG: Australian labour law limits (12h daily, 152h monthly, 10h rest)
        ROLE_HIERARCHY: Role privilege levels (employee < team_leader < manager < admin)
        company_id: Company identifier for multi-tenant support
        month: Target month for scheduling (1-12)
        year: Target year for scheduling
        timezone_offset_hours: Timezone correction for timestamp storage issues
        existing_shifts: Previously assigned shifts for rest period validation

    Constraints Applied:
        1. Each shift assigned to at most one worker
        2. Workers only assigned to shifts they're available for
        3. Daily hour limit: 12 hours maximum per day
        4. Monthly hour limit: 152 hours maximum per month
        5. Minimum rest period: 10 hours between consecutive day shifts
        6. No overlapping shifts for the same worker
        7. Role hierarchy: workers must meet or exceed shift role requirements
        8. Admin role excluded from shift assignments
    """

    # Labour law configuration
    LABOUR_LAW_CONFIG = {
        "maxDailyHours": 12,
        "maxMonthlyHours": 152,
        "minRestHours": 10,
    }

    MAX_DAILY_MINS = LABOUR_LAW_CONFIG["maxDailyHours"] * 60
    MAX_MONTHLY_MINS = LABOUR_LAW_CONFIG["maxMonthlyHours"] * 60
    MIN_REST_MINS = LABOUR_LAW_CONFIG["minRestHours"] * 60

    # Role hierarchy mapping (lower number = lower privilege)
    ROLE_HIERARCHY = {
        "employee": 1,
        "team_leader": 2,
        "manager": 3,
        "admin": 4,  # Admin excluded from scheduling
    }

    def __init__(
        self,
        company_id: str,
        month: int,
        year: int,
        existing_shifts: List[Dict] = None,
        timezone_offset_hours: int = 0,
    ):
        """
        Initialize the scheduler for a specific company and month.

        Args:
            company_id: The company identifier
            month: Month number (1-12)
            year: Year
            existing_shifts: Optional list of assigned shifts from adjacent months for rest checks
            timezone_offset_hours: Hours to add to correct Supabase timestamp storage
        """
        self.company_id = company_id
        self.month = month
        self.year = year
        self.model = None
        self.assign = None
        self.timezone_offset_hours = timezone_offset_hours
        self.existing_shifts = existing_shifts or []

        # Calculate the date range for this month
        self.month_start = datetime(year, month, 1)
        last_day = calendar.monthrange(year, month)[1]
        self.month_end = datetime(year, month, last_day, 23, 59, 59)

    def _apply_timezone_offset(self, dt: datetime) -> datetime:
        """
        Apply timezone offset to correct Supabase timestamp storage issues.

        Args:
            dt: DateTime object to adjust

        Returns:
            Adjusted datetime
        """
        if self.timezone_offset_hours != 0:
            return dt + timedelta(hours=self.timezone_offset_hours)
        return dt

    def _make_naive(self, dt: datetime) -> datetime:
        """Convert timezone-aware datetime to naive UTC datetime."""
        if dt.tzinfo is not None:
            return dt.astimezone(timezone.utc).replace(tzinfo=None)
        return dt

    def _is_in_month(self, dt: datetime) -> bool:
        """Check if a datetime is within the target month"""
        # Make sure both datetimes are naive for comparison
        naive_dt = self._make_naive(dt)
        return self.month_start <= naive_dt <= self.month_end

    def _filter_shifts_by_month(self, shifts: List[Dict]) -> List[Dict]:
        """Filter shifts to only include those in the target month"""
        return [s for s in shifts if self._is_in_month(s["start"])]

    def _can_fulfill_role(self, employee_role: str, shift_role: str) -> bool:
        """
        Check if an employee with given role can fulfill a shift requiring shift_role.
        Admin role is excluded from being assigned to shifts.

        Args:
            employee_role: Role of employee (e.g., 'employee', 'team_leader', 'manager', 'admin')
            shift_role: Required role for the shift

        Returns:
            True if employee can fulfill the shift, False otherwise
        """
        # Admin cannot be assigned to shifts
        if employee_role == "admin":
            return False

        employee_level = self.ROLE_HIERARCHY.get(employee_role, 0)
        shift_level = self.ROLE_HIERARCHY.get(shift_role, 0)

        # Employee must have equal or higher role level than shift requires
        return employee_level >= shift_level

    def _preprocess_shifts(self, shifts: List[Dict]) -> List[Dict]:
        """
        Preprocess shifts: parse time, apply timezone offset, filter by month, calculate durations

        Args:
            shifts: List of shift dictionaries with 'id', 'start', 'end', 'role_tag'

        Returns:
            Filtered and processed list of shifts
        """

        # Parse datetime strings and apply timezone offset
        for s in shifts:
            if isinstance(s["start"], str):
                s["start"] = datetime.fromisoformat(s["start"].replace("Z", "+00:00"))
            if isinstance(s["end"], str):
                s["end"] = datetime.fromisoformat(s["end"].replace("Z", "+00:00"))

            # Apply timezone offset correction
            s["start"] = self._apply_timezone_offset(s["start"])
            s["end"] = self._apply_timezone_offset(s["end"])

            # Make naive for internal processing
            s["start"] = self._make_naive(s["start"])
            s["end"] = self._make_naive(s["end"])

        # Filter shifts by month (now they're all naive and corrected)
        filtered_shifts = self._filter_shifts_by_month(shifts)

        # Calculate duration in minutes
        for s in filtered_shifts:
            s["duration_mins"] = int((s["end"] - s["start"]).total_seconds() / 60)

        return filtered_shifts

    def _create_model(
        self,
        shifts: List[Dict],
        availabilities: Dict[str, List[Tuple[datetime, datetime]]],
        employee_ids: List[str],
        employee_roles: Dict[str, str],
    ) -> Tuple[cp_model.CpModel, Dict]:
        """
        Create the CP-SAT model with all constraints

        Args:
            shifts: List of shift dictionaries
            availabilities: Dict mapping employee_id (UUID) to list of (start, end) tuples
            employee_ids: Ordered list of employee IDs (index = worker index)
            employee_roles: Dict mapping employee_id to their role

        Returns:
            Tuple of (model, assignment_variables)
        """
        model = cp_model.CpModel()
        num_workers = len(employee_ids)
        num_shifts = len(shifts)

        # Make availabilities naive (no timezone correction needed - stored correctly)
        availabilities_naive = {}
        for emp_id, avail_list in availabilities.items():
            availabilities_naive[emp_id] = [
                (self._make_naive(a_start), self._make_naive(a_end))
                for (a_start, a_end) in avail_list
            ]

        # Decision variables: assign[(worker_index, shift_idx)]
        assign = {}
        for w in range(num_workers):
            employee_id = employee_ids[w]
            employee_role = employee_roles.get(employee_id, "employee")

            for s in range(num_shifts):
                shift_start = shifts[s]["start"]
                shift_end = shifts[s]["end"]
                shift_role = shifts[s].get("role_tag", "employee")

                # Check if worker is available for this shift
                available = any(
                    a_start <= shift_start and a_end >= shift_end
                    for (a_start, a_end) in availabilities_naive.get(employee_id, [])
                )

                # Check if worker has appropriate role level for this shift
                role_qualified = self._can_fulfill_role(employee_role, shift_role)

                if available and role_qualified:
                    assign[(w, s)] = model.NewBoolVar(f"assign_w{w}_s{s}")
                else:
                    # Worker not available or not qualified - force to 0
                    assign[(w, s)] = model.NewConstant(0)

        # Constraint 1: Each shift can have at most one worker
        for s in range(num_shifts):
            model.Add(sum(assign[(w, s)] for w in range(num_workers)) <= 1)

        # Constraint 2: Daily hour limits (12 hours per day)
        for w in range(num_workers):
            days_in_shifts = set(s["start"].date() for s in shifts)

            for day in days_in_shifts:
                daily_minutes = sum(
                    assign[(w, s_idx)] * shifts[s_idx]["duration_mins"]
                    for s_idx, s in enumerate(shifts)
                    if s["start"].date() == day
                )
                model.Add(daily_minutes <= self.MAX_DAILY_MINS)

        # Constraint 3: Monthly hour limits (152 hours per month)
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

        # Constraint 5: No overlapping shifts for the same worker
        for w in range(num_workers):
            for s1 in range(num_shifts):
                for s2 in range(s1 + 1, num_shifts):
                    shift1_start = shifts[s1]["start"]
                    shift1_end = shifts[s1]["end"]
                    shift2_start = shifts[s2]["start"]
                    shift2_end = shifts[s2]["end"]

                    # Check if shifts overlap (including same time)
                    # Shifts overlap if: start1 < end2 AND start2 < end1
                    if shift1_start < shift2_end and shift2_start < shift1_end:
                        model.Add(assign[(w, s1)] + assign[(w, s2)] <= 1)

        # Constraint 6: Rest period and overlap check with existing shifts
        # Check rest periods and overlaps between existing shifts and new shifts being scheduled
        for existing_shift in self.existing_shifts:
            employee_id = existing_shift.get("employee_id")
            try:
                w = employee_ids.index(employee_id)
            except ValueError:
                continue

            existing_start = existing_shift["start"]
            existing_end = existing_shift["end"]

            # Parse existing shift times
            if isinstance(existing_start, str):
                existing_start = datetime.fromisoformat(
                    existing_start.replace("Z", "+00:00")
                )
            if isinstance(existing_end, str):
                existing_end = datetime.fromisoformat(
                    existing_end.replace("Z", "+00:00")
                )

            # Apply timezone correction and make naive
            existing_start = self._make_naive(
                self._apply_timezone_offset(existing_start)
            )
            existing_end = self._make_naive(self._apply_timezone_offset(existing_end))

            # Check against all new shifts
            for s_idx in range(num_shifts):
                new_shift_start = shifts[s_idx]["start"]
                new_shift_end = shifts[s_idx]["end"]

                # Check 1: Overlap detection - prevent assignment if overlapping
                if existing_start < new_shift_end and new_shift_start < existing_end:
                    model.Add(assign[(w, s_idx)] == 0)
                    continue

                # Check 2: Rest period (only if shifts don't overlap and are on different days)
                if new_shift_start > existing_end:
                    if new_shift_start.date() != existing_end.date():
                        rest_mins = int(
                            (new_shift_start - existing_end).total_seconds() / 60
                        )
                        if rest_mins < self.MIN_REST_MINS:
                            model.Add(assign[(w, s_idx)] == 0)

                # If existing shift starts after new shift ends
                elif existing_start > new_shift_end:
                    # Only apply rest constraint if they're on different days
                    if existing_start.date() != new_shift_end.date():
                        rest_mins = int(
                            (existing_start - new_shift_end).total_seconds() / 60
                        )
                        if rest_mins < self.MIN_REST_MINS:
                            model.Add(assign[(w, s_idx)] == 0)

        # Objective: Maximize total number of assigned shifts. Does not guarantee fairness
        total_assigned = sum(
            assign[(w, s)] for w in range(num_workers) for s in range(num_shifts)
        )
        model.Maximize(total_assigned)

        return model, assign

    def generate_schedule(
        self,
        shifts: List[Dict],
        availabilities: Dict[str, List[Tuple[datetime, datetime]]],
        employee_roles: Dict[str, str],
        max_solve_time_seconds: int = 10,
    ) -> Dict:
        """
        Generate an optimal shift schedule for the company and month

        Args:
            shifts: List of shift dicts with 'id', 'start', 'end', 'role_tag'
            availabilities: Dict mapping employee_id (UUID) to availability windows
            employee_roles: Dict mapping employee_id to their role
            max_solve_time_seconds: Maximum time for solver (default: 10s)

        Returns:
            Dict with 'status', 'scheduled_shifts', and 'statistics'
        """
        # Preprocess shifts (parse, correct timezone, filter by month, calculate durations)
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
                },
            }

        # Create ordered list of employee IDs (index becomes worker index)
        employee_ids = list(availabilities.keys())

        # Create and solve the model
        self.model, self.assign = self._create_model(
            processed_shifts, availabilities, employee_ids, employee_roles
        )

        solver = cp_model.CpSolver()
        solver.parameters.max_time_in_seconds = max_solve_time_seconds
        status = solver.Solve(self.model)

        if status in (cp_model.OPTIMAL, cp_model.FEASIBLE):
            return self._extract_solution(
                processed_shifts, availabilities, solver, status, employee_ids
            )
        else:
            return {
                "status": "infeasible",
                "message": "No feasible schedule found with current constraints",
                "scheduled_shifts": [],
                "statistics": {
                    "total_shifts_requested": len(processed_shifts),
                    "total_shifts_scheduled": 0,
                    "unassigned_shifts": len(processed_shifts),
                },
            }

    def _extract_solution(
        self,
        shifts: List[Dict],
        availabilities: Dict,
        solver: cp_model.CpSolver,
        status: int,
        employee_ids: List[str],
    ) -> Dict:
        """
        Extract the solution from the solver

        Args:
            shifts: List of shifts
            availabilities: Worker availabilities
            solver: The CP-SAT solver with solution
            status: Solution status
            employee_ids: Ordered list of employee IDs (index = worker index)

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
                employee_id = employee_ids[assigned_worker]
                scheduled_shifts.append(
                    {
                        "shift_id": shift["id"],
                        "employee_id": employee_id,
                        "start": shift["start"].isoformat(),
                        "end": shift["end"].isoformat(),
                        "duration_mins": shift["duration_mins"],
                    }
                )
            else:
                unassigned_shifts.append(
                    {
                        "shift_id": shift["id"],
                        "start": shift["start"].isoformat(),
                        "end": shift["end"].isoformat(),
                        "role_tag": shift.get("role_tag", "employee"),
                    }
                )

        # Calculate worker statistics (use employee IDs)
        worker_hours = defaultdict(int)
        for assigned_shift in scheduled_shifts:
            worker_hours[assigned_shift["employee_id"]] += assigned_shift[
                "duration_mins"
            ]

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
                "worker_hours": {
                    emp_id: mins // 60 for emp_id, mins in worker_hours.items()
                },
            },
        }
