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

Solves in two phases: first for the most shifts filled, then, holding that
count fixed, for the most even spread of hours across staff.
"""

import calendar
from collections import defaultdict
from datetime import datetime, timezone
from typing import Dict, List, Optional, Tuple

from ortools.sat.python import cp_model

from constraints import LABOUR_LAW_CONFIG, ROLE_HIERARCHY, SchedulingConstraints
from explain import SOURCE_EXISTING, SOURCE_ROSTER, explain_unfilled
from venue_time import parse_instant, resolve_zone, to_venue_local


class ShiftAutoScheduler:
    """
    Shift Auto-Scheduler using Google OR-Tools CP-SAT Solver.

    This class provides optimal shift assignment for employees based on multiple
    constraints including availability, labour laws, role requirements, and rest
    periods. Uses constraint programming to find feasible schedules that maximise
    the number of assigned shifts while respecting all business rules, then
    spreads the hours as evenly as it can without filling fewer shifts.

    Attributes:
        LABOUR_LAW_CONFIG: Australian labour law limits (12h daily, 152h monthly, 10h rest)
        ROLE_HIERARCHY: Role privilege levels (employee < team_leader < manager < admin)
        company_id: Company identifier for multi-tenant support
        month: Target month for scheduling (1-12)
        year: Target year for scheduling
        timezone_offset_hours: Fixed venue offset, used when timezone_name is absent
        timezone_name: IANA zone of the venue (e.g. "Australia/Sydney")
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

    # Statutory defaults, used when a company has not set its own.
    MAX_DAILY_MINS = LABOUR_LAW_CONFIG["maxDailyHours"] * 60
    MAX_MONTHLY_MINS = LABOUR_LAW_CONFIG["maxMonthlyHours"] * 60
    MIN_REST_MINS = LABOUR_LAW_CONFIG["minRestHours"] * 60

    def __init__(
        self,
        company_id: str,
        month: int,
        year: int,
        existing_shifts: List[Dict] = None,
        timezone_offset_hours: int = 0,
        max_daily_hours: float = None,
        max_monthly_hours: float = None,
        min_rest_hours: float = None,
        timezone_name: Optional[str] = None,
    ):
        """
        Initialise the scheduler for a specific company and month.

        Args:
            company_id: The company identifier
            month: Month number (1-12)
            year: Year
            existing_shifts: Optional list of assigned shifts from adjacent months for rest checks
            timezone_offset_hours: Venue offset east of UTC, used to convert
                every timestamp to local wall-clock time when timezone_name
                is not given
            max_daily_hours: Per-company daily cap; falls back to the statutory default
            max_monthly_hours: Per-company monthly cap; falls back to the statutory default
            min_rest_hours: Per-company rest period; falls back to the statutory default
            timezone_name: IANA zone of the venue. When given, each timestamp
                is converted with the offset in force at that instant, so
                daylight saving is right for every shift.

        Raises:
            ValueError: If timezone_name is not a known zone
        """
        self.company_id = company_id
        self.month = month
        self.year = year
        self.model = None
        self.assign = None
        self.timezone_offset_hours = timezone_offset_hours
        self.timezone_name = timezone_name
        self._zone = resolve_zone(timezone_name)
        self.existing_shifts = existing_shifts or []
        # (worker index, shift index) pairs that got a real decision variable
        self._candidates: List[Tuple[int, int]] = []
        self._constraints: Optional[SchedulingConstraints] = None

        # Instance limits shadow the class defaults so one company's settings
        # can never leak into another's solve.
        if max_daily_hours is not None:
            self.MAX_DAILY_MINS = int(max_daily_hours * 60)
        if max_monthly_hours is not None:
            self.MAX_MONTHLY_MINS = int(max_monthly_hours * 60)
        if min_rest_hours is not None:
            self.MIN_REST_MINS = int(min_rest_hours * 60)

        # Calculate the date range for this month
        self.month_start = datetime(year, month, 1)
        last_day = calendar.monthrange(year, month)[1]
        self.month_end = datetime(year, month, last_day, 23, 59, 59)

    def _apply_timezone_offset(self, dt: datetime) -> datetime:
        """
        Shift a UTC instant into the venue's local wall-clock time.

        Every timestamp the solver reasons about — shifts, availabilities and
        existing shifts — goes through this so comparisons and day-boundary
        grouping happen in one frame. Day grouping in particular has to be
        local: the 12-hour daily cap is a rule about the venue's day, not
        about UTC days.

        With timezone_name the offset is looked up per instant, so an October
        solve gets AEST (+10) before the daylight-saving change and AEDT (+11)
        after it. Otherwise the fixed timezone_offset_hours is used. A naive
        input is taken to be UTC.

        Args:
            dt: UTC datetime to convert

        Returns:
            Naive local-time datetime
        """
        return to_venue_local(dt, self._zone, self.timezone_offset_hours)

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

        employee_level = ROLE_HIERARCHY.get(employee_role, 0)
        shift_level = ROLE_HIERARCHY.get(shift_role, 0)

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

    def _localise_availabilities(
        self, availabilities: Dict[str, List[Tuple[datetime, datetime]]]
    ) -> Dict[str, List[Tuple[datetime, datetime]]]:
        """
        Convert every availability window to local naive time.

        Availabilities go through the same UTC -> local conversion as shifts
        and existing shifts. Comparing a converted shift against an
        unconverted availability window is off by the offset, which made
        every shift look unavailable and produced empty rosters.
        """
        return {
            emp_id: [
                (
                    self._make_naive(self._apply_timezone_offset(a_start)),
                    self._make_naive(self._apply_timezone_offset(a_end)),
                )
                for (a_start, a_end) in avail_list
            ]
            for emp_id, avail_list in availabilities.items()
        }

    def _localise_existing_shifts(self) -> List[Dict]:
        """Existing shifts in local naive time, tagged as source 'existing'."""
        localised = []
        for existing in self.existing_shifts:
            if existing.get("employee_id") is None:
                continue
            localised.append(
                {
                    "shift_id": existing.get("id", existing.get("shift_id")),
                    "employee_id": existing["employee_id"],
                    "start": self._make_naive(
                        self._apply_timezone_offset(parse_instant(existing["start"]))
                    ),
                    "end": self._make_naive(
                        self._apply_timezone_offset(parse_instant(existing["end"]))
                    ),
                    "source": SOURCE_EXISTING,
                }
            )
        return localised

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

        availabilities_naive = self._localise_availabilities(availabilities)

        # Decision variables: assign[(worker_index, shift_idx)]
        assign = {}
        self._candidates = []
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
                    self._candidates.append((w, s))
                else:
                    # Worker not available or not qualified - force to 0
                    assign[(w, s)] = model.NewConstant(0)

        # Create constraints handler and apply all constraints
        self._constraints = SchedulingConstraints(
            self.MAX_DAILY_MINS, self.MAX_MONTHLY_MINS, self.MIN_REST_MINS
        )
        self._constraints.apply_all_constraints(
            model=model,
            assign=assign,
            num_workers=num_workers,
            num_shifts=num_shifts,
            shifts=shifts,
            existing_shifts=self.existing_shifts,
            employee_ids=employee_ids,
            apply_timezone_offset=self._apply_timezone_offset,
            make_naive=self._make_naive,
            is_in_month=self._is_in_month,
        )

        return model, assign

    def _balance_hours(
        self,
        shifts: List[Dict],
        employee_ids: List[str],
        phase1_solver: cp_model.CpSolver,
        max_solve_time_seconds: int,
    ) -> Tuple[Optional[cp_model.CpSolver], int]:
        """
        Phase 2: re-solve for an even spread of hours at the phase-1 fill.

        The phase-1 model gets a new objective (see
        SchedulingConstraints.set_objective_balance_hours) plus a constraint
        pinning the filled count to phase 1's best, and the phase-1 answer is
        given as a hint so the solver starts from a known-good roster.

        Returns:
            (solver, status) for phase 2. solver is None if phase 2 found no
            solution, in which case the caller keeps the phase-1 answer.
        """
        num_workers = len(employee_ids)
        num_shifts = len(shifts)
        filled_count = int(round(phase1_solver.ObjectiveValue()))

        worker_options: Dict[int, List[int]] = defaultdict(list)
        for w, s in self._candidates:
            worker_options[w].append(s)

        existing_minutes = {
            w: self._constraints.existing_minutes_in_month(
                employee_ids[w],
                self.existing_shifts,
                self._apply_timezone_offset,
                self._make_naive,
                self._is_in_month,
            )
            for w in worker_options
        }

        self._constraints.set_objective_balance_hours(
            model=self.model,
            assign=self.assign,
            num_workers=num_workers,
            num_shifts=num_shifts,
            shifts=shifts,
            worker_options=worker_options,
            existing_minutes=existing_minutes,
            filled_count=filled_count,
        )

        # Hint only real decision variables; the forced-zero cells are
        # constants and may share one underlying variable.
        self.model.ClearHints()
        for key in self._candidates:
            self.model.AddHint(self.assign[key], phase1_solver.Value(self.assign[key]))

        solver = cp_model.CpSolver()
        solver.parameters.max_time_in_seconds = max_solve_time_seconds
        status = solver.Solve(self.model)
        if status in (cp_model.OPTIMAL, cp_model.FEASIBLE):
            return solver, status
        return None, status

    def generate_schedule(
        self,
        shifts: List[Dict],
        availabilities: Dict[str, List[Tuple[datetime, datetime]]],
        employee_roles: Dict[str, str],
        max_solve_time_seconds: int = 10,
    ) -> Dict:
        """
        Generate an optimal shift schedule for the company and month

        Solves twice, each with max_solve_time_seconds:
        1. Maximise the number of filled shifts.
        2. Keep that number fixed and minimise the sum of squared per-worker
           loads (this solve's minutes plus existing in-month minutes), so
           the work is spread fairly instead of landing on one person.
        If phase 2 finds nothing, the phase-1 roster is returned. The status
        is "optimal" only when both phases proved optimality.

        Args:
            shifts: List of shift dicts with 'id', 'start', 'end', 'role_tag'
            availabilities: Dict mapping employee_id (UUID) to availability windows
            employee_roles: Dict mapping employee_id to their role
            max_solve_time_seconds: Maximum time for each solver phase (default: 10s)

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
                    "worker_minutes": {},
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

        if status not in (cp_model.OPTIMAL, cp_model.FEASIBLE):
            return {
                "status": "infeasible",
                "message": "No feasible schedule found with current constraints",
                "scheduled_shifts": [],
                "statistics": {
                    "total_shifts_requested": len(processed_shifts),
                    "total_shifts_scheduled": 0,
                    "unassigned_shifts": len(processed_shifts),
                    "worker_minutes": {},
                },
            }

        fair_solver, fair_status = self._balance_hours(
            processed_shifts, employee_ids, solver, max_solve_time_seconds
        )
        both_optimal = status == cp_model.OPTIMAL and fair_status == cp_model.OPTIMAL
        final_solver = fair_solver if fair_solver is not None else solver

        return self._extract_solution(
            processed_shifts,
            availabilities,
            final_solver,
            cp_model.OPTIMAL if both_optimal else cp_model.FEASIBLE,
            employee_ids,
            employee_roles,
        )

    def _extract_solution(
        self,
        shifts: List[Dict],
        availabilities: Dict,
        solver: cp_model.CpSolver,
        status: int,
        employee_ids: List[str],
        employee_roles: Optional[Dict[str, str]] = None,
    ) -> Dict:
        """
        Extract the solution from the solver

        Each unassigned shift also carries 'blockers' and 'unexplained' (see
        explain.explain_unfilled): who could not take it and why, judged
        against existing shifts plus this solve's assignments.

        Args:
            shifts: List of shifts
            availabilities: Worker availabilities
            solver: The CP-SAT solver with solution
            status: Solution status
            employee_ids: Ordered list of employee IDs (index = worker index)
            employee_roles: Dict mapping employee_id to their role

        Returns:
            Dict with scheduled shifts and statistics
        """
        num_workers = len(availabilities)
        num_shifts = len(shifts)

        scheduled_shifts = []
        unassigned_shifts = []
        unfilled = []
        roster_assignments = []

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
                roster_assignments.append(
                    {
                        "shift_id": shift["id"],
                        "employee_id": employee_id,
                        "start": shift["start"],
                        "end": shift["end"],
                        "source": SOURCE_ROSTER,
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
                unfilled.append(shift)

        # Say why each unfilled shift stayed empty. Everything here is already
        # local naive time, so no converter is needed.
        explanations = explain_unfilled(
            unfilled_shifts=unfilled,
            assigned_shifts=self._localise_existing_shifts() + roster_assignments,
            availabilities=self._localise_availabilities(availabilities),
            employee_roles=employee_roles or {},
            limits={
                "max_daily_mins": self.MAX_DAILY_MINS,
                "max_monthly_mins": self.MAX_MONTHLY_MINS,
                "min_rest_mins": self.MIN_REST_MINS,
            },
        )
        for entry, explanation in zip(unassigned_shifts, explanations):
            entry["blockers"] = explanation["blockers"]
            entry["unexplained"] = explanation["unexplained"]

        # Calculate worker statistics (use employee IDs)
        worker_minutes = defaultdict(int)
        for assigned_shift in scheduled_shifts:
            worker_minutes[assigned_shift["employee_id"]] += assigned_shift[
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
                "workers_used": len(worker_minutes),
                "worker_hours": {
                    emp_id: mins // 60 for emp_id, mins in worker_minutes.items()
                },
                # Exact minutes; worker_hours floors to whole hours
                "worker_minutes": dict(worker_minutes),
            },
        }
