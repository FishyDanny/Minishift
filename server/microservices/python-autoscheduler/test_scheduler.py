"""
Comprehensive tests for the shift auto-scheduler with timezone offset handling.

IMPORTANT: Timezone Offset Behavior
-----------------------------------
Postgres stores every timestamp as a real instant (TIMESTAMPTZ), so shifts and
availabilities arrive in the same frame — UTC. timezone_offset_hours is the
venue's offset east of UTC (11 for Sydney in November) and is applied to
shifts, availabilities and existing shifts alike, converting them all to local
wall-clock time before anything is compared.

That conversion matters for more than matching: the 12-hour daily cap groups
shifts by calendar day, and that has to be the venue's day, not a UTC day.

Test Strategy:
- Shifts are written as the UTC instants the database would hold, with a
  comment giving the local time they correspond to
- Availabilities use the `local()` helper, which does the same conversion
- Verify the scheduler lines both up and assigns correctly
"""

import unittest
from datetime import datetime, timedelta, timezone

from scheduler import ShiftAutoScheduler

# The offset the tests schedule against (Sydney daylight time in November).
LOCAL_OFFSET = timedelta(hours=11)


def local(year, month, day, hour, minute=0, second=0):
    """
    A local wall-clock time expressed as the UTC instant the database stores.

    Shifts and availabilities are both real instants in Postgres, and the
    solver converts both into local time before comparing them, so test
    fixtures have to be written the same way round.
    """
    return (
        datetime(year, month, day, hour, minute, second, tzinfo=timezone.utc)
        - LOCAL_OFFSET
    )


class TestShiftAutoSchedulerBasic(unittest.TestCase):
    """Basic functionality tests including timezone offset handling"""

    def setUp(self):
        """Set up test data for each test"""
        self.company_id = "test-company-123"
        self.month = 11
        self.year = 2024

        # Common employee roles
        self.employee_roles = {
            "emp1": "employee",
            "emp2": "employee",
            "emp3": "team_leader",
            "emp4": "manager",
        }

    def test_timezone_offset_basic(self):
        """
        Test that timezone offset is correctly applied to shifts.

        Scenario: Database stores shift at 02:00-10:00 UTC, but it should be 13:00-21:00 local
        After applying offset of 11 hours, shift becomes 13:00-21:00
        Employee is available 12:00-22:00
        Expected: Shift should be assigned
        """
        # Shift stored in DB as 02:00-10:00 (wrong by 11 hours)
        shifts = [
            {
                "id": "shift1",
                "start": "2024-11-15T02:00:00Z",
                "end": "2024-11-15T10:00:00Z",
                "role_tag": "employee",
            }
        ]

        # Availability is correct: 12:00-22:00
        availabilities = {
            "emp1": [
                (
                    datetime(2024, 11, 15, 1, 0, 0, tzinfo=timezone.utc),
                    datetime(2024, 11, 15, 11, 0, 0, tzinfo=timezone.utc),
                )
            ]
        }

        scheduler = ShiftAutoScheduler(
            company_id=self.company_id,
            month=self.month,
            year=self.year,
            timezone_offset_hours=11,
        )

        result = scheduler.generate_schedule(
            shifts=shifts,
            availabilities=availabilities,
            employee_roles={"emp1": "employee"},
        )

        # Verify the shift was assigned
        self.assertEqual(result["status"], "optimal")
        self.assertEqual(len(result["scheduled_shifts"]), 1)
        self.assertEqual(result["scheduled_shifts"][0]["employee_id"], "emp1")
        self.assertEqual(result["scheduled_shifts"][0]["shift_id"], "shift1")

    def test_timezone_offset_prevents_invalid_assignment(self):
        """
        Test that timezone offset prevents assignment when availability doesn't cover corrected shift time.

        Scenario: Shift stored as 02:00-10:00 UTC, becomes 13:00-21:00 after offset
        Employee only available 08:00-12:00 (doesn't cover corrected time)
        Expected: Shift should NOT be assigned
        """
        shifts = [
            {
                "id": "shift1",
                "start": "2024-11-15T02:00:00Z",
                "end": "2024-11-15T10:00:00Z",
                "role_tag": "employee",
            }
        ]

        # Employee available 08:00-12:00 (doesn't cover 13:00-21:00 after offset)
        availabilities = {
            "emp1": [
                (
                    datetime(2024, 11, 14, 21, 0, 0, tzinfo=timezone.utc),
                    datetime(2024, 11, 15, 1, 0, 0, tzinfo=timezone.utc),
                )
            ]
        }

        scheduler = ShiftAutoScheduler(
            company_id=self.company_id,
            month=self.month,
            year=self.year,
            timezone_offset_hours=11,
        )

        result = scheduler.generate_schedule(
            shifts=shifts,
            availabilities=availabilities,
            employee_roles={"emp1": "employee"},
        )

        # Verify the shift was NOT assigned
        self.assertEqual(len(result["scheduled_shifts"]), 0)
        self.assertEqual(len(result["unassigned_shifts"]), 1)
        self.assertEqual(result["unassigned_shifts"][0]["shift_id"], "shift1")


