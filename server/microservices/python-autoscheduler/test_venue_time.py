"""
Tests for venue-local time conversion and daylight saving.

Sydney daylight saving starts on 4 Oct 2026: AEST (+10) before, AEDT (+11)
after. A solve for October has to use the right offset for each shift, not
one offset for the whole month.
"""

import asyncio
import unittest
from datetime import datetime, timedelta, timezone

from fastapi import HTTPException

from scheduler import ShiftAutoScheduler
from scheduler_api import (
    ExplainRequest,
    ScheduleRequest,
    explain_unfilled_shifts,
    generate_schedule,
)
from venue_time import make_local_converter, parse_instant, resolve_zone, to_venue_local

SYDNEY = "Australia/Sydney"
BAD_ZONES = ["Not/AZone", "Australia", ""]


class TestToVenueLocal(unittest.TestCase):
    """The helper on its own"""

    def test_aedt_after_daylight_saving_starts(self):
        dt = datetime(2026, 10, 5, 19, 0, tzinfo=timezone.utc)
        self.assertEqual(
            to_venue_local(dt, resolve_zone(SYDNEY)), datetime(2026, 10, 6, 6, 0)
        )

    def test_aest_before_daylight_saving_starts(self):
        dt = datetime(2026, 9, 30, 20, 0, tzinfo=timezone.utc)
        self.assertEqual(
            to_venue_local(dt, resolve_zone(SYDNEY)), datetime(2026, 10, 1, 6, 0)
        )

    def test_naive_input_is_taken_as_utc(self):
        self.assertEqual(
            to_venue_local(datetime(2026, 10, 5, 19, 0), resolve_zone(SYDNEY)),
            datetime(2026, 10, 6, 6, 0),
        )

    def test_non_utc_aware_input(self):
        dt = datetime(2026, 10, 6, 5, 0, tzinfo=timezone(timedelta(hours=10)))
        self.assertEqual(
            to_venue_local(dt, resolve_zone(SYDNEY)), datetime(2026, 10, 6, 6, 0)
        )

    def test_result_is_naive(self):
        dt = datetime(2026, 10, 5, 19, 0, tzinfo=timezone.utc)
        self.assertIsNone(to_venue_local(dt, resolve_zone(SYDNEY)).tzinfo)
        self.assertIsNone(to_venue_local(dt, None, 11).tzinfo)

    def test_fixed_offset_fallback(self):
        dt = datetime(2026, 10, 5, 19, 0, tzinfo=timezone.utc)
        self.assertEqual(to_venue_local(dt, None, 10), datetime(2026, 10, 6, 5, 0))
        self.assertEqual(to_venue_local(dt), datetime(2026, 10, 5, 19, 0))

    def test_zone_wins_over_offset(self):
        dt = datetime(2026, 10, 5, 19, 0, tzinfo=timezone.utc)
        self.assertEqual(
            to_venue_local(dt, resolve_zone(SYDNEY), 3), datetime(2026, 10, 6, 6, 0)
        )

    def test_no_zone_name_resolves_to_none(self):
        self.assertIsNone(resolve_zone(None))

    def test_unknown_zones_raise_value_error(self):
        for name in BAD_ZONES:
            with self.subTest(name=name):
                with self.assertRaises(ValueError):
                    resolve_zone(name)

    def test_parse_instant_accepts_node_iso_strings(self):
        self.assertEqual(
            parse_instant("2026-10-05T19:00:00.000Z"),
            datetime(2026, 10, 5, 19, 0, tzinfo=timezone.utc),
        )

    def test_converter(self):
        convert = make_local_converter(SYDNEY)
        self.assertEqual(convert("2026-10-05T19:00:00Z"), datetime(2026, 10, 6, 6, 0))
        self.assertEqual(convert("2026-09-30T20:00:00Z"), datetime(2026, 10, 1, 6, 0))


def _october_fixture():
    """
    Two 06:00-14:00 local shifts either side of the 4 Oct change, and an
    availability window of 06:00-21:00 local on each of those days, all as
    the UTC instants the database stores.
    """
    shifts = [
        {
            "id": "aest_shift",
            "start": "2026-09-30T20:00:00Z",  # 1 Oct 06:00 AEST
            "end": "2026-10-01T04:00:00Z",  # 1 Oct 14:00 AEST
            "role_tag": "employee",
        },
        {
            "id": "aedt_shift",
            "start": "2026-10-05T19:00:00Z",  # 6 Oct 06:00 AEDT
            "end": "2026-10-06T03:00:00Z",  # 6 Oct 14:00 AEDT
            "role_tag": "employee",
        },
    ]
    availabilities = {
        "emp1": [
            (
                datetime(2026, 9, 30, 20, 0, tzinfo=timezone.utc),  # 1 Oct 06:00
                datetime(2026, 10, 1, 11, 0, tzinfo=timezone.utc),  # 1 Oct 21:00
            ),
            (
                datetime(2026, 10, 5, 19, 0, tzinfo=timezone.utc),  # 6 Oct 06:00
                datetime(2026, 10, 6, 10, 0, tzinfo=timezone.utc),  # 6 Oct 21:00
            ),
        ]
    }
    return shifts, availabilities


