"""
Tests for "why couldn't this shift be filled?" (explain.py).

Unit tests work in local naive time (no to_local), so every datetime below
is the venue's wall-clock time. The endpoint and end-to-end tests go through
the UTC -> local conversion like real requests.
"""

import asyncio
import random
import unittest
from datetime import datetime, timedelta, timezone

from ortools.sat.python import cp_model

from explain import explain_unfilled
from scheduler import ShiftAutoScheduler
from scheduler_api import ExplainRequest, explain_unfilled_shifts

LIMITS = {"max_daily_mins": 12 * 60, "max_monthly_mins": 152 * 60, "min_rest_mins": 600}


def oct_(day, hour, minute=0):
    """A local wall-clock time in October 2026."""
    return datetime(2026, 10, day, hour, minute)


def shift(shift_id, start, end, role_tag="employee"):
    return {"id": shift_id, "start": start, "end": end, "role_tag": role_tag}


def held(employee_id, start, end, source="existing", shift_id=None):
    return {
        "employee_id": employee_id,
        "start": start,
        "end": end,
        "source": source,
        "shift_id": shift_id,
    }


def all_week():
    return [(oct_(1, 0), oct_(31, 23, 59))]


def explain_one(unfilled, assigned=(), availabilities=None, roles=None, limits=None):
    """Explain a single shift and return its entry."""
    return explain_unfilled(
        unfilled_shifts=[unfilled],
        assigned_shifts=list(assigned),
        availabilities=availabilities or {},
        employee_roles=roles or {},
        limits=limits or LIMITS,
    )[0]


def reasons_of(entry, employee_id):
    for blocker in entry["blockers"]:
        if blocker["employee_id"] == employee_id:
            return blocker["reasons"]
    return []


def codes_of(entry, employee_id):
    return [r["code"] for r in reasons_of(entry, employee_id)]