class TestAvailabilityConstraints(unittest.TestCase):
    """Test availability-based assignment with timezone considerations"""

    def test_multiple_employees_with_offset(self):
        """
        Test assignment to correct employee based on availability after timezone offset.

        Scenario: 2 employees, 2 shifts (both stored with offset)
        Employee 1 available for first shift (after correction)
        Employee 2 available for second shift (after correction)
        """
        shifts = [
            {
                "id": "shift1",
                "start": "2024-11-15T02:00:00Z",  # Becomes 13:00 after +11
                "end": "2024-11-15T06:00:00Z",  # Becomes 17:00 after +11
                "role_tag": "employee",
            },
            {
                "id": "shift2",
                "start": "2024-11-15T07:00:00Z",  # Becomes 18:00 after +11
                "end": "2024-11-15T11:00:00Z",  # Becomes 22:00 after +11
                "role_tag": "employee",
            },
        ]

        availabilities = {
            "emp1": [
                (
                    datetime(2024, 11, 15, 1, 0, 0, tzinfo=timezone.utc),
                    datetime(2024, 11, 15, 6, 30, 0, tzinfo=timezone.utc),
                )
            ],
            "emp2": [
                (
                    datetime(2024, 11, 15, 6, 0, 0, tzinfo=timezone.utc),
                    datetime(2024, 11, 15, 12, 0, 0, tzinfo=timezone.utc),
                )
            ],
        }

        employee_roles = {"emp1": "employee", "emp2": "employee"}

        scheduler = ShiftAutoScheduler(
            company_id="test-company", month=11, year=2024, timezone_offset_hours=11
        )

        result = scheduler.generate_schedule(
            shifts=shifts, availabilities=availabilities, employee_roles=employee_roles
        )

        # Both shifts should be assigned
        self.assertEqual(len(result["scheduled_shifts"]), 2)

        # Find assignments
        shift1_assignment = next(
            s for s in result["scheduled_shifts"] if s["shift_id"] == "shift1"
        )
        shift2_assignment = next(
            s for s in result["scheduled_shifts"] if s["shift_id"] == "shift2"
        )

        self.assertEqual(shift1_assignment["employee_id"], "emp1")
        self.assertEqual(shift2_assignment["employee_id"], "emp2")

    def test_no_availability_no_assignment(self):
        """Test that shifts without any available employees remain unassigned"""
        shifts = [
            {
                "id": "shift1",
                "start": "2024-11-15T02:00:00Z",
                "end": "2024-11-15T10:00:00Z",
                "role_tag": "employee",
            }
        ]

        # No employees available
        availabilities = {"emp1": []}

        scheduler = ShiftAutoScheduler(
            company_id="test-company", month=11, year=2024, timezone_offset_hours=11
        )

        result = scheduler.generate_schedule(
            shifts=shifts,
            availabilities=availabilities,
            employee_roles={"emp1": "employee"},
        )

        self.assertEqual(len(result["scheduled_shifts"]), 0)
        self.assertEqual(len(result["unassigned_shifts"]), 1)


class TestHourLimitConstraints(unittest.TestCase):
    """Test daily and monthly hour limit enforcement with timezone offset"""

    def test_daily_hour_limit(self):
        """
        Test that daily 12-hour limit is enforced after timezone correction.

        Scenario: 3 shifts on same day (after offset correction), totaling 13 hours
        Expected: Maximum 12 hours assigned
        """
        # All shifts on Nov 15 after applying +11 offset
        shifts = [
            {
                "id": "shift1",
                "start": "2024-11-14T22:00:00Z",  # Becomes Nov 15 09:00
                "end": "2024-11-15T03:00:00Z",  # Becomes Nov 15 14:00 (5 hours)
                "role_tag": "employee",
            },
            {
                "id": "shift2",
                "start": "2024-11-15T03:00:00Z",  # Becomes Nov 15 14:00
                "end": "2024-11-15T08:00:00Z",  # Becomes Nov 15 19:00 (5 hours)
                "role_tag": "employee",
            },
            {
                "id": "shift3",
                "start": "2024-11-15T08:00:00Z",  # Becomes Nov 15 19:00
                "end": "2024-11-15T11:00:00Z",  # Becomes Nov 15 22:00 (3 hours)
                "role_tag": "employee",
            },
        ]

        # Employee available all day
        availabilities = {
            "emp1": [
                (
                    datetime(2024, 11, 14, 13, 0, 0, tzinfo=timezone.utc),
                    datetime(2024, 11, 15, 12, 59, 0, tzinfo=timezone.utc),
                )
            ]
        }

        scheduler = ShiftAutoScheduler(
            company_id="test-company", month=11, year=2024, timezone_offset_hours=11
        )

        result = scheduler.generate_schedule(
            shifts=shifts,
            availabilities=availabilities,
            employee_roles={"emp1": "employee"},
        )

        # Should only assign 2 shifts (10 hours total), not all 3 (would be 13 hours)
        self.assertLessEqual(len(result["scheduled_shifts"]), 2)

        # Calculate total hours assigned
        total_mins = sum(s["duration_mins"] for s in result["scheduled_shifts"])
        self.assertLessEqual(total_mins, 12 * 60)

    def test_monthly_hour_limit(self):
        """
        Test that monthly 152-hour limit is enforced.

        Scenario: 16 shifts of 10 hours each = 160 hours total
        Expected: Maximum 152 hours (15.2 shifts) assigned
        """
        shifts = []
        for day in range(1, 17):
            shifts.append(
                {
                    "id": f"shift{day}",
                    "start": f"2024-11-{day:02d}T02:00:00Z",  # 13:00 after offset
                    "end": f"2024-11-{day:02d}T12:00:00Z",  # 23:00 after offset (10 hours)
                    "role_tag": "employee",
                }
            )

        # Employee available all month
        availabilities = {
            "emp1": [
                (
                    datetime(2024, 10, 31, 13, 0, 0, tzinfo=timezone.utc),
                    datetime(2024, 11, 30, 12, 59, 0, tzinfo=timezone.utc),
                )
            ]
        }

        scheduler = ShiftAutoScheduler(
            company_id="test-company", month=11, year=2024, timezone_offset_hours=11
        )

        result = scheduler.generate_schedule(
            shifts=shifts,
            availabilities=availabilities,
            employee_roles={"emp1": "employee"},
        )

        # Calculate total hours
        total_mins = sum(s["duration_mins"] for s in result["scheduled_shifts"])
        total_hours = total_mins / 60

        # Should not exceed 152 hours
        self.assertLessEqual(total_hours, 152)

        # Should assign close to the limit (at least 140 hours)
        self.assertGreaterEqual(total_hours, 140)


