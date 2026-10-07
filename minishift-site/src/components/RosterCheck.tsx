import { useId, useState, type CSSProperties } from 'react';
import {
  DAILY_CAP_HOURS,
  MONTHLY_CAP_HOURS,
  REST_REQUIRED_HOURS,
  TUESDAY_END,
  TUESDAY_START,
  WEDNESDAY_START_DEFAULT,
  WEDNESDAY_START_MAX,
  WEDNESDAY_START_MIN,
  WEDNESDAY_START_STEP,
  WEDNESDAY_LENGTH,
  checkRoster,
  formatClock,
  formatHours,
} from '../rosterCheck';

/** CSS custom properties alongside the ordinary style properties. */
interface VarStyle extends CSSProperties {
  [custom: `--${string}`]: string | number | undefined;
}

/** The plot runs from Tuesday noon for 32 hours; the CSS reads the same scale. */
const SCALE_ORIGIN = 12;
const SCALE_HOURS = 32;
const LABEL_STEP = 4;

const GRID_HOURS = Array.from(
  { length: SCALE_HOURS / LABEL_STEP - 1 },
  (_, index) => (index + 1) * LABEL_STEP,
);
const LABEL_HOURS = Array.from(
  { length: SCALE_HOURS / LABEL_STEP + 1 },
  (_, index) => index * LABEL_STEP,
);

/** Hours from the plot origin for an hour counted from Tuesday midnight. */
function at(hoursSinceTuesdayMidnight: number): number {
  return hoursSinceTuesdayMidnight - SCALE_ORIGIN;
}

function axisLabel(hoursFromOrigin: number): string {
  return formatClock(SCALE_ORIGIN + hoursFromOrigin).replace(':00', '');
}

function position(from: number, length?: number): VarStyle {
  return length === undefined ? { '--a': from } : { '--a': from, '--d': length };
}