class TestReasonCodes(unittest.TestCase):
    """Each rule on its own"""

    def test_no_availability(self):
        entry = explain_one(
            shift("s1", oct_(6, 9), oct_(6, 17)),
            availabilities={"b": []},
            roles={"a": "employee", "b": "employee"},
        )
        self.assertEqual(
            reasons_of(entry, "a"), [{"code": "no_availability", "source": "existing"}]
        )
        self.assertEqual(codes_of(entry, "b"), ["no_availability"])

    def test_unavailable_lists_windows_on_that_day(self):
        availabilities = {
            "a": [
                (oct_(5, 7), oct_(5, 15)),  # another day
                (oct_(6, 7), oct_(6, 15)),
                (oct_(5, 22), oct_(6, 1)),  # runs into the shift's day
            ]
        }
        entry = explain_one(
            shift("s1", oct_(6, 14), oct_(6, 20)),
            availabilities=availabilities,
            roles={"a": "employee"},
        )
        self.assertEqual(
            reasons_of(entry, "a"),
            [
                {
                    "code": "unavailable",
                    "source": "existing",
                    "windows": [
                        {"start": "2026-10-05T22:00:00", "end": "2026-10-06T01:00:00"},
                        {"start": "2026-10-06T07:00:00", "end": "2026-10-06T15:00:00"},
                    ],
                }
            ],
        )

    def test_unavailable_with_no_windows_that_day(self):
        entry = explain_one(
            shift("s1", oct_(6, 14), oct_(6, 20)),
            availabilities={"a": [(oct_(9, 7), oct_(9, 15))]},
            roles={"a": "employee"},
        )
        self.assertEqual(reasons_of(entry, "a")[0]["windows"], [])

    def test_window_must_cover_the_whole_shift(self):
        entry = explain_one(
            shift("s1", oct_(6, 9), oct_(6, 17)),
            availabilities={"a": [(oct_(6, 9), oct_(6, 17))]},
            roles={"a": "employee"},
        )
        self.assertEqual(entry["unexplained"], ["a"])

    def test_role(self):
        entry = explain_one(
            shift("s1", oct_(6, 9), oct_(6, 17), role_tag="team_leader"),
            availabilities={"a": all_week(), "m": all_week()},
            roles={"a": "employee", "m": "manager"},
        )
        self.assertEqual(
            reasons_of(entry, "a"),
            [
                {
                    "code": "role",
                    "source": "existing",
                    "employee_role": "employee",
                    "shift_role": "team_leader",
                }
            ],
        )
        self.assertEqual(entry["unexplained"], ["m"])

    def test_overlap(self):
        entry = explain_one(
            shift("s1", oct_(6, 14), oct_(6, 20)),
            assigned=[held("a", oct_(6, 9), oct_(6, 15))],
            availabilities={"a": all_week()},
            roles={"a": "employee"},
        )
        self.assertEqual(
            reasons_of(entry, "a"),
            [
                {
                    "code": "overlap",
                    "source": "existing",
                    "other_start": "2026-10-06T09:00:00",
                    "other_end": "2026-10-06T15:00:00",
                }
            ],
        )

    def test_back_to_back_is_not_overlap(self):
        entry = explain_one(
            shift("s1", oct_(6, 13), oct_(6, 17)),
            assigned=[held("a", oct_(6, 9), oct_(6, 13))],
            availabilities={"a": all_week()},
            roles={"a": "employee"},
        )
        self.assertEqual(entry["unexplained"], ["a"])

    def test_daily(self):
        entry = explain_one(
            shift("s1", oct_(6, 15), oct_(6, 20)),
            assigned=[held("a", oct_(6, 6), oct_(6, 14))],
            availabilities={"a": all_week()},
            roles={"a": "employee"},
        )
        self.assertEqual(
            reasons_of(entry, "a"),
            [
                {
                    "code": "daily",
                    "source": "existing",
                    "date": "2026-10-06",
                    "hours_already": 8.0,
                    "shift_hours": 5.0,
                    "limit_hours": 12.0,
                }
            ],
        )

    def test_daily_groups_by_start_date(self):
        """An overnight shift counts towards the day it starts on."""
        entry = explain_one(
            shift("s1", oct_(7, 12), oct_(7, 17)),
            assigned=[held("a", oct_(6, 20), oct_(7, 2))],
            availabilities={"a": all_week()},
            roles={"a": "employee"},
            limits={**LIMITS, "max_daily_mins": 6 * 60, "min_rest_mins": 0},
        )
        self.assertEqual(entry["unexplained"], ["a"])

    def test_monthly(self):
        limits = {**LIMITS, "max_monthly_mins": 20 * 60}
        entry = explain_one(
            shift("s1", oct_(20, 9), oct_(20, 14)),
            assigned=[
                held("a", oct_(day, 9), oct_(day, 15)) for day in (2, 3, 4)
            ]  # 18h in October
            + [held("a", datetime(2026, 9, 29, 9), datetime(2026, 9, 29, 17))],
            availabilities={"a": all_week()},
            roles={"a": "employee"},
            limits=limits,
        )
        self.assertEqual(
            reasons_of(entry, "a"),
            [
                {
                    "code": "monthly",
                    "source": "existing",
                    "month": "2026-10",
                    "hours_already": 18.0,
                    "shift_hours": 5.0,
                    "limit_hours": 20.0,
                }
            ],
        )

    def test_monthly_uses_each_shifts_own_month(self):
        """A shift in November is judged against November hours only."""
        limits = {**LIMITS, "max_monthly_mins": 20 * 60}
        entry = explain_one(
            shift("s1", datetime(2026, 11, 2, 9), datetime(2026, 11, 2, 14)),
            assigned=[held("a", oct_(day, 9), oct_(day, 15)) for day in (2, 3, 4)],
            availabilities={"a": [(oct_(1, 0), datetime(2026, 11, 30))]},
            roles={"a": "employee"},
            limits=limits,
        )
        self.assertEqual(entry["unexplained"], ["a"])

    def test_rest_after_a_late_close(self):
        entry = explain_one(
            shift("s1", oct_(7, 6), oct_(7, 14)),
            assigned=[held("a", oct_(6, 13), oct_(6, 21))],
            availabilities={"a": all_week()},
            roles={"a": "employee"},
        )
        self.assertEqual(
            reasons_of(entry, "a"),
            [
                {
                    "code": "rest",
                    "source": "existing",
                    "other_start": "2026-10-06T13:00:00",
                    "other_end": "2026-10-06T21:00:00",
                    "rest_hours": 9.0,
                    "limit_hours": 10.0,
                }
            ],
        )

    def test_rest_before_an_early_open(self):
        entry = explain_one(
            shift("s1", oct_(6, 13), oct_(6, 21, 30)),
            assigned=[held("a", oct_(7, 6), oct_(7, 14))],
            availabilities={"a": all_week()},
            roles={"a": "employee"},
        )
        rest = reasons_of(entry, "a")[0]
        self.assertEqual(rest["code"], "rest")
        self.assertEqual(rest["rest_hours"], 8.5)

    def test_rest_does_not_apply_on_the_same_day(self):
        entry = explain_one(
            shift("s1", oct_(6, 15), oct_(6, 19)),
            assigned=[held("a", oct_(6, 6), oct_(6, 10))],
            availabilities={"a": all_week()},
            roles={"a": "employee"},
        )
        self.assertEqual(entry["unexplained"], ["a"])