class TestRestPeriodConstraints(unittest.TestCase):
    """Test minimum rest period enforcement between shifts"""

    def test_rest_period_with_timezone_offset(self):
        """
        Test that 10-hour rest period is enforced after timezone correction.

        Scenario: Shift 1 ends at 23:00 (after offset), Shift 2 starts at 06:00 next day
        Rest period: 7 hours (insufficient)
        Expected: Both shifts should not be assigned to same employee
        """
        shifts = [
            {
                "id": "shift1",
                "start": "2024-11-15T02:00:00Z",  # Nov 15 13:00 after offset
                "end": "2024-11-15T12:00:00Z",  # Nov 15 23:00 after offset
                "role_tag": "employee",
            },
            {
                "id": "shift2",
                "start": "2024-11-15T19:00:00Z",  # Nov 16 06:00 after offset
                "end": "2024-11-16T03:00:00Z",  # Nov 16 14:00 after offset
                "role_tag": "employee",
            },
        ]

        # Employee available both days
        availabilities = {
            "emp1": [
                (
                    datetime(2024, 11, 14, 13, 0, 0, tzinfo=timezone.utc),
                    datetime(2024, 11, 16, 12, 59, 0, tzinfo=timezone.utc),
                )
            ]
        }

        scheduler = ShiftAutoScheduler(
            company_id="test-company", month=11, year=2024, timezone_offset_hours=11
        )

        result = scheduler.generate_schedule(
            shifts=shifts,
            availabilities=availabilities,
            employee_roles={"emp1": "employee"},
        )

        # Should only assign 1 shift due to rest period violation
        self.assertEqual(len(result["scheduled_shifts"]), 1)
        self.assertEqual(len(result["unassigned_shifts"]), 1)

    def test_sufficient_rest_period(self):
        """
        Test that shifts with sufficient rest period can be assigned.

        Scenario: Shift 1 ends at 20:00, Shift 2 starts at 08:00 next day
        Rest period: 12 hours (sufficient)
        Expected: Both shifts can be assigned to same employee
        """
        shifts = [
            {
                "id": "shift1",
                "start": "2024-11-14T23:00:00Z",  # Nov 15 10:00 after offset
                "end": "2024-11-15T09:00:00Z",  # Nov 15 20:00 after offset
                "role_tag": "employee",
            },
            {
                "id": "shift2",
                "start": "2024-11-15T21:00:00Z",  # Nov 16 08:00 after offset
                "end": "2024-11-16T05:00:00Z",  # Nov 16 16:00 after offset
                "role_tag": "employee",
            },
        ]

        availabilities = {
            "emp1": [
                (
                    datetime(2024, 11, 14, 13, 0, 0, tzinfo=timezone.utc),
                    datetime(2024, 11, 16, 12, 59, 0, tzinfo=timezone.utc),
                )
            ]
        }

        scheduler = ShiftAutoScheduler(
            company_id="test-company", month=11, year=2024, timezone_offset_hours=11
        )

        result = scheduler.generate_schedule(
            shifts=shifts,
            availabilities=availabilities,
            employee_roles={"emp1": "employee"},
        )

        # Both shifts should be assigned
        self.assertEqual(len(result["scheduled_shifts"]), 2)
        self.assertEqual(result["scheduled_shifts"][0]["employee_id"], "emp1")
        self.assertEqual(result["scheduled_shifts"][1]["employee_id"], "emp1")


