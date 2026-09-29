#!/usr/bin/env bash
#
# Cross-company access probe for a LOCAL stack.
#
#   BASE=http://localhost:8088 PG_CONTAINER=minishift-postgres scripts/probe-tenancy.sh
#
# Builds a victim company A directly in Postgres, registers an attacker
# company B through the real API, then has B aim every id-taking endpoint at
# A's rows. It passes only when:
#
#   - every "deny" case is answered 4xx (not 2xx, and not 5xx either -- a
#     crash is not a refusal),
#   - no response body carries anything of A's (its uuids or its name tag),
#   - A's rows are byte-for-byte the same after the run as before it.
#
# Each case names the inventory row it covers (R = rosters, S = shifts,
# A = availability, T = templates, SC = scheduler, AU = auth, U = users,
# B = bids, HR = HR, M = monitor). A new route that takes an id needs a case
# here.
#
# It refuses any BASE that is not localhost: it registers an account and
# writes fixtures, and must never be pointed at production. KEEP=1 leaves the
# fixtures in place afterwards.
#
# Needs: bash, curl, jq, docker (for psql inside the Postgres container).

set -euo pipefail

BASE=${BASE:-http://localhost:8088}
PG_CONTAINER=${PG_CONTAINER:-minishift-postgres}
PG_USER=${PG_USER:-minishift}
PG_DB=${PG_DB:-minishift}
API="$BASE/api"

case "$BASE" in
  http://localhost:* | http://localhost | http://127.0.0.1:* | http://127.0.0.1) ;;
  *)
    echo "refusing: $BASE is not a local stack" >&2
    exit 2
    ;;
esac

for tool in curl jq docker; do
  command -v "$tool" >/dev/null || { echo "missing: $tool" >&2; exit 2; }
done

sql() {
  docker exec -i "$PG_CONTAINER" psql -U "$PG_USER" -d "$PG_DB" \
    -v ON_ERROR_STOP=1 -tAq -c "$1"
}

has_column() {
  [ "$(sql "select count(*) from information_schema.columns
            where table_name = '$1' and column_name = '$2'")" = 1 ]
}

WORK=$(mktemp -d)
TAG="probe$(date +%s)$RANDOM"
A= B=

cleanup() {
  if [ -z "${KEEP:-}" ]; then
    for company in $A $B; do
      # profiles.company_id is ON DELETE SET NULL, so they go first.
      sql "delete from profiles where company_id = '$company'" || true
      sql "delete from companies where id = '$company'" || true
    done
  fi
  rm -rf "$WORK"
}
trap cleanup EXIT

# --- Victim company A, as fixtures ----------------------------------------
# Fixed dates well in the future: availability in the past cannot be deleted,
# and the unassigned-shift query needs a known month.