function Mark({ ok, size = 18 }: { ok: boolean; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      className="flex-none"
    >
      <circle
        cx="10"
        cy="10"
        r="9"
        fill={ok ? 'var(--color-ok)' : 'var(--color-bad)'}
      />
      {ok ? (
        <path
          d="M5.8 10.4l2.7 2.7 5.7-6"
          stroke="var(--color-panel)"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M6.9 6.9l6.2 6.2M13.1 6.9l-6.2 6.2"
          stroke="var(--color-panel)"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

/**
 * The working tool on the home page: an illustrative check of one fictional
 * person closing on Tuesday and opening on Wednesday against the documented
 * 10-hour rest rule. The visitor moves Wednesday's start; the verdict, the
 * rest bar and the result follow the same rule the solver documents.
 */
export default function RosterCheck() {
  const [wednesdayStart, setWednesdayStart] = useState(WEDNESDAY_START_DEFAULT);
  const rangeId = useId();
  const check = checkRoster(wednesdayStart);

  const tuesdayFrom = at(TUESDAY_START);
  const tuesdayLength = TUESDAY_END - TUESDAY_START;
  const wednesdayFrom = at(24 + check.wednesdayStart);
  const windowFrom = at(TUESDAY_END);
  const restDrawn = Math.min(Math.max(check.restHours, 0), REST_REQUIRED_HOURS);
  const shortfall = Math.min(check.restShortfall, REST_REQUIRED_HOURS);
  const progress =
    (wednesdayStart - WEDNESDAY_START_MIN) /
    (WEDNESDAY_START_MAX - WEDNESDAY_START_MIN);

  const tuesdayText = `${formatClock(TUESDAY_START)}–${formatClock(TUESDAY_END)}`;
  const wednesdayText = `${formatClock(check.wednesdayStart)}–${formatClock(check.wednesdayEnd)}`;
  const state = String(check.refused);

  const rangeStyle: VarStyle = { '--p': `${progress * 100}%` };

  return (
    <section
      className="rc"
      aria-label="Example of the Minishift solver checking a roster"
    >
      <div className="rc-head">
        <div>
          <p className="rc-title">Candidate roster</p>
          <p className="rc-sub">Solver check &middot; illustration</p>
        </div>
        <span className="rc-verdict" data-refused={state}>
          <Mark ok={!check.refused} />
          {check.refused ? 'Refused' : 'Proposed'}
        </span>
      </div>

      <div className="rc-figure" aria-hidden="true">
        <div className="rc-plot">
          {GRID_HOURS.map((hours) => (
            <span
              key={hours}
              className="rc-at rc-grid"
              data-midnight={hours === 24 - SCALE_ORIGIN}
              style={position(hours)}
            />
          ))}
          <span className="rc-at rc-day" style={position(0)}>
            Tue
          </span>
          <span
            className="rc-at rc-day rc-day-wed"
            style={position(at(24))}
          >
            Wed
          </span>

          <div
            className="rc-on rc-bar"
            style={position(tuesdayFrom, tuesdayLength)}
          >
            <span>{tuesdayText}</span>
          </div>
          <div
            className="rc-on rc-bar"
            style={position(wednesdayFrom, WEDNESDAY_LENGTH)}
          >
            <span>{wednesdayText}</span>
          </div>

          <span className="rc-at rc-stalk" style={position(wednesdayFrom)} />

          <div
            className="rc-on rc-window"
            style={position(windowFrom, REST_REQUIRED_HOURS)}
          />
          <div
            className="rc-on rc-rest"
            data-met={!check.refused}
            style={position(windowFrom, restDrawn)}
          >
            <span>Rest {formatHours(check.restHours)}</span>
          </div>
          {shortfall > 0 ? (
            <div
              className="rc-on rc-missing"
              style={position(windowFrom + check.restHours, shortfall)}
            />
          ) : null}

          <div
            className="rc-on rc-dim"
            style={position(windowFrom, REST_REQUIRED_HOURS)}
          >
            <span>Needs {formatHours(REST_REQUIRED_HOURS)}</span>
          </div>
        </div>

        <div className="rc-axis">
          {LABEL_HOURS.map((hours) => (
            <span
              key={hours}
              data-minor={hours % (LABEL_STEP * 2) !== 0}
              style={position(hours)}
            >
              {axisLabel(hours)}
            </span>
          ))}
        </div>
      </div>

      <div className="rc-control">
        <div className="rc-control-top">
          <label htmlFor={rangeId}>Move Wednesday&rsquo;s start</label>
          <output htmlFor={rangeId} aria-live="off">
            {formatClock(check.wednesdayStart)}
          </output>
        </div>
        <input
          id={rangeId}
          className="rc-range"
          type="range"
          min={WEDNESDAY_START_MIN}
          max={WEDNESDAY_START_MAX}
          step={WEDNESDAY_START_STEP}
          value={wednesdayStart}
          style={rangeStyle}
          aria-valuetext={`${formatClock(check.wednesdayStart)}, ${formatHours(check.restHours)} of rest after Tuesday`}
          onChange={(event) => setWednesdayStart(Number(event.target.value))}
        />
        <div className="rc-range-ends" aria-hidden="true">
          <span>{formatClock(WEDNESDAY_START_MIN)}</span>
          <span>{formatClock(WEDNESDAY_START_MAX)}</span>
        </div>
      </div>

      <p className="rc-record">
        Tue {tuesdayText}. Wed {wednesdayText}. Rest{' '}
        {formatHours(check.restHours)}, {formatHours(REST_REQUIRED_HOURS)}{' '}
        needed.
      </p>

      <dl className="rc-rows">
        <div>
          <dt>Daily hours</dt>
          <dd>
            Within {DAILY_CAP_HOURS}h
            <Mark ok={check.dailyWithinCap} />
          </dd>
        </div>
        <div>
          <dt>Monthly hours</dt>
          <dd>
            Within {MONTHLY_CAP_HOURS}h
            <Mark ok />
          </dd>
        </div>
        <div>
          <dt>Rest between days</dt>
          <dd>
            {check.restWithinRule
              ? `${REST_REQUIRED_HOURS}h or more`
              : `Under ${REST_REQUIRED_HOURS}h`}
            <Mark ok={check.restWithinRule} />
          </dd>
        </div>
      </dl>

      <div role="status" className="rc-result" data-refused={state}>
        <Mark ok={!check.refused} size={22} />
        <div>
          <p className="rc-result-label">Result</p>
          <p className="rc-result-text">
            {check.refused
              ? 'This roster is not proposed. Adjust the next shift and run it again.'
              : 'This roster can be proposed.'}
          </p>
        </div>
      </div>

      <p className="rc-note">
        Illustration of the documented solver limits, not legal or award
        interpretation.
      </p>
    </section>
  );
}