class TestRoleBasedAssignment(unittest.TestCase):
    """Test role hierarchy and assignment constraints"""

    def test_role_hierarchy_employee_cannot_do_manager_shift(self):
        """
        Test that employees cannot be assigned to team leader shifts.
        """
        shifts = [
            {
                "id": "shift1",
                "start": "2024-11-15T02:00:00Z",
                "end": "2024-11-15T10:00:00Z",
                "role_tag": "team_leader",
            }
        ]

        availabilities = {
            "emp1": [
                (
                    datetime(2024, 11, 14, 13, 0, 0, tzinfo=timezone.utc),
                    datetime(2024, 11, 15, 12, 59, 0, tzinfo=timezone.utc),
                )
            ]
        }

        employee_roles = {"emp1": "employee"}

        scheduler = ShiftAutoScheduler(
            company_id="test-company", month=11, year=2024, timezone_offset_hours=11
        )

        result = scheduler.generate_schedule(
            shifts=shifts, availabilities=availabilities, employee_roles=employee_roles
        )

        # Shift should not be assigned
        self.assertEqual(len(result["scheduled_shifts"]), 0)
        self.assertEqual(len(result["unassigned_shifts"]), 1)

    def test_role_hierarchy_manager_can_do_employee_shift(self):
        """
        Test that managers can be assigned to employee shifts.
        """
        shifts = [
            {
                "id": "shift1",
                "start": "2024-11-15T02:00:00Z",
                "end": "2024-11-15T10:00:00Z",
                "role_tag": "employee",
            }
        ]

        availabilities = {
            "manager1": [
                (
                    datetime(2024, 11, 14, 13, 0, 0, tzinfo=timezone.utc),
                    datetime(2024, 11, 15, 12, 59, 0, tzinfo=timezone.utc),
                )
            ]
        }

        employee_roles = {"manager1": "manager"}

        scheduler = ShiftAutoScheduler(
            company_id="test-company", month=11, year=2024, timezone_offset_hours=11
        )

        result = scheduler.generate_schedule(
            shifts=shifts, availabilities=availabilities, employee_roles=employee_roles
        )

        # Shift should be assigned to manager
        self.assertEqual(len(result["scheduled_shifts"]), 1)
        self.assertEqual(result["scheduled_shifts"][0]["employee_id"], "manager1")

    def test_admin_cannot_be_assigned_shifts(self):
        """
        Test that admin role is excluded from shift assignments.
        """
        shifts = [
            {
                "id": "shift1",
                "start": "2024-11-15T02:00:00Z",
                "end": "2024-11-15T10:00:00Z",
                "role_tag": "employee",
            }
        ]

        availabilities = {
            "admin1": [
                (
                    datetime(2024, 11, 14, 13, 0, 0, tzinfo=timezone.utc),
                    datetime(2024, 11, 15, 12, 59, 0, tzinfo=timezone.utc),
                )
            ]
        }

        employee_roles = {"admin1": "admin"}

        scheduler = ShiftAutoScheduler(
            company_id="test-company", month=11, year=2024, timezone_offset_hours=11
        )

        result = scheduler.generate_schedule(
            shifts=shifts, availabilities=availabilities, employee_roles=employee_roles
        )

        # Shift should not be assigned
        self.assertEqual(len(result["scheduled_shifts"]), 0)
        self.assertEqual(len(result["unassigned_shifts"]), 1)

    def test_mixed_roles_correct_assignment(self):
        """
        Test assignment with multiple roles and shifts.

        Scenario:
        - 1 employee shift: 13:00-17:00 (after offset)
        - 1 team_leader shift: 17:00-21:00 (after offset)
        - 1 manager shift: 08:00-12:00 (after offset)
        - 1 employee, 1 team_leader, 1 manager available

        Expected: Each assigned to appropriate or higher-level employee
        """
        shifts = [
            {
                "id": "shift_emp",
                "start": "2024-11-15T02:00:00Z",  # 13:00 after offset
                "end": "2024-11-15T06:00:00Z",  # 17:00 after offset
                "role_tag": "employee",
            },
            {
                "id": "shift_tl",
                "start": "2024-11-15T06:00:00Z",  # 17:00 after offset
                "end": "2024-11-15T10:00:00Z",  # 21:00 after offset
                "role_tag": "team_leader",
            },
            {
                "id": "shift_mgr",
                "start": "2024-11-14T21:00:00Z",  # Nov 15 08:00 after offset
                "end": "2024-11-15T01:00:00Z",  # Nov 15 12:00 after offset
                "role_tag": "manager",
            },
        ]

        availabilities = {
            "emp1": [
                (
                    datetime(2024, 11, 14, 13, 0, 0, tzinfo=timezone.utc),
                    datetime(2024, 11, 15, 12, 59, 0, tzinfo=timezone.utc),
                )
            ],
            "tl1": [
                (
                    datetime(2024, 11, 14, 13, 0, 0, tzinfo=timezone.utc),
                    datetime(2024, 11, 15, 12, 59, 0, tzinfo=timezone.utc),
                )
            ],
            "mgr1": [
                (
                    datetime(2024, 11, 14, 13, 0, 0, tzinfo=timezone.utc),
                    datetime(2024, 11, 15, 12, 59, 0, tzinfo=timezone.utc),
                )
            ],
        }

        employee_roles = {"emp1": "employee", "tl1": "team_leader", "mgr1": "manager"}

        scheduler = ShiftAutoScheduler(
            company_id="test-company", month=11, year=2024, timezone_offset_hours=11
        )

        result = scheduler.generate_schedule(
            shifts=shifts, availabilities=availabilities, employee_roles=employee_roles
        )

        # All shifts should be assigned
        self.assertEqual(len(result["scheduled_shifts"]), 3)

        # Manager shift should only go to manager
        mgr_shift = next(
            s for s in result["scheduled_shifts"] if s["shift_id"] == "shift_mgr"
        )
        self.assertEqual(mgr_shift["employee_id"], "mgr1")


class TestOverlappingShifts(unittest.TestCase):
    """Test that overlapping shifts are not assigned to the same employee"""

    def test_overlapping_shifts_not_assigned(self):
        """
        Test that overlapping shifts cannot be assigned to same employee.

        Scenario: Shift 1: 13:00-18:00, Shift 2: 16:00-21:00 (overlap 16:00-18:00)
        Expected: Only one shift assigned to the employee
        """
        shifts = [
            {
                "id": "shift1",
                "start": "2024-11-15T02:00:00Z",  # 13:00 after offset
                "end": "2024-11-15T07:00:00Z",  # 18:00 after offset
                "role_tag": "employee",
            },
            {
                "id": "shift2",
                "start": "2024-11-15T05:00:00Z",  # 16:00 after offset
                "end": "2024-11-15T10:00:00Z",  # 21:00 after offset
                "role_tag": "employee",
            },
        ]

        availabilities = {
            "emp1": [
                (
                    datetime(2024, 11, 14, 13, 0, 0, tzinfo=timezone.utc),
                    datetime(2024, 11, 15, 12, 59, 0, tzinfo=timezone.utc),
                )
            ]
        }

        scheduler = ShiftAutoScheduler(
            company_id="test-company", month=11, year=2024, timezone_offset_hours=11
        )

        result = scheduler.generate_schedule(
            shifts=shifts,
            availabilities=availabilities,
            employee_roles={"emp1": "employee"},
        )

        # Only one shift should be assigned
        self.assertEqual(len(result["scheduled_shifts"]), 1)
        self.assertEqual(len(result["unassigned_shifts"]), 1)

    def test_adjacent_shifts_can_be_assigned(self):
        """
        Test that adjacent (non-overlapping) shifts can be assigned.

        Scenario: Shift 1: 09:00-13:00, Shift 2: 13:00-17:00 (back-to-back, no overlap)
        Expected: Both shifts can be assigned
        """
        shifts = [
            {
                "id": "shift1",
                "start": "2024-11-14T22:00:00Z",  # Nov 15 09:00 after offset
                "end": "2024-11-15T02:00:00Z",  # Nov 15 13:00 after offset
                "role_tag": "employee",
            },
            {
                "id": "shift2",
                "start": "2024-11-15T02:00:00Z",  # Nov 15 13:00 after offset
                "end": "2024-11-15T06:00:00Z",  # Nov 15 17:00 after offset
                "role_tag": "employee",
            },
        ]

        availabilities = {
            "emp1": [
                (
                    datetime(2024, 11, 14, 13, 0, 0, tzinfo=timezone.utc),
                    datetime(2024, 11, 15, 12, 59, 0, tzinfo=timezone.utc),
                )
            ]
        }

        scheduler = ShiftAutoScheduler(
            company_id="test-company", month=11, year=2024, timezone_offset_hours=11
        )

        result = scheduler.generate_schedule(
            shifts=shifts,
            availabilities=availabilities,
            employee_roles={"emp1": "employee"},
        )

        # Both shifts should be assigned
        self.assertEqual(len(result["scheduled_shifts"]), 2)
        self.assertEqual(result["scheduled_shifts"][0]["employee_id"], "emp1")
        self.assertEqual(result["scheduled_shifts"][1]["employee_id"], "emp1")