class TestSchedulerDaylightSaving(unittest.TestCase):
    """One October solve that spans the daylight-saving change"""

    def test_each_shift_uses_its_own_offset(self):
        shifts, availabilities = _october_fixture()
        scheduler = ShiftAutoScheduler(
            company_id="c", month=10, year=2026, timezone_name=SYDNEY
        )
        result = scheduler.generate_schedule(
            shifts=shifts,
            availabilities=availabilities,
            employee_roles={"emp1": "employee"},
        )

        self.assertEqual(result["statistics"]["unassigned_shifts"], 0)
        by_id = {s["shift_id"]: s for s in result["scheduled_shifts"]}
        self.assertEqual(by_id["aest_shift"]["start"], "2026-10-01T06:00:00")
        self.assertEqual(by_id["aest_shift"]["end"], "2026-10-01T14:00:00")
        self.assertEqual(by_id["aedt_shift"]["start"], "2026-10-06T06:00:00")
        self.assertEqual(by_id["aedt_shift"]["end"], "2026-10-06T14:00:00")
        self.assertEqual(by_id["aedt_shift"]["employee_id"], "emp1")

    def test_zone_is_used_for_existing_shifts(self):
        """An existing AEDT shift ending 21:00 local blocks a 06:00 start next day."""
        shifts, availabilities = _october_fixture()
        existing = [
            {
                "id": "late",
                "employee_id": "emp1",
                "start": "2026-10-05T02:00:00Z",  # 5 Oct 13:00 AEDT
                "end": "2026-10-05T10:00:00Z",  # 5 Oct 21:00 AEDT
            }
        ]
        scheduler = ShiftAutoScheduler(
            company_id="c",
            month=10,
            year=2026,
            existing_shifts=existing,
            timezone_name=SYDNEY,
        )
        result = scheduler.generate_schedule(
            shifts=shifts,
            availabilities=availabilities,
            employee_roles={"emp1": "employee"},
        )
        unassigned = {s["shift_id"]: s for s in result["unassigned_shifts"]}
        self.assertEqual(list(unassigned), ["aedt_shift"])
        rest = unassigned["aedt_shift"]["blockers"][0]["reasons"][0]
        self.assertEqual(rest["code"], "rest")
        self.assertEqual(rest["other_end"], "2026-10-05T21:00:00")
        self.assertEqual(rest["rest_hours"], 9.0)

    def test_fixed_offset_still_works_without_zone(self):
        """Old callers that only send an offset keep the old behaviour."""
        shifts, availabilities = _october_fixture()
        scheduler = ShiftAutoScheduler(
            company_id="c", month=10, year=2026, timezone_offset_hours=10
        )
        result = scheduler.generate_schedule(
            shifts=shifts,
            availabilities=availabilities,
            employee_roles={"emp1": "employee"},
        )
        by_id = {s["shift_id"]: s for s in result["scheduled_shifts"]}
        self.assertEqual(by_id["aest_shift"]["start"], "2026-10-01T06:00:00")
        # One fixed offset for the month reads the AEDT shift an hour early
        self.assertEqual(by_id["aedt_shift"]["start"], "2026-10-06T05:00:00")

    def test_unknown_zone_rejected_by_scheduler(self):
        with self.assertRaises(ValueError):
            ShiftAutoScheduler(
                company_id="c", month=10, year=2026, timezone_name="Not/AZone"
            )


class TestApiTimezone(unittest.TestCase):
    """The endpoints turn a bad zone into a 400"""

    def test_generate_schedule_rejects_unknown_zone(self):
        for name in BAD_ZONES:
            with self.subTest(name=name):
                request = ScheduleRequest(
                    company_id="c",
                    month=10,
                    year=2026,
                    shifts=[],
                    availabilities={},
                    employee_roles={},
                    timezone_name=name,
                )
                with self.assertRaises(HTTPException) as ctx:
                    asyncio.run(generate_schedule(request))
                self.assertEqual(ctx.exception.status_code, 400)
                self.assertIn("Unknown timezone", ctx.exception.detail)

    def test_explain_rejects_unknown_zone(self):
        for name in BAD_ZONES:
            with self.subTest(name=name):
                request = ExplainRequest(
                    shifts=[], employee_roles={}, timezone_name=name
                )
                with self.assertRaises(HTTPException) as ctx:
                    asyncio.run(explain_unfilled_shifts(request))
                self.assertEqual(ctx.exception.status_code, 400)

    def test_generate_schedule_with_zone(self):
        request = ScheduleRequest(
            company_id="c",
            month=10,
            year=2026,
            shifts=[
                {
                    "id": "aedt_shift",
                    "start": "2026-10-05T19:00:00.000Z",
                    "end": "2026-10-06T03:00:00.000Z",
                    "role_tag": "employee",
                }
            ],
            availabilities={
                "emp1": [
                    {
                        "start": "2026-10-05T19:00:00.000Z",
                        "end": "2026-10-06T10:00:00.000Z",
                    }
                ]
            },
            employee_roles={"emp1": "employee"},
            timezone_name=SYDNEY,
        )
        response = asyncio.run(generate_schedule(request))
        scheduled = response["data"]["scheduled_shifts"]
        self.assertEqual(len(scheduled), 1)
        self.assertEqual(scheduled[0]["start"], "2026-10-06T06:00:00")
        statistics = response["data"]["statistics"]
        self.assertEqual(statistics["worker_minutes"], {"emp1": 480})


if __name__ == "__main__":
    unittest.main(verbosity=2)