class TestExplainBehaviour(unittest.TestCase):
    """Combining reasons, sources and who is listed"""

    def test_every_reason_for_one_person(self):
        entry = explain_one(
            shift("s1", oct_(7, 6), oct_(7, 14), role_tag="manager"),
            assigned=[
                held("a", oct_(6, 13), oct_(6, 21)),
                held("a", oct_(7, 10), oct_(7, 12)),
            ],
            availabilities={"a": [(oct_(7, 7), oct_(7, 15))]},
            roles={"a": "employee"},
        )
        self.assertEqual(
            codes_of(entry, "a"), ["unavailable", "role", "overlap", "rest"]
        )

    def test_source_roster_when_this_solve_caused_it(self):
        entry = explain_one(
            shift("s1", oct_(7, 6), oct_(7, 14)),
            assigned=[
                held("a", oct_(6, 13), oct_(6, 21), source="roster"),
                held("a", oct_(7, 13), oct_(7, 16), source="existing"),
            ],
            availabilities={"a": all_week()},
            roles={"a": "employee"},
        )
        by_code = {r["code"]: r for r in reasons_of(entry, "a")}
        self.assertEqual(by_code["rest"]["source"], "roster")
        self.assertEqual(by_code["overlap"]["source"], "existing")

    def test_daily_source_mixes_existing_and_roster(self):
        entry = explain_one(
            shift("s1", oct_(6, 18), oct_(6, 22)),
            assigned=[
                held("a", oct_(6, 6), oct_(6, 10), source="existing"),
                held("a", oct_(6, 11), oct_(6, 16), source="roster"),
                held("b", oct_(6, 6), oct_(6, 15), source="existing"),
            ],
            availabilities={"a": all_week(), "b": all_week()},
            roles={"a": "employee", "b": "employee"},
        )
        daily_a = reasons_of(entry, "a")[0]
        self.assertEqual((daily_a["code"], daily_a["source"]), ("daily", "roster"))
        self.assertEqual(daily_a["hours_already"], 9.0)
        daily_b = reasons_of(entry, "b")[0]
        self.assertEqual((daily_b["code"], daily_b["source"]), ("daily", "existing"))

    def test_admin_is_never_listed(self):
        entry = explain_one(
            shift("s1", oct_(6, 9), oct_(6, 17)),
            availabilities={"boss": all_week(), "a": all_week()},
            roles={"boss": "admin", "a": "employee"},
        )
        listed = [b["employee_id"] for b in entry["blockers"]] + entry["unexplained"]
        self.assertNotIn("boss", listed)
        self.assertEqual(entry["unexplained"], ["a"])

    def test_output_shape(self):
        entry = explain_one(
            shift("s1", oct_(6, 9), oct_(6, 17), role_tag="team_leader"),
            availabilities={"a": all_week()},
            roles={"a": "employee"},
        )
        self.assertEqual(
            set(entry),
            {"shift_id", "start", "end", "role_tag", "blockers", "unexplained"},
        )
        self.assertEqual(entry["shift_id"], "s1")
        self.assertEqual(entry["start"], "2026-10-06T09:00:00")
        self.assertEqual(entry["role_tag"], "team_leader")

    def test_the_shift_itself_is_not_its_own_conflict(self):
        entry = explain_one(
            shift("s1", oct_(6, 9), oct_(6, 17)),
            assigned=[held("a", oct_(6, 9), oct_(6, 17), shift_id="s1")],
            availabilities={"a": all_week()},
            roles={"a": "employee"},
        )
        self.assertEqual(entry["unexplained"], ["a"])

    def test_to_local_converts_every_input(self):
        """UTC strings go through the converter, including DST."""
        from venue_time import make_local_converter

        result = explain_unfilled(
            unfilled_shifts=[
                {
                    "id": "s1",
                    "start": "2026-10-05T19:00:00Z",  # 6 Oct 06:00 AEDT
                    "end": "2026-10-06T03:00:00Z",
                    "role_tag": "employee",
                }
            ],
            assigned_shifts=[
                {
                    "employee_id": "a",
                    "start": "2026-10-05T02:00:00Z",  # 5 Oct 13:00 AEDT
                    "end": "2026-10-05T10:00:00Z",  # 5 Oct 21:00 AEDT
                    "source": "existing",
                }
            ],
            availabilities={
                "a": [
                    (
                        datetime(2026, 10, 5, 19, tzinfo=timezone.utc),
                        datetime(2026, 10, 6, 10, tzinfo=timezone.utc),
                    )
                ]
            },
            employee_roles={"a": "employee"},
            limits=LIMITS,
            to_local=make_local_converter("Australia/Sydney"),
        )[0]
        self.assertEqual(result["start"], "2026-10-06T06:00:00")
        self.assertEqual(codes_of(result, "a"), ["rest"])
        self.assertEqual(reasons_of(result, "a")[0]["rest_hours"], 9.0)

    def test_aware_times_without_converter_are_rejected(self):
        with self.assertRaises(ValueError):
            explain_one(
                shift(
                    "s1",
                    datetime(2026, 10, 6, 9, tzinfo=timezone.utc),
                    datetime(2026, 10, 6, 17, tzinfo=timezone.utc),
                ),
                roles={"a": "employee"},
            )