class TestExistingShiftsConstraints(unittest.TestCase):
    """Test constraints with existing shifts from adjacent months"""

    def test_rest_period_with_existing_shift(self):
        """
        Test that rest period is enforced with existing shifts.

        Scenario: Existing shift on Oct 31 ends at 23:00
        New shift on Nov 1 starts at 06:00
        Rest period: 7 hours (insufficient)
        Expected: New shift not assigned to that employee
        """
        existing_shifts = [
            {
                "id": "existing1",
                "employee_id": "emp1",
                "start": "2024-10-31T02:00:00Z",  # Oct 31 13:00 after offset
                "end": "2024-10-31T12:00:00Z",  # Oct 31 23:00 after offset
            }
        ]

        shifts = [
            {
                "id": "shift1",
                "start": "2024-10-31T19:00:00Z",  # Nov 1 06:00 after offset
                "end": "2024-11-01T03:00:00Z",  # Nov 1 14:00 after offset
                "role_tag": "employee",
            }
        ]

        availabilities = {
            "emp1": [
                (
                    datetime(2024, 10, 31, 13, 0, 0, tzinfo=timezone.utc),
                    datetime(2024, 11, 1, 12, 59, 0, tzinfo=timezone.utc),
                )
            ]
        }

        scheduler = ShiftAutoScheduler(
            company_id="test-company",
            month=11,
            year=2024,
            existing_shifts=existing_shifts,
            timezone_offset_hours=11,
        )

        result = scheduler.generate_schedule(
            shifts=shifts,
            availabilities=availabilities,
            employee_roles={"emp1": "employee"},
        )

        # Shift should not be assigned due to rest period violation
        self.assertEqual(len(result["scheduled_shifts"]), 0)
        self.assertEqual(len(result["unassigned_shifts"]), 1)

    def test_overlap_with_existing_shift(self):
        """
        Test that new shifts cannot overlap with existing shifts.

        Scenario: Existing shift Nov 1 09:00-17:00
        New shift Nov 1 14:00-22:00 (overlaps 14:00-17:00)
        Expected: New shift not assigned to that employee
        """
        existing_shifts = [
            {
                "id": "existing1",
                "employee_id": "emp1",
                "start": "2024-10-31T22:00:00Z",  # Nov 1 09:00 after offset
                "end": "2024-11-01T06:00:00Z",  # Nov 1 17:00 after offset
            }
        ]

        shifts = [
            {
                "id": "shift1",
                "start": "2024-11-01T03:00:00Z",  # Nov 1 14:00 after offset
                "end": "2024-11-01T11:00:00Z",  # Nov 1 22:00 after offset
                "role_tag": "employee",
            }
        ]

        availabilities = {
            "emp1": [
                (
                    datetime(2024, 10, 31, 13, 0, 0, tzinfo=timezone.utc),
                    datetime(2024, 11, 1, 12, 59, 0, tzinfo=timezone.utc),
                )
            ]
        }

        scheduler = ShiftAutoScheduler(
            company_id="test-company",
            month=11,
            year=2024,
            existing_shifts=existing_shifts,
            timezone_offset_hours=11,
        )

        result = scheduler.generate_schedule(
            shifts=shifts,
            availabilities=availabilities,
            employee_roles={"emp1": "employee"},
        )

        # Shift should not be assigned due to overlap
        self.assertEqual(len(result["scheduled_shifts"]), 0)
        self.assertEqual(len(result["unassigned_shifts"]), 1)

    def test_existing_shift_different_employee(self):
        """
        Test that existing shifts for one employee don't affect another employee.

        Scenario: Existing shift assigned to emp1
        New shift can be assigned to emp2
        Expected: New shift assigned to emp2
        """
        existing_shifts = [
            {
                "id": "existing1",
                "employee_id": "emp1",
                "start": "2024-11-01T02:00:00Z",
                "end": "2024-11-01T10:00:00Z",
            }
        ]

        shifts = [
            {
                "id": "shift1",
                "start": "2024-11-01T02:00:00Z",  # Same time as existing
                "end": "2024-11-01T10:00:00Z",
                "role_tag": "employee",
            }
        ]

        availabilities = {
            "emp1": [
                (
                    datetime(2024, 10, 31, 13, 0, 0, tzinfo=timezone.utc),
                    datetime(2024, 11, 1, 12, 59, 0, tzinfo=timezone.utc),
                )
            ],
            "emp2": [
                (
                    datetime(2024, 10, 31, 13, 0, 0, tzinfo=timezone.utc),
                    datetime(2024, 11, 1, 12, 59, 0, tzinfo=timezone.utc),
                )
            ],
        }

        employee_roles = {"emp1": "employee", "emp2": "employee"}

        scheduler = ShiftAutoScheduler(
            company_id="test-company",
            month=11,
            year=2024,
            existing_shifts=existing_shifts,
            timezone_offset_hours=11,
        )

        result = scheduler.generate_schedule(
            shifts=shifts, availabilities=availabilities, employee_roles=employee_roles
        )

        # Shift should be assigned to emp2 (not emp1)
        self.assertEqual(len(result["scheduled_shifts"]), 1)
        self.assertEqual(result["scheduled_shifts"][0]["employee_id"], "emp2")