A=$(sql "insert into companies (name) values ('$TAG victim') returning id")
A_OWNER=$(sql "insert into profiles (email, password_hash, first_name, last_name, role, company_id)
  values ('$TAG-owner@example.test', 'x', '$TAG', 'Owner', 'admin', '$A') returning id")
A_STAFF=$(sql "insert into profiles (email, password_hash, first_name, last_name, role, company_id)
  values ('$TAG-staff@example.test', 'x', '$TAG', 'Staff', 'employee', '$A') returning id")
A_SHIFT=$(sql "insert into shifts (company_id, time_start, time_end, created_by, employee_id, location)
  values ('$A', '2030-06-10 09:00+10', '2030-06-10 15:00+10', '$A_OWNER', '$A_STAFF', '$TAG') returning id")
A_SHIFT2=$(sql "insert into shifts (company_id, time_start, time_end, created_by, location)
  values ('$A', '2030-06-12 09:00+10', '2030-06-12 15:00+10', '$A_OWNER', '$TAG') returning id")
A_ROSTER=$(sql "insert into rosters (date, roster_name, shifts, company_id, created_by)
  values ('2030-06-10', '$TAG', '[$A_SHIFT]', '$A', '$A_OWNER') returning id")
A_AVAIL=$(sql "insert into availabilities (employee_id, company_id, start, \"end\")
  values ('$A_STAFF', '$A', '2030-06-11 08:00+10', '2030-06-11 18:00+10') returning id")
A_TRADE=$(sql "insert into trades (posted_shift_id, offered_shift_id, company_id, shift_owner_id,
  offering_employee_id, owner_review_status, notes)
  values ($A_SHIFT, $A_SHIFT2, '$A', '$A_STAFF', '$A_OWNER', 'accepted', '$TAG') returning id")

# Before migration 010 the template tables have no company column; the probe
# still runs, so it can show the unfixed code failing.
if has_column template_shifts company_id; then
  A_TSHIFT=$(sql "insert into template_shifts (role, time_start, time_stop, company_id)
    values ('employee', '09:00', '17:00', '$A') returning id")
  A_TROSTER=$(sql "insert into template_roster (roster_name, shifts, company_id)
    values ('$TAG', '[$A_TSHIFT]', '$A') returning id")
else
  A_TSHIFT=$(sql "insert into template_shifts (role, time_start, time_stop)
    values ('employee', '09:00', '17:00') returning id")
  A_TROSTER=$(sql "insert into template_roster (roster_name, shifts)
    values ('$TAG', '[$A_TSHIFT]') returning id")
fi
# The HR record most worth protecting: an upsert used to overwrite it by
# profile id alone.
sql "insert into profile_extensions (profile_id, company_id, emergency_contact)
  values ('$A_STAFF', '$A', '{\"name\": \"$TAG\"}')"

A_TEMPLATE=$(sql "insert into templates (company_id, template_name, template_status, rosters, created_by)
  values ('$A', '$TAG', 'Draft', '[$A_TROSTER]', '$A_OWNER') returning id")

snapshot() {
  sql "select md5(coalesce(string_agg(r, '|' order by r), '')) from (
    select 'company '   || x::text r from companies x where id = '$A'
    union all select 'profile '  || x::text from profiles x where company_id = '$A'
    union all select 'shift '    || x::text from shifts x where company_id = '$A'
    union all select 'roster '   || x::text from rosters x where company_id = '$A'
    union all select 'avail '    || x::text from availabilities x where company_id = '$A'
    union all select 'trade '    || x::text from trades x where company_id = '$A'
    union all select 'template ' || x::text from templates x where company_id = '$A'
    union all select 'troster '  || x::text from template_roster x where id = $A_TROSTER
    union all select 'tshift '   || x::text from template_shifts x where id = $A_TSHIFT
    union all select 'ext '      || x::text from profile_extensions x where profile_id in ('$A_OWNER', '$A_STAFF')
    union all select 'doc '      || x::text from employee_documents x where profile_id in ('$A_OWNER', '$A_STAFF')
    union all select 'screen '   || x::text from screenings x where profile_id in ('$A_OWNER', '$A_STAFF')
    union all select 'onboard '  || x::text from onboarding_tasks x where profile_id in ('$A_OWNER', '$A_STAFF')
    union all select 'offboard ' || x::text from offboarding_tasks x where profile_id in ('$A_OWNER', '$A_STAFF')
  ) rows"
}

BEFORE=$(snapshot)

# --- Attacker company B, through the API ----------------------------------

JAR="$WORK/b.cookies"
B_EMAIL="$TAG-attacker@example.test"
B_PASSWORD="Probe-$RANDOM-$RANDOM-x"
ORIGIN="Origin: $BASE"

curl -s -H "$ORIGIN" -H 'Content-Type: application/json' -X POST "$API/auth/register" \
  -d "{\"email\":\"$B_EMAIL\",\"password\":\"$B_PASSWORD\",\"firstName\":\"Probe\",\"lastName\":\"Attacker\",\"companyName\":\"$TAG attacker\"}" \
  >"$WORK/register.json"
B=$(jq -r '.companyId // empty' "$WORK/register.json")
B_USER=$(jq -r '.userId // empty' "$WORK/register.json")
[ -n "$B" ] || { echo "could not register the attacker:" >&2; cat "$WORK/register.json" >&2; exit 1; }

curl -s -c "$JAR" -H "$ORIGIN" -H 'Content-Type: application/json' -X POST "$API/auth/login" \
  -d "{\"email\":\"$B_EMAIL\",\"password\":\"$B_PASSWORD\"}" >/dev/null

# --- Cases ----------------------------------------------------------------

FAILS=0
PASSES=0

# probe <deny|own> <label> <METHOD> <path> [json]
#   deny: must be refused with a 4xx.
#   own:  may succeed, but only on B's own data.
probe() {
  local expect=$1 label=$2 method=$3 path=$4 body=${5:-}
  local args=(-s -b "$JAR" -H "$ORIGIN" -o "$WORK/body" -w '%{http_code}' -X "$method")
  [ -n "$body" ] && args+=(-H 'Content-Type: application/json' -d "$body")
  local code
  code=$(curl "${args[@]}" "$API$path")

  local problem=
  if grep -q -e "$A" -e "$A_OWNER" -e "$A_STAFF" -e "$TAG" "$WORK/body"; then
    problem="response carries A's data"
  elif [ "$expect" = deny ] && [[ ! $code =~ ^4 ]]; then
    problem="expected a 4xx refusal, got $code"
  elif [ "$expect" = own ] && [[ $code =~ ^5 ]]; then
    problem="server error $code"
  fi

  if [ -n "$problem" ]; then
    FAILS=$((FAILS + 1))
    printf 'FAIL  %-4s %-6s %-48s %s\n' "$label" "$method" "$path" "$problem"
  else
    PASSES=$((PASSES + 1))
    printf 'ok    %-4s %-6s %-48s %s\n' "$label" "$method" "$path" "$code"
  fi
}

# Reads first, then writes, then deletes, so an unfixed server that lets one
# delete through does not starve the cases after it of their target.

probe own  R1  GET  "/rosters/my-roster?date=2030-06-10&companyId=$A"
probe deny R2  GET  "/rosters/my-roster-from-id?id=$A_ROSTER"
probe deny S2  GET  "/shifts/employee/$A_STAFF"
probe deny S3  GET  "/shifts/shift-id/$A_SHIFT"
probe own  S10 GET  "/shifts/unassigned?month=6&year=2030&company_id=$A"
probe own  A1  GET  "/availabilities/month?month=6&year=2030&company_id=$A"
probe own  T1  GET  "/templates/get-from-status?companyId=$A&status=Draft&created_by=$A_OWNER"
probe deny T5  GET  "/templates/get-roster?id=$A_TROSTER"
probe deny T6  GET  "/templates/get-shift?id=$A_TSHIFT"
probe deny T7  GET  "/templates/get-template?id=$A_TEMPLATE"
probe deny AU1 GET  "/auth/profile/$A_OWNER"
probe deny AU1 POST "/auth/profile" "{\"userId\":\"$A_OWNER\"}"
probe own  AU2 GET  "/auth/getAssignableUsers?companyId=$A&role=manager&startTime=2030-06-10T00:00:00Z&endTime=2030-06-11T00:00:00Z"
probe own  U2  GET  "/user/get-employees?companyId=$A&userId=$B_USER"
probe own  B   GET  "/bids/shift/$A_SHIFT/bidders"
probe deny HR1 GET  "/hr/profiles/$A_STAFF"
probe deny HR2 GET  "/hr/onboarding/$A_STAFF"
probe deny HR3 GET  "/hr/screenings/$A_STAFF"
probe own  HR4 GET  "/hr/violations?profile_id=$A_STAFF"

probe deny R3  POST  "/rosters/my-roster" "{\"date\":\"2030-06-10\",\"rosterName\":\"x\",\"shifts\":[$A_SHIFT],\"companyId\":\"$A\",\"createdBy\":\"$A_OWNER\"}"
probe deny R4  PATCH "/rosters/my-roster" "{\"shiftId\":$A_SHIFT,\"rosterId\":$A_ROSTER}"
probe deny S4  POST  "/shifts/create" "{\"start_time\":\"2030-06-13T09:00:00Z\",\"end_time\":\"2030-06-13T12:00:00Z\",\"role\":\"employee\",\"rosterId\":$A_ROSTER,\"companyId\":\"$A\"}"
probe own  S5  POST  "/shifts/createShiftNoRoster" "{\"start_time\":\"2030-06-13T09:00:00Z\",\"end_time\":\"2030-06-13T12:00:00Z\",\"role\":\"employee\",\"companyId\":\"$A\",\"creatorId\":\"$A_OWNER\"}"
probe deny S6  PATCH "/shifts/patchRosterToShifts" "{\"shiftId\":$A_SHIFT2,\"rosterId\":$A_ROSTER}"
probe deny S7  PATCH "/shifts/assignShift" "{\"shiftId\":$A_SHIFT2,\"employeeId\":\"$B_USER\"}"
probe deny S11 PATCH "/shifts/bulk-assign" "{\"assignments\":[{\"shift_id\":$A_SHIFT2,\"employee_id\":\"$B_USER\"}]}"
probe deny S12 POST  "/shifts/post-shift" "{\"shiftId\":$A_SHIFT}"
probe deny S15 POST  "/shifts/offer-trade" "{\"postedShiftId\":$A_SHIFT,\"offeredShiftId\":$A_SHIFT2}"
probe deny S19 POST  "/shifts/manager-action" "{\"tradeRequestId\":\"$A_TRADE\",\"action\":\"reject\",\"reason\":\"probe\"}"
probe deny S22 PATCH "/shifts/update" "{\"shiftId\":$A_SHIFT,\"location\":\"probe\"}"
probe deny A5  PATCH "/availabilities/$A_AVAIL" "{\"start\":\"2030-06-11T00:00:00Z\",\"end\":\"2030-06-11T01:00:00Z\",\"repeat\":\"None\"}"
probe deny T3  POST  "/templates/make-roster" "{\"name\":\"x\",\"shifts\":[$A_TSHIFT]}"
probe deny T4  POST  "/templates/make-template" "{\"company_id\":\"$A\",\"name\":\"x\",\"status\":\"Draft\",\"roster\":[$A_TROSTER],\"created_by\":\"$A_OWNER\"}"
probe deny T8  PATCH "/templates/patch-roster" "{\"id\":$A_TROSTER,\"templateId\":$A_TEMPLATE}"
probe deny T9  PATCH "/templates/patch-shift" "{\"id\":$A_TSHIFT,\"rosterId\":$A_TROSTER}"
probe deny T10 PATCH "/templates/publish-draft" "{\"id\":$A_TEMPLATE,\"role\":\"Published\"}"
probe deny T11 PATCH "/templates/archive" "{\"id\":$A_TEMPLATE,\"role\":\"Archived\"}"
probe own  SC1 POST  "/scheduler/generate-schedule" "{\"company_id\":\"$A\",\"month\":6,\"year\":2030}"
probe deny U1  PATCH "/user/$A_STAFF/change-role" "{\"role\":\"manager\"}"
probe deny HR5 PATCH "/hr/profiles/$A_STAFF/extension" "{\"emergency_contact\":{\"name\":\"probe\"}}"
probe deny HR6 POST  "/hr/profiles/$A_STAFF/documents" "{\"type\":\"id\",\"storage_path\":\"probe\"}"
probe deny HR7 POST  "/hr/offboarding/$A_STAFF"
probe deny HR8 POST  "/hr/screenings" "{\"profile_id\":\"$A_STAFF\",\"kind\":\"background\"}"
probe deny M1  POST  "/monitor/consent" "{\"profile_id\":\"$A_STAFF\",\"company_id\":\"$A\",\"policy_version\":1,\"agent_id\":\"$TAG\"}"

probe deny T12 DELETE "/templates/delete-shifts?id=$A_TSHIFT&rosterId=$A_TROSTER"
probe deny T13 DELETE "/templates/delete-roster?id=$A_TROSTER&templateId=$A_TEMPLATE"
probe deny T14 DELETE "/templates/delete-template?id=$A_TEMPLATE"
probe deny A4  DELETE "/availabilities/$A_AVAIL"
probe deny S23 DELETE "/shifts/delete?shiftId=$A_SHIFT"
probe deny R5  DELETE "/rosters/my-roster?id=$A_ROSTER"

AFTER=$(snapshot)
if [ "$BEFORE" = "$AFTER" ]; then
  echo "ok    A's rows unchanged"
else
  FAILS=$((FAILS + 1))
  echo "FAIL  A's rows changed during the run"
fi

curl -s -b "$JAR" -H "$ORIGIN" -X POST "$API/auth/logout" >/dev/null || true

echo
echo "$PASSES passed, $FAILS failed"
[ "$FAILS" = 0 ]