class TestExplainEndpoint(unittest.TestCase):
    """
    POST /api/scheduler/explain. httpx is not installed in the image, so the
    async handler is called directly instead of through TestClient.
    """

    def test_explains_without_solving(self):
        request = ExplainRequest(
            shifts=[
                {
                    "id": "open_6am",
                    "start": "2026-10-06T19:00:00.000Z",  # 7 Oct 06:00 AEDT
                    "end": "2026-10-07T03:00:00.000Z",  # 7 Oct 14:00 AEDT
                    "role_tag": "team_leader",
                }
            ],
            assigned_shifts=[
                {
                    "shift_id": "close",
                    "employee_id": "tl1",
                    "start": "2026-10-06T02:00:00.000Z",  # 6 Oct 13:00
                    "end": "2026-10-06T10:00:00.000Z",  # 6 Oct 21:00
                }
            ],
            availabilities={
                emp_id: [
                    {
                        "start": "2026-09-30T14:00:00.000Z",  # 1 Oct 00:00 AEST
                        "end": "2026-10-31T12:59:00.000Z",  # 31 Oct 23:59 AEDT
                    }
                ]
                for emp_id in ("tl1", "emp1")
            },
            employee_roles={
                "tl1": "team_leader",
                "emp1": "employee",
                "new_starter": "employee",
                "boss": "admin",
            },
            timezone_name="Australia/Sydney",
        )
        response = asyncio.run(explain_unfilled_shifts(request))

        self.assertTrue(response["success"])
        [entry] = response["data"]["unassigned_shifts"]
        self.assertEqual(entry["shift_id"], "open_6am")
        self.assertEqual(entry["start"], "2026-10-07T06:00:00")

        rest = reasons_of(entry, "tl1")
        self.assertEqual(len(rest), 1)
        self.assertEqual(rest[0]["code"], "rest")
        self.assertEqual(rest[0]["source"], "existing")
        # Limits fall back to LABOUR_LAW_CONFIG
        self.assertEqual(rest[0]["limit_hours"], 10.0)
        self.assertEqual(codes_of(entry, "emp1"), ["role"])
        self.assertEqual(codes_of(entry, "new_starter")[0], "no_availability")
        self.assertNotIn("boss", [b["employee_id"] for b in entry["blockers"]])
        self.assertEqual(entry["unexplained"], [])

    def test_company_limits_and_offset_fallback(self):
        request = ExplainRequest(
            shifts=[
                {
                    "id": "s1",
                    "start": "2026-10-06T08:00:00Z",
                    "end": "2026-10-06T12:00:00Z",
                    "role_tag": "employee",
                }
            ],
            assigned_shifts=[
                {
                    "employee_id": "a",
                    "start": "2026-10-06T01:00:00Z",
                    "end": "2026-10-06T07:00:00Z",
                }
            ],
            availabilities={
                "a": [{"start": "2026-10-06T00:00:00Z", "end": "2026-10-06T23:00:00Z"}]
            },
            employee_roles={"a": "employee"},
            timezone_offset_hours=0,
            max_daily_hours=8,
        )
        response = asyncio.run(explain_unfilled_shifts(request))
        [entry] = response["data"]["unassigned_shifts"]
        daily = reasons_of(entry, "a")[0]
        self.assertEqual(daily["code"], "daily")
        self.assertEqual(daily["limit_hours"], 8.0)
        self.assertEqual(daily["source"], "existing")
        self.assertEqual(entry["start"], "2026-10-06T08:00:00")