class TestEdgeCases(unittest.TestCase):
    """Test edge cases and boundary conditions"""

    def test_no_shifts_to_schedule(self):
        """Test handling when no shifts are provided"""
        shifts = []

        availabilities = {
            "emp1": [
                (
                    datetime(2024, 10, 31, 13, 0, 0, tzinfo=timezone.utc),
                    datetime(2024, 11, 30, 12, 59, 0, tzinfo=timezone.utc),
                )
            ]
        }

        scheduler = ShiftAutoScheduler(
            company_id="test-company", month=11, year=2024, timezone_offset_hours=11
        )

        result = scheduler.generate_schedule(
            shifts=shifts,
            availabilities=availabilities,
            employee_roles={"emp1": "employee"},
        )

        self.assertEqual(result["status"], "no_shifts")
        self.assertEqual(len(result["scheduled_shifts"]), 0)

    def test_no_employees_available(self):
        """Test handling when no employees are available"""
        shifts = [
            {
                "id": "shift1",
                "start": "2024-11-15T02:00:00Z",
                "end": "2024-11-15T10:00:00Z",
                "role_tag": "employee",
            }
        ]

        availabilities = {}
        employee_roles = {}

        scheduler = ShiftAutoScheduler(
            company_id="test-company", month=11, year=2024, timezone_offset_hours=11
        )

        result = scheduler.generate_schedule(
            shifts=shifts, availabilities=availabilities, employee_roles=employee_roles
        )

        # All shifts should be unassigned
        self.assertEqual(len(result["scheduled_shifts"]), 0)
        self.assertEqual(len(result["unassigned_shifts"]), 1)

    def test_shifts_outside_target_month_filtered(self):
        """
        Test that shifts outside the target month are filtered out.

        Scenario: Provide shifts for Oct, Nov, and Dec when scheduling for Nov
        Expected: Only Nov shifts are considered
        """
        shifts = [
            {
                "id": "shift_oct",
                "start": "2024-10-15T02:00:00Z",
                "end": "2024-10-15T10:00:00Z",
                "role_tag": "employee",
            },
            {
                "id": "shift_nov",
                "start": "2024-11-15T02:00:00Z",
                "end": "2024-11-15T10:00:00Z",
                "role_tag": "employee",
            },
            {
                "id": "shift_dec",
                "start": "2024-12-15T02:00:00Z",
                "end": "2024-12-15T10:00:00Z",
                "role_tag": "employee",
            },
        ]

        availabilities = {
            "emp1": [
                (
                    datetime(2024, 9, 30, 13, 0, 0, tzinfo=timezone.utc),
                    datetime(2024, 12, 31, 12, 59, 0, tzinfo=timezone.utc),
                )
            ]
        }

        scheduler = ShiftAutoScheduler(
            company_id="test-company", month=11, year=2024, timezone_offset_hours=11
        )

        result = scheduler.generate_schedule(
            shifts=shifts,
            availabilities=availabilities,
            employee_roles={"emp1": "employee"},
        )

        # Only Nov shift should be scheduled
        self.assertEqual(len(result["scheduled_shifts"]), 1)
        self.assertEqual(result["scheduled_shifts"][0]["shift_id"], "shift_nov")

    def test_zero_timezone_offset(self):
        """
        Test scheduling with zero timezone offset (no correction needed).

        Scenario: Shift at 13:00-21:00 UTC, offset=0
        Employee available 13:00-22:00 UTC
        Expected: Shift assigned without any timezone correction
        """
        shifts = [
            {
                "id": "shift1",
                "start": "2024-11-15T13:00:00Z",
                "end": "2024-11-15T21:00:00Z",
                "role_tag": "employee",
            }
        ]

        availabilities = {
            "emp1": [
                (
                    datetime(2024, 11, 15, 13, 0, 0, tzinfo=timezone.utc),
                    datetime(2024, 11, 15, 22, 0, 0, tzinfo=timezone.utc),
                )
            ]
        }

        # Use offset of 0 (no correction)
        scheduler = ShiftAutoScheduler(
            company_id="test-company", month=11, year=2024, timezone_offset_hours=0
        )

        result = scheduler.generate_schedule(
            shifts=shifts,
            availabilities=availabilities,
            employee_roles={"emp1": "employee"},
        )

        # Shift should be assigned
        self.assertEqual(len(result["scheduled_shifts"]), 1)
        self.assertEqual(result["scheduled_shifts"][0]["employee_id"], "emp1")

    def test_month_boundary_with_offset(self):
        """
        Test shift that crosses month boundary after timezone offset.

        Scenario: Shift stored as Oct 31 22:00 to Nov 1 06:00 UTC
        After +11 offset: Nov 1 09:00 to Nov 1 17:00 (entirely in November)
        Scheduling for November
        Expected: Shift should be included and assigned
        """
        shifts = [
            {
                "id": "shift1",
                "start": "2024-10-31T22:00:00Z",  # Becomes Nov 1 09:00 after offset
                "end": "2024-11-01T06:00:00Z",  # Becomes Nov 1 17:00 after offset
                "role_tag": "employee",
            }
        ]

        availabilities = {
            "emp1": [
                (
                    datetime(2024, 10, 31, 13, 0, 0, tzinfo=timezone.utc),
                    datetime(2024, 11, 1, 12, 59, 0, tzinfo=timezone.utc),
                )
            ]
        }

        scheduler = ShiftAutoScheduler(
            company_id="test-company", month=11, year=2024, timezone_offset_hours=11
        )

        result = scheduler.generate_schedule(
            shifts=shifts,
            availabilities=availabilities,
            employee_roles={"emp1": "employee"},
        )

        # Shift should be scheduled (it's in November after correction)
        self.assertEqual(len(result["scheduled_shifts"]), 1)
        self.assertEqual(result["scheduled_shifts"][0]["shift_id"], "shift1")


