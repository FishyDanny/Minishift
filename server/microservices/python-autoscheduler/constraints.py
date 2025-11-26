"""
Constraint definitions for shift scheduling
--------------------------------------------
Contains all constraint functions applied to the CP-SAT model for shift rostering.
Modify this file to adjust scheduling rules and business logic.
"""

import itertools
from datetime import datetime
from typing import Callable, Dict, List

from ortools.sat.python import cp_model

# Labour law configuration (hours)
LABOUR_LAW_CONFIG = {
    "maxDailyHours": 12,
    "maxMonthlyHours": 152,
    "minRestHours": 10,
}

# Role hierarchy mapping (lower number = lower privilege)
ROLE_HIERARCHY = {
    "employee": 1,
    "team_leader": 2,
    "manager": 3,
    "admin": 4,
}


class SchedulingConstraints:
    """
    Creates all scheduling constraints for shift rostering.

    This class contains methods to add various constraints to the CP-SAT model,
    making it easier to modify, enable/disable, or extend scheduling rules.
    """

    def __init__(self, max_daily_mins: int, max_monthly_mins: int, min_rest_mins: int):
        """
        Initialise constraint handler with labour law limits.

        Args:
            max_daily_mins: Maximum minutes allowed per day
            max_monthly_mins: Maximum minutes allowed per month
            min_rest_mins: Minimum rest minutes between shifts on different days
        """
        self.max_daily_mins = max_daily_mins
        self.max_monthly_mins = max_monthly_mins
        self.min_rest_mins = min_rest_mins

    def add_one_worker_per_shift(
        self, model: cp_model.CpModel, assign: Dict, num_workers: int, num_shifts: int
    ) -> None:
        """
        Constraint 1: Each shift can have at most one worker assigned.

        Args:
            model: CP-SAT model
            assign: Assignment variables dict
            num_workers: Number of workers
            num_shifts: Number of shifts
        """
        for s in range(num_shifts):
            model.Add(sum(assign[(w, s)] for w in range(num_workers)) <= 1)

    def add_daily_hour_limits(
        self,
        model: cp_model.CpModel,
        assign: Dict,
        num_workers: int,
        shifts: List[Dict],
        existing_shifts: List[Dict],
        employee_ids: List[str],
        apply_timezone_offset: Callable,
        make_naive: Callable,
    ) -> None:
        """
        Constraint 2: Workers cannot exceed daily hour limits (default: 12 hours).
        Includes hours from existing manually assigned shifts.

        Args:
            model: CP-SAT model
            assign: Assignment variables dict
            num_workers: Number of workers
            shifts: List of shift dictionaries with 'start' and 'duration_mins'
            existing_shifts: List of previously assigned shifts
            employee_ids: List of employee IDs (index = worker index)
            apply_timezone_offset: Function to apply timezone offset
            make_naive: Function to convert datetime to naive
        """
        for w in range(num_workers):
            employee_id = employee_ids[w]
            days_in_shifts = set(s["start"].date() for s in shifts)

            # Also include days from existing shifts for this employee
            for existing_shift in existing_shifts:
                if existing_shift.get("employee_id") == employee_id:
                    existing_start = existing_shift["start"]
                    if isinstance(existing_start, str):
                        existing_start = datetime.fromisoformat(
                            existing_start.replace("Z", "+00:00")
                        )
                    existing_start = make_naive(apply_timezone_offset(existing_start))
                    days_in_shifts.add(existing_start.date())

            for day in days_in_shifts:
                # Calculate hours from existing shifts on this day
                existing_daily_minutes = 0
                for existing_shift in existing_shifts:
                    if existing_shift.get("employee_id") == employee_id:
                        existing_start = existing_shift["start"]
                        existing_end = existing_shift["end"]

                        if isinstance(existing_start, str):
                            existing_start = datetime.fromisoformat(
                                existing_start.replace("Z", "+00:00")
                            )
                        if isinstance(existing_end, str):
                            existing_end = datetime.fromisoformat(
                                existing_end.replace("Z", "+00:00")
                            )

                        existing_start = make_naive(
                            apply_timezone_offset(existing_start)
                        )
                        existing_end = make_naive(apply_timezone_offset(existing_end))

                        if existing_start.date() == day:
                            duration_mins = int(
                                (existing_end - existing_start).total_seconds() / 60
                            )
                            existing_daily_minutes += duration_mins

                # Calculate hours from new shifts being scheduled on this day
                daily_minutes = sum(
                    assign[(w, s_idx)] * shifts[s_idx]["duration_mins"]
                    for s_idx, s in enumerate(shifts)
                    if s["start"].date() == day
                )

                # Total daily hours = existing + new scheduled shifts
                model.Add(daily_minutes + existing_daily_minutes <= self.max_daily_mins)

    def add_monthly_hour_limits(
        self,
        model: cp_model.CpModel,
        assign: Dict,
        num_workers: int,
        num_shifts: int,
        shifts: List[Dict],
        existing_shifts: List[Dict],
        employee_ids: List[str],
        apply_timezone_offset: Callable,
        make_naive: Callable,
        is_in_month: Callable,
    ) -> None:
        """
        Constraint 3: Workers cannot exceed monthly hour limits (default: 152 hours).
        Includes hours from existing manually assigned shifts.

        Args:
            model: CP-SAT model
            assign: Assignment variables dict
            num_workers: Number of workers
            num_shifts: Number of shifts
            shifts: List of shift dictionaries with 'duration_mins'
            existing_shifts: List of previously assigned shifts
            employee_ids: List of employee IDs (index = worker index)
            apply_timezone_offset: Function to apply timezone offset
            make_naive: Function to convert datetime to naive
            is_in_month: Function to check if datetime is in target month
        """
        for w in range(num_workers):
            employee_id = employee_ids[w]

            # Calculate hours from existing shifts for this employee
            existing_monthly_minutes = 0
            for existing_shift in existing_shifts:
                if existing_shift.get("employee_id") == employee_id:
                    existing_start = existing_shift["start"]
                    existing_end = existing_shift["end"]

                    if isinstance(existing_start, str):
                        existing_start = datetime.fromisoformat(
                            existing_start.replace("Z", "+00:00")
                        )
                    if isinstance(existing_end, str):
                        existing_end = datetime.fromisoformat(
                            existing_end.replace("Z", "+00:00")
                        )

                    existing_start = make_naive(apply_timezone_offset(existing_start))
                    existing_end = make_naive(apply_timezone_offset(existing_end))

                    # Only count if the existing shift is in the target month
                    if is_in_month(existing_start):
                        duration_mins = int(
                            (existing_end - existing_start).total_seconds() / 60
                        )
                        existing_monthly_minutes += duration_mins

            # Calculate hours from new shifts being scheduled
            monthly_minutes = sum(
                assign[(w, s_idx)] * shifts[s_idx]["duration_mins"]
                for s_idx in range(num_shifts)
            )

            # Total monthly hours = existing + new scheduled shifts
            model.Add(
                monthly_minutes + existing_monthly_minutes <= self.max_monthly_mins
            )

    def add_rest_period_between_shifts(
        self,
        model: cp_model.CpModel,
        assign: Dict,
        num_workers: int,
        num_shifts: int,
        shifts: List[Dict],
    ) -> None:
        """
        Constraint 4: Minimum rest period between shifts on consecutive days (default: 10 hours).

        Only applies when shifts are on different days. If rest period between two shifts
        is less than minimum, worker cannot be assigned to both.

        Args:
            model: CP-SAT model
            assign: Assignment variables dict
            num_workers: Number of workers
            num_shifts: Number of shifts
            shifts: List of shift dictionaries with 'start' and 'end'
        """
        for w in range(num_workers):
            for s1, s2 in itertools.permutations(range(num_shifts), 2):
                end1 = shifts[s1]["end"]
                start2 = shifts[s2]["start"]

                # Only apply rest constraint if shifts are on different days
                if start2.date() != end1.date() and start2 > end1:
                    rest_mins = int((start2 - end1).total_seconds() / 60)

                    # If rest period is less than minimum, worker can't do both
                    if rest_mins < self.min_rest_mins:
                        model.Add(assign[(w, s1)] + assign[(w, s2)] <= 1)

    def add_no_overlapping_shifts(
        self,
        model: cp_model.CpModel,
        assign: Dict,
        num_workers: int,
        num_shifts: int,
        shifts: List[Dict],
    ) -> None:
        """
        Constraint 5: No overlapping shifts for the same worker.

        A worker cannot be assigned to two shifts that have any time overlap,
        including shifts that start exactly when another ends.

        Args:
            model: CP-SAT model
            assign: Assignment variables dict
            num_workers: Number of workers
            num_shifts: Number of shifts
            shifts: List of shift dictionaries with 'start' and 'end'
        """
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

    def add_existing_shift_constraints(
        self,
        model: cp_model.CpModel,
        assign: Dict,
        num_shifts: int,
        shifts: List[Dict],
        existing_shifts: List[Dict],
        employee_ids: List[str],
        apply_timezone_offset: Callable,
        make_naive: Callable,
    ) -> None:
        """
        Constraint 6: Rest period and overlap checks with existing shifts from adjacent months.

        Prevents workers from being assigned to shifts that:
        - Overlap with their existing assigned shifts
        - Violate rest period rules with existing shifts

        Args:
            model: CP-SAT model
            assign: Assignment variables dict
            num_shifts: Number of shifts
            shifts: List of shift dictionaries with 'start' and 'end'
            existing_shifts: List of previously assigned shifts
            employee_ids: List of employee IDs (index = worker index)
            apply_timezone_offset: Function to apply timezone offset
            make_naive: Function to convert datetime to naive
        """
        for existing_shift in existing_shifts:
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
            existing_start = make_naive(apply_timezone_offset(existing_start))
            existing_end = make_naive(apply_timezone_offset(existing_end))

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
                        if rest_mins < self.min_rest_mins:
                            model.Add(assign[(w, s_idx)] == 0)

                # If existing shift starts after new shift ends
                elif existing_start > new_shift_end:
                    # Only apply rest constraint if they're on different days
                    if existing_start.date() != new_shift_end.date():
                        rest_mins = int(
                            (existing_start - new_shift_end).total_seconds() / 60
                        )
                        if rest_mins < self.min_rest_mins:
                            model.Add(assign[(w, s_idx)] == 0)

    def set_objective_maximise_assignments(
        self, model: cp_model.CpModel, assign: Dict, num_workers: int, num_shifts: int
    ) -> None:
        """
        Objective function: Maximise total number of assigned shifts.

        Note: This objective does not guarantee fairness in distribution.
        To add fairness, you could modify this to minimise variance in
        worker assignments or add additional constraints.

        Args:
            model: CP-SAT model
            assign: Assignment variables dict
            num_workers: Number of workers
            num_shifts: Number of shifts
        """
        total_assigned = sum(
            assign[(w, s)] for w in range(num_workers) for s in range(num_shifts)
        )
        model.Maximize(total_assigned)

    def apply_all_constraints(
        self,
        model: cp_model.CpModel,
        assign: Dict,
        num_workers: int,
        num_shifts: int,
        shifts: List[Dict],
        existing_shifts: List[Dict],
        employee_ids: List[str],
        apply_timezone_offset: Callable,
        make_naive: Callable,
        is_in_month: Callable,
    ) -> None:
        """
        Apply all constraints to the model in sequence.

        This is a convenience method that applies all constraints.
        You can modify this method to enable/disable specific constraints
        or call individual constraint methods for more granular control.

        Args:
            model: CP-SAT model
            assign: Assignment variables dict
            num_workers: Number of workers
            num_shifts: Number of shifts
            shifts: List of shift dictionaries
            existing_shifts: List of previously assigned shifts
            employee_ids: List of employee IDs
            apply_timezone_offset: Function to apply timezone offset
            make_naive: Function to convert datetime to naive
            is_in_month: Function to check if datetime is in target month
        """
        # Add all constraints
        self.add_one_worker_per_shift(model, assign, num_workers, num_shifts)
        self.add_daily_hour_limits(
            model,
            assign,
            num_workers,
            shifts,
            existing_shifts,
            employee_ids,
            apply_timezone_offset,
            make_naive,
        )
        self.add_monthly_hour_limits(
            model,
            assign,
            num_workers,
            num_shifts,
            shifts,
            existing_shifts,
            employee_ids,
            apply_timezone_offset,
            make_naive,
            is_in_month,
        )
        self.add_rest_period_between_shifts(
            model, assign, num_workers, num_shifts, shifts
        )
        self.add_no_overlapping_shifts(model, assign, num_workers, num_shifts, shifts)
        self.add_existing_shift_constraints(
            model,
            assign,
            num_shifts,
            shifts,
            existing_shifts,
            employee_ids,
            apply_timezone_offset,
            make_naive,
        )

        # Set objective function
        self.set_objective_maximise_assignments(model, assign, num_workers, num_shifts)