def utc(local_dt):
    """Local November 2024 time (+11) as a UTC ISO string."""
    return (local_dt - timedelta(hours=11)).strftime("%Y-%m-%dT%H:%M:%SZ")


class TestExplainAfterSolve(unittest.TestCase):
    """Explanations attached to generate_schedule's unassigned shifts"""

    def test_unfillable_open_after_close_names_rest(self):
        """
        Only tl1 can do team leader shifts. A 13:00-21:00 close and a 06:00
        open the next morning leave 9 hours' rest, so one of them stays
        empty and its blockers say why.
        """
        shifts = [
            {
                "id": "close_15th",
                "start": utc(datetime(2024, 11, 15, 13)),
                "end": utc(datetime(2024, 11, 15, 21)),
                "role_tag": "team_leader",
            },
            {
                "id": "open_16th",
                "start": utc(datetime(2024, 11, 16, 6)),
                "end": utc(datetime(2024, 11, 16, 14)),
                "role_tag": "team_leader",
            },
        ]
        window = [
            (
                datetime(2024, 11, 14, 13, tzinfo=timezone.utc),
                datetime(2024, 11, 17, 12, tzinfo=timezone.utc),
            )
        ]
        scheduler = ShiftAutoScheduler(
            company_id="c", month=11, year=2024, timezone_offset_hours=11
        )
        result = scheduler.generate_schedule(
            shifts=shifts,
            availabilities={"tl1": window, "emp1": window, "boss": window},
            employee_roles={
                "tl1": "team_leader",
                "emp1": "employee",
                "boss": "admin",
                "no_windows": "employee",
            },
        )

        self.assertEqual(result["statistics"]["total_shifts_scheduled"], 1)
        [entry] = result["unassigned_shifts"]
        # Existing keys are kept
        self.assertTrue({"shift_id", "start", "end", "role_tag"} <= set(entry))

        rest = reasons_of(entry, "tl1")
        self.assertEqual([r["code"] for r in rest], ["rest"])
        self.assertEqual(rest[0]["source"], "roster")
        self.assertEqual(rest[0]["rest_hours"], 9.0)
        self.assertEqual(codes_of(entry, "emp1"), ["role"])
        self.assertEqual(codes_of(entry, "no_windows"), ["no_availability", "role"])
        self.assertNotIn("boss", [b["employee_id"] for b in entry["blockers"]])
        self.assertEqual(entry["unexplained"], [])

    def test_explanations_match_the_solver(self):
        """
        Random small rosters. Whenever the solve is proved optimal, nobody
        can be "unexplained": anyone free of every rule could have taken the
        shift, which would have filled one more.
        """
        rng = random.Random(20261004)
        checked = 0
        month_start = datetime(2024, 11, 1)
        # Starts bunched around the ends of the day, where rest, daily-cap
        # and overlap rules bite
        start_hours = [0, 5, 6, 7, 13, 14, 17, 20, 21, 22, 23]

        def random_block(max_hours):
            start = month_start + timedelta(
                days=rng.randint(0, 3),
                hours=rng.choice(start_hours),
                minutes=rng.choice([0, 0, 30]),
            )
            return start, start + timedelta(
                hours=rng.randint(2, max_hours), minutes=rng.choice([0, 0, 45])
            )

        for case in range(60):
            with self.subTest(case=case):
                workers = [f"w{i}" for i in range(rng.randint(1, 3))]
                roles = {
                    w: rng.choices(
                        ["employee", "team_leader", "manager", "admin"],
                        weights=[40, 25, 25, 10],
                    )[0]
                    for w in workers
                }
                roles["roles_only"] = "employee"

                shifts = []
                for i in range(rng.randint(3, 10)):
                    start, end = random_block(10)
                    shifts.append(
                        {
                            "id": f"s{i}",
                            "start": start.isoformat() + "Z",
                            "end": end.isoformat() + "Z",
                            "role_tag": rng.choices(
                                ["employee", "team_leader", "manager"],
                                weights=[70, 20, 10],
                            )[0],
                        }
                    )

                # Mostly wide-open availability so the other rules decide
                availabilities = {}
                for w in workers:
                    if rng.random() < 0.7:
                        availabilities[w] = [
                            (datetime(2024, 10, 31), datetime(2024, 11, 6))
                        ]
                    else:
                        availabilities[w] = [
                            random_block(30) for _ in range(rng.randint(0, 2))
                        ]

                existing = []
                for i in range(rng.randint(0, 3)):
                    start, end = random_block(9)
                    if rng.random() < 0.3:
                        start -= timedelta(days=1)  # 31 Oct, previous month
                        end -= timedelta(days=1)
                    existing.append(
                        {
                            "id": f"e{i}",
                            "employee_id": rng.choice(workers),
                            "start": start.isoformat() + "Z",
                            "end": end.isoformat() + "Z",
                        }
                    )

                scheduler = ShiftAutoScheduler(
                    company_id="c",
                    month=11,
                    year=2024,
                    existing_shifts=existing,
                    timezone_offset_hours=0,
                    max_daily_hours=rng.choice([6, 8, 10, 12]),
                    max_monthly_hours=rng.choice([10, 16, 24, 40]),
                    min_rest_hours=rng.choice([8, 10, 12]),
                )
                result = scheduler.generate_schedule(
                    shifts=shifts,
                    availabilities=availabilities,
                    employee_roles=roles,
                    max_solve_time_seconds=5,
                )
                if result["status"] != "optimal":
                    continue
                checked += 1
                for entry in result["unassigned_shifts"]:
                    self.assertEqual(entry["unexplained"], [], entry)
                    self.assertIn("no_availability", codes_of(entry, "roles_only"))

        self.assertGreater(checked, 45)

    def test_every_blocker_is_real(self):
        """
        Exact check against the solver's own model: with the rest of the
        final roster fixed, putting a person on a shift is infeasible if and
        only if explain gave them a reason. Catches invented reasons as well
        as missed ones, whatever the solve status.
        """
        rng = random.Random(4102026)
        month_start = datetime(2024, 11, 1)
        start_hours = [0, 5, 6, 7, 13, 14, 17, 20, 21, 22, 23]
        pairs_checked = 0

        def block(max_hours):
            start = month_start + timedelta(
                days=rng.randint(0, 3),
                hours=rng.choice(start_hours),
                minutes=rng.choice([0, 30]),
            )
            end = start + timedelta(hours=rng.randint(2, max_hours))
            return start.isoformat() + "Z", end.isoformat() + "Z"

        for case in range(80):
            with self.subTest(case=case):
                workers = [f"w{i}" for i in range(rng.randint(1, 3))]
                roles = {
                    w: rng.choice(["employee", "team_leader", "manager", "admin"])
                    for w in workers
                }
                roles["roles_only"] = "employee"
                shifts = []
                for i in range(rng.randint(3, 9)):
                    start, end = block(10)
                    shifts.append(
                        {
                            "id": f"s{i}",
                            "start": start,
                            "end": end,
                            "role_tag": rng.choice(["employee", "employee", "manager"]),
                        }
                    )
                availabilities = {
                    w: (
                        [(datetime(2024, 10, 31), datetime(2024, 11, 6))]
                        if rng.random() < 0.7
                        else [tuple(datetime.fromisoformat(t[:-1]) for t in block(30))]
                    )
                    for w in workers
                }
                existing = [
                    dict(
                        zip(("start", "end"), block(9)),
                        employee_id=rng.choice(workers),
                    )
                    for _ in range(rng.randint(0, 3))
                ]
                limits = {
                    "max_daily_hours": rng.choice([6, 8, 12]),
                    "max_monthly_hours": rng.choice([12, 20, 40]),
                    "min_rest_hours": rng.choice([8, 10, 12]),
                }

                def make():
                    return ShiftAutoScheduler(
                        company_id="c",
                        month=11,
                        year=2024,
                        existing_shifts=[dict(e) for e in existing],
                        timezone_offset_hours=0,
                        **limits,
                    )

                result = make().generate_schedule(
                    shifts=[dict(s) for s in shifts],
                    availabilities=availabilities,
                    employee_roles=roles,
                    max_solve_time_seconds=5,
                )

                # Rebuild the same model and probe it with assumptions
                probe = make()
                processed = probe._preprocess_shifts([dict(s) for s in shifts])
                employee_ids = list(availabilities.keys())
                model, assign = probe._create_model(
                    processed, availabilities, employee_ids, roles
                )
                model.ClearObjective()
                candidates = set(probe._candidates)
                index = {s["id"]: i for i, s in enumerate(processed)}
                roster = {
                    (employee_ids.index(a["employee_id"]), index[a["shift_id"]])
                    for a in result["scheduled_shifts"]
                }

                unassigned = {u["shift_id"]: u for u in result["unassigned_shifts"]}
                existing_local = probe._localise_existing_shifts()
                windows_local = probe._localise_availabilities(availabilities)
                probe_limits = {
                    "max_daily_mins": probe.MAX_DAILY_MINS,
                    "max_monthly_mins": probe.MAX_MONTHLY_MINS,
                    "min_rest_mins": probe.MIN_REST_MINS,
                }

                # Every shift, filled or not: take whoever holds it off, then
                # ask who could take it. Filled shifts give plenty of people
                # who could, which is where an invented reason would show.
                for s, target in enumerate(processed):
                    others = {key for key in roster if key[1] != s}
                    [entry] = explain_unfilled(
                        unfilled_shifts=[target],
                        assigned_shifts=existing_local
                        + [
                            {
                                "shift_id": processed[s2]["id"],
                                "employee_id": employee_ids[w2],
                                "start": processed[s2]["start"],
                                "end": processed[s2]["end"],
                                "source": "roster",
                            }
                            for w2, s2 in others
                        ],
                        availabilities=windows_local,
                        employee_roles=roles,
                        limits=probe_limits,
                    )
                    if target["id"] in unassigned:
                        # The scheduler attached the same explanation
                        attached = unassigned[target["id"]]
                        self.assertEqual(attached["blockers"], entry["blockers"])
                        self.assertEqual(attached["unexplained"], entry["unexplained"])
                    blocked = {
                        b["employee_id"]: b["reasons"] for b in entry["blockers"]
                    }
                    for person, role in roles.items():
                        if role == "admin":
                            continue
                        codes = {r["code"] for r in blocked.get(person, [])}
                        if person not in employee_ids:
                            self.assertIn("no_availability", codes)
                            continue
                        w = employee_ids.index(person)
                        if (w, s) not in candidates:
                            self.assertTrue(
                                codes & {"no_availability", "unavailable", "role"},
                                (person, entry),
                            )
                            continue
                        model.ClearAssumptions()
                        model.AddAssumptions(
                            [
                                (
                                    assign[key]
                                    if key in others or key == (w, s)
                                    else assign[key].Not()
                                )
                                for key in candidates
                            ]
                        )
                        solver = cp_model.CpSolver()
                        status = solver.Solve(model)
                        feasible = status in (cp_model.OPTIMAL, cp_model.FEASIBLE)
                        self.assertEqual(
                            bool(codes), not feasible, (person, codes, entry)
                        )
                        pairs_checked += 1

        self.assertGreater(pairs_checked, 50)


if __name__ == "__main__":
    unittest.main(verbosity=2)