class TestComplexScenarios(unittest.TestCase):
    """Test complex real-world scenarios combining multiple constraints"""

    def test_realistic_week_schedule(self):
        """
        Test a realistic weekly schedule with multiple employees and constraints.

        Scenario: 5-day work week, 2 shifts per day, 3 employees
        Each employee has different availability and roles
        """
        # Create 10 shifts (2 per day for 5 days)
        shifts = []
        for day in range(1, 6):
            # Morning shift: 09:00-17:00
            shifts.append(
                {
                    "id": f"shift_morning_day{day}",
                    "start": f"2024-11-{day:02d}T22:00:00Z",  # 09:00 after +11
                    "end": (
                        f"2024-11-{day:02d}T06:00:00Z"
                        if day > 1
                        else "2024-11-01T06:00:00Z"
                    ),
                    "role_tag": "employee",
                }
            )
            # Evening shift: 17:00-01:00 next day
            shifts.append(
                {
                    "id": f"shift_evening_day{day}",
                    "start": f"2024-11-{day:02d}T06:00:00Z",
                    "end": f"2024-11-{day:02d}T14:00:00Z",
                    "role_tag": "team_leader",
                }
            )

        # Fix the morning shift times properly
        shifts[0] = {
            "id": "shift_morning_day1",
            "start": "2024-10-31T22:00:00Z",  # Nov 1 09:00 after +11
            "end": "2024-11-01T06:00:00Z",  # Nov 1 17:00 after +11
            "role_tag": "employee",
        }
        for day in range(2, 6):
            shifts[(day - 1) * 2] = {
                "id": f"shift_morning_day{day}",
                "start": f"2024-11-{day-1:02d}T22:00:00Z",  # 09:00 after +11
                "end": f"2024-11-{day:02d}T06:00:00Z",  # 17:00 after +11
                "role_tag": "employee",
            }

        # Windows are written as local wall-clock times and converted to the
        # UTC instants the database would hold, matching how the shifts above
        # are expressed.
        availabilities = {
            # Employee 1: Available mornings only
            "emp1": [
                (
                    local(2024, 11, day, 0, 0),
                    local(2024, 11, day, 18, 0),
                )
                for day in range(1, 6)
            ],
            # Team leader: Available evenings only
            "tl1": [
                (
                    local(2024, 11, day, 16, 0),
                    local(2024, 11, day + 1 if day < 5 else day, 2, 0),
                )
                for day in range(1, 6)
            ],
            # Manager: Available all day but prefers to work minimally
            "mgr1": [
                (
                    local(2024, 11, day, 0, 0),
                    local(2024, 11, day, 23, 59),
                )
                for day in range(1, 6)
            ],
        }

        # Flatten availability lists
        availabilities["emp1"] = [
            (start, end) for avails in availabilities["emp1"] for start, end in [avails]
        ]
        availabilities["tl1"] = [
            (start, end) for avails in availabilities["tl1"] for start, end in [avails]
        ]
        availabilities["mgr1"] = [
            (start, end) for avails in availabilities["mgr1"] for start, end in [avails]
        ]

        employee_roles = {"emp1": "employee", "tl1": "team_leader", "mgr1": "manager"}

        scheduler = ShiftAutoScheduler(
            company_id="test-company", month=11, year=2024, timezone_offset_hours=11
        )

        result = scheduler.generate_schedule(
            shifts=shifts, availabilities=availabilities, employee_roles=employee_roles
        )

        # Should be able to assign most shifts
        self.assertGreater(len(result["scheduled_shifts"]), 5)

        # Verify no single employee works more than daily limit
        employee_hours_by_day = {}
        for shift in result["scheduled_shifts"]:
            emp_id = shift["employee_id"]
            shift_id = shift["shift_id"]
            duration = shift["duration_mins"]

            # Extract day from shift_id
            day = shift_id.split("_")[-1]

            key = (emp_id, day)
            employee_hours_by_day[key] = employee_hours_by_day.get(key, 0) + duration

        for (emp_id, day), minutes in employee_hours_by_day.items():
            self.assertLessEqual(
                minutes,
                12 * 60,
                f"Employee {emp_id} worked {minutes/60} hours on {day}, exceeding 12-hour limit",
            )


def two_shift_days(first_day, num_days, role_tag="employee"):
    """
    Two non-overlapping five-hour shifts a day (08:00-13:00 and 14:00-19:00
    local) in November 2024, as UTC instants.
    """
    shifts = []
    for day in range(first_day, first_day + num_days):
        for label, hour in (("am", 8), ("pm", 14)):
            shifts.append(
                {
                    "id": f"d{day}_{label}",
                    "start": local(2024, 11, day, hour).isoformat(),
                    "end": local(2024, 11, day, hour + 5).isoformat(),
                    "role_tag": role_tag,
                }
            )
    return shifts


def all_month():
    """One availability window covering all of November 2024 local time."""
    return [(local(2024, 11, 1, 0), local(2024, 11, 30, 23, 59))]


def shift_counts(result, employee_ids):
    counts = {e: 0 for e in employee_ids}
    for s in result["scheduled_shifts"]:
        counts[s["employee_id"]] += 1
    return counts


class TestFairness(unittest.TestCase):
    """Phase 2 spreads hours without filling fewer shifts"""

    def test_hours_spread_across_available_staff(self):
        """
        Four staff available all week and 14 five-hour shifts. Before phase 2
        one person could get all 14; now nobody gets more than 4.
        """
        staff = ["emp1", "emp2", "emp3", "emp4"]
        scheduler = ShiftAutoScheduler(
            company_id="c", month=11, year=2024, timezone_offset_hours=11
        )
        result = scheduler.generate_schedule(
            shifts=two_shift_days(4, 7),
            availabilities={e: all_month() for e in staff},
            employee_roles={e: "employee" for e in staff},
        )

        self.assertEqual(result["statistics"]["total_shifts_scheduled"], 14)
        counts = shift_counts(result, staff)
        self.assertLessEqual(max(counts.values()), 4, counts)

        minutes = result["statistics"]["worker_minutes"]
        hours = [minutes.get(e, 0) / 60 for e in staff]
        self.assertLessEqual(max(hours) - min(hours), 5, hours)

    def test_existing_hours_count_towards_load(self):
        """
        emp_a already has 20 hours in the month, so the six new shifts go to
        the other two.
        """
        existing = [
            {
                "id": f"existing{day}",
                "employee_id": "emp_a",
                "start": local(2024, 11, day, 8).isoformat(),
                "end": local(2024, 11, day, 13).isoformat(),
            }
            for day in range(20, 24)
        ]
        staff = ["emp_a", "emp_b", "emp_c"]
        scheduler = ShiftAutoScheduler(
            company_id="c",
            month=11,
            year=2024,
            existing_shifts=existing,
            timezone_offset_hours=11,
        )
        result = scheduler.generate_schedule(
            shifts=two_shift_days(4, 3),
            availabilities={e: all_month() for e in staff},
            employee_roles={e: "employee" for e in staff},
        )

        self.assertEqual(result["statistics"]["total_shifts_scheduled"], 6)
        counts = shift_counts(result, staff)
        self.assertLess(counts["emp_a"], counts["emp_b"], counts)
        self.assertLess(counts["emp_a"], counts["emp_c"], counts)

    def test_fairness_never_drops_a_fillable_shift(self):
        """
        Only tl1 can take the three team leader shifts. Balancing would
        rather give tl1 nothing, but the filled count from phase 1 is held,
        so all four shifts are filled and only the open shift goes to emp1.
        """
        shifts = [
            {
                "id": f"tl_day{day}",
                "start": local(2024, 11, day, 8).isoformat(),
                "end": local(2024, 11, day, 13).isoformat(),
                "role_tag": "team_leader",
            }
            for day in (4, 5, 6)
        ]
        shifts.append(
            {
                "id": "open_day7",
                "start": local(2024, 11, 7, 8).isoformat(),
                "end": local(2024, 11, 7, 13).isoformat(),
                "role_tag": "employee",
            }
        )
        scheduler = ShiftAutoScheduler(
            company_id="c", month=11, year=2024, timezone_offset_hours=11
        )
        result = scheduler.generate_schedule(
            shifts=shifts,
            availabilities={"tl1": all_month(), "emp1": all_month()},
            employee_roles={"tl1": "team_leader", "emp1": "employee"},
        )

        self.assertEqual(result["statistics"]["total_shifts_scheduled"], 4)
        by_id = {s["shift_id"]: s["employee_id"] for s in result["scheduled_shifts"]}
        for day in (4, 5, 6):
            self.assertEqual(by_id[f"tl_day{day}"], "tl1")
        self.assertEqual(by_id["open_day7"], "emp1")

    def test_existing_hours_over_the_cap_do_not_sink_the_solve(self):
        """
        emp1 already has a manual 13-hour shift, over the 12-hour daily cap.
        That used to make the whole model infeasible (a 400 for everyone);
        now emp1 just gets nothing new that day and the rest is rostered.
        """
        existing = [
            {
                "id": "long_manual",
                "employee_id": "emp1",
                "start": local(2024, 11, 5, 6).isoformat(),
                "end": local(2024, 11, 5, 19).isoformat(),
            }
        ]
        shifts = [
            {
                "id": "evening_5th",
                "start": local(2024, 11, 5, 19).isoformat(),
                "end": local(2024, 11, 5, 23).isoformat(),
                "role_tag": "employee",
            },
            {
                "id": "day_20th",
                "start": local(2024, 11, 20, 9).isoformat(),
                "end": local(2024, 11, 20, 17).isoformat(),
                "role_tag": "employee",
            },
        ]
        scheduler = ShiftAutoScheduler(
            company_id="c",
            month=11,
            year=2024,
            existing_shifts=existing,
            timezone_offset_hours=11,
        )
        result = scheduler.generate_schedule(
            shifts=shifts,
            availabilities={"emp1": all_month()},
            employee_roles={"emp1": "employee"},
        )

        self.assertNotEqual(result["status"], "infeasible")
        self.assertEqual(
            [s["shift_id"] for s in result["scheduled_shifts"]], ["day_20th"]
        )
        [unfilled] = result["unassigned_shifts"]
        daily = unfilled["blockers"][0]["reasons"][0]
        self.assertEqual(daily["code"], "daily")
        self.assertEqual(daily["hours_already"], 13.0)
        self.assertEqual(daily["source"], "existing")

    def test_single_worker_still_gets_every_shift(self):
        scheduler = ShiftAutoScheduler(
            company_id="c", month=11, year=2024, timezone_offset_hours=11
        )
        result = scheduler.generate_schedule(
            shifts=two_shift_days(4, 2),
            availabilities={"emp1": all_month()},
            employee_roles={"emp1": "employee"},
        )
        self.assertEqual(result["statistics"]["total_shifts_scheduled"], 4)
        self.assertEqual(result["statistics"]["worker_minutes"], {"emp1": 1200})
        self.assertEqual(result["statistics"]["worker_hours"], {"emp1": 20})
        self.assertEqual(result["status"], "optimal")


if __name__ == "__main__":
    # Run tests with verbose output
    unittest.main(verbosity=2)
