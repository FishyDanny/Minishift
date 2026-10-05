import { useId, useState, type CSSProperties } from 'react';
import {
  MONTHLY_CAP_HOURS,
  DAILY_CAP_HOURS,
  REST_REQUIRED_HOURS,
  TUESDAY_END,
  TUESDAY_START,
  WEDNESDAY_START_DEFAULT,
  WEDNESDAY_START_MAX,
  WEDNESDAY_START_MIN,
  WEDNESDAY_START_STEP,
  checkRoster,
  formatClock,
  formatHours,
} from '../rosterCheck';
import { hourColourVar } from '../sky';

/** CSS custom properties alongside the ordinary style properties. */
interface VarStyle extends CSSProperties {
  [custom: `--${string}`]: string | number | undefined;
}

/** The axis runs from Tuesday noon for 32 hours; one hour is one cell. */
const SCALE_ORIGIN = 12;
const SCALE_HOURS = 32;

/** Sky cells run past both ends so the ribbon can bleed off the page. */
const SKY_FIRST = -24;
const SKY_LAST = SCALE_HOURS + 24;
const SKY_CELLS = Array.from(
  { length: SKY_LAST - SKY_FIRST },
  (_, index) => SKY_FIRST + index,
);

const LABEL_HOURS = Array.from({ length: 9 }, (_, index) => index * 4);

/** Hours since the axis origin for an hour counted from Tuesday midnight. */
function ax(hoursSinceTuesdayMidnight: number): number {
  return hoursSinceTuesdayMidnight - SCALE_ORIGIN;
}

function axisLabel(hoursFromOrigin: number): string {
  return formatClock(SCALE_ORIGIN + hoursFromOrigin).replace(':00', '');
}

function Mark({ ok }: { ok: boolean }) {
  return ok ? (
    <svg
      className="h-6 w-6 flex-none"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="10.5"
        fill="var(--color-lit)"
        stroke="var(--color-ink)"
        strokeWidth="2"
      />
      <path
        d="M7 12.5l3.4 3.4L17 8.8"
        stroke="var(--color-ink)"
        strokeWidth="2.5"
        strokeLinecap="square"
      />
    </svg>
  ) : (
    <svg
      className="h-6 w-6 flex-none"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="10.5"
        fill="var(--color-ink)"
        stroke="var(--color-ink)"
        strokeWidth="2"
      />
      <path
        d="M8 8l8 8M16 8l-8 8"
        stroke="var(--color-lit)"
        strokeWidth="2.5"
        strokeLinecap="square"
      />
    </svg>
  );
}

interface DimProps {
  from: number;
  length: number;
  label: string;
  below?: boolean;
}

/** A measure on the axis: end ticks, a rule and the figure, in ink on the field. */
function Dim({ from, length, label, below = false }: DimProps) {
  const style: VarStyle = { '--a': from, '--d': length };
  return (
    <div
      className={`rc-dim ${below ? 'rc-dim-bottom' : 'rc-dim-top'}`}
      style={style}
    >
      <span className="rc-dim-line" />
      <span className="rc-dim-label">{label}</span>
    </div>
  );
}

/**
 * The hero object: a worked, illustrative check of one fictional person
 * closing on Tuesday and opening on Wednesday, laid on a ribbon of sky. The
 * visitor moves Wednesday's start; the hatching, where the shift would steal
 * the night, lifts once the rest reaches 10 hours.
 */
export default function RosterCheck() {
  const [wednesdayStart, setWednesdayStart] = useState(WEDNESDAY_START_DEFAULT);
  const rangeId = useId();
  const check = checkRoster(wednesdayStart);

  const tuesdayFrom = ax(TUESDAY_START);
  const tuesdayLength = TUESDAY_END - TUESDAY_START;
  const wednesdayFrom = ax(24 + check.wednesdayStart);
  const windowFrom = ax(TUESDAY_END);
  const restTaken = check.restHours;
  const restDrawn = Math.max(restTaken, 0);
  const missing = Math.min(check.restShortfall, REST_REQUIRED_HOURS);
  const midnight = ax(24);
  const pin =
    (wednesdayStart - WEDNESDAY_START_MIN) /
    (WEDNESDAY_START_MAX - WEDNESDAY_START_MIN);

  const tuesdayText = `${formatClock(TUESDAY_START)}–${formatClock(TUESDAY_END)}`;
  const wednesdayText = `${formatClock(check.wednesdayStart)}–${formatClock(check.wednesdayEnd)}`;

  return (
    <div className="bleed-grid">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 pb-3 pt-2">
        <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span className="t-row !text-[clamp(1.5rem,2.6vw,2rem)]">
            Candidate roster
          </span>
          <span className="t-label">Solver check &middot; illustration</span>
        </p>
        <span className="rc-verdict" data-refused={check.refused}>
          <span
            className={`rc-verdict-swatch ${check.refused ? 'unlit' : ''}`}
            aria-hidden="true"
          >
            {check.refused ? null : (
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
                <path
                  d="M5 12.5l4.6 4.6L19 7.6"
                  stroke="var(--color-ink)"
                  strokeWidth="3"
                  strokeLinecap="square"
                />
              </svg>
            )}
          </span>
          {check.refused ? 'Refused' : 'Proposed'}
        </span>
      </div>

      <div className="rc-top" aria-hidden="true">
        <span className="rc-day" style={{ left: 0 }}>
          Tue
        </span>
        <span
          className="rc-day"
          style={{
            left: `calc(${midnight} * 100% / ${SCALE_HOURS} + 0.55rem)`,
          }}
        >
          Wed
        </span>
        <Dim
          from={windowFrom}
          length={REST_REQUIRED_HOURS}
          label={`Needs ${formatHours(REST_REQUIRED_HOURS)}`}
        />
      </div>

      <div className="bleed-full rc-sky-clip" data-intro="true">
        <div className="rc-sky" aria-hidden="true">
          {SKY_CELLS.map((index) => {
            const style: VarStyle = {
              '--a': index,
              '--d': 1,
              '--hr': hourColourVar(SCALE_ORIGIN + index),
            };
            return <span key={index} className="ax rc-cell" style={style} />;
          })}
          <span className="rc-midnight" />

          <div
            className="ax rc-lane1 lit rc-bar"
            style={{ '--a': tuesdayFrom, '--d': tuesdayLength } as VarStyle}
          >
            <span className="rc-bar-text">{tuesdayText}</span>
          </div>

          <div
            className="ax rc-lane1 lit rc-bar rc-bar-wed"
            style={{ '--a': wednesdayFrom, '--d': 8 } as VarStyle}
          >
            {check.restShortfall > 0 ? (
              <span
                className="rc-stolen unlit"
                style={{
                  width: `calc(${Math.min(check.restShortfall, 8)} * 100% / 8)`,
                }}
              />
            ) : null}
            <span className="rc-bar-text">{wednesdayText}</span>
          </div>

          <div
            className="ax rc-lane2 rc-window"
            data-met={!check.refused}
            style={
              { '--a': windowFrom, '--d': REST_REQUIRED_HOURS } as VarStyle
            }
          />
          <div
            className="ax rc-rest"
            style={{ '--a': windowFrom, '--d': restDrawn } as VarStyle}
          />
          {missing > 0 ? (
            <div
              className="ax rc-missing unlit"
              style={
                {
                  '--a': windowFrom + restTaken,
                  '--d': missing,
                } as VarStyle
              }
            />
          ) : null}
          <span
            className="rc-stalk-sky"
            style={{ '--a': wednesdayFrom } as VarStyle}
          />
        </div>
      </div>

      <div className="rc-below">
        <div className="rc-dim-below-wrap" aria-hidden="true">
          <Dim
            from={windowFrom}
            length={restDrawn}
            label={`Rest ${formatHours(check.restHours)}`}
            below
          />
        </div>
        <div className="rc-axis" aria-hidden="true">
          {LABEL_HOURS.map((hours) => (
            <span
              key={hours}
              className="rc-axis-label"
              style={{ '--a': hours } as VarStyle}
            >
              {axisLabel(hours)}
            </span>
          ))}
        </div>
        <span
          className="rc-stalk-below"
          aria-hidden="true"
          style={{ '--a': wednesdayFrom } as VarStyle}
        />
        <div className="rc-rail-row">
          <div className="rc-rail-label">
            <label className="t-label" htmlFor={rangeId}>
              Move Wednesday&rsquo;s start
            </label>
            <output
              htmlFor={rangeId}
              aria-live="off"
              className="mt-1 block text-[2rem] font-extrabold leading-none tracking-[-0.02em]"
            >
              {formatClock(check.wednesdayStart)}
            </output>
          </div>
          <div className="rc-rail">
            <span className="rc-rail-track" aria-hidden="true" />
            <input
              id={rangeId}
              className="rc-range"
              type="range"
              min={WEDNESDAY_START_MIN}
              max={WEDNESDAY_START_MAX}
              step={WEDNESDAY_START_STEP}
              value={wednesdayStart}
              aria-valuetext={`${formatClock(check.wednesdayStart)}, ${formatHours(check.restHours)} of rest after Tuesday`}
              onChange={(event) =>
                setWednesdayStart(Number(event.target.value))
              }
            />
            <span
              className="rc-disc"
              data-met={!check.refused}
              style={{ '--p': pin } as VarStyle}
              aria-hidden="true"
            />
          </div>
        </div>
      </div>

      <p className="rc-record pb-5">
        Tue {tuesdayText}. Wed {wednesdayText}. Rest{' '}
        {formatHours(check.restHours)}, {formatHours(REST_REQUIRED_HOURS)}{' '}
        needed.
      </p>

      <dl className="grid grid-cols-1 border-y-2 border-ink sm:grid-cols-3">
        <div className="py-4 sm:pr-5">
          <dt className="t-label">Daily hours</dt>
          <dd className="mt-1.5 flex items-center justify-between gap-3 text-xl font-bold">
            Within {DAILY_CAP_HOURS}h
            <Mark ok={check.dailyWithinCap} />
          </dd>
        </div>
        <div className="border-t-2 border-ink py-4 sm:border-l-2 sm:border-t-0 sm:px-5">
          <dt className="t-label">Monthly hours</dt>
          <dd className="mt-1.5 flex items-center justify-between gap-3 text-xl font-bold">
            Within {MONTHLY_CAP_HOURS}h
            <Mark ok />
          </dd>
        </div>
        <div className="border-t-2 border-ink py-4 sm:border-l-2 sm:border-t-0 sm:pl-5">
          <dt className="t-label">Rest between days</dt>
          <dd className="mt-1.5 flex items-center justify-between gap-3 text-xl font-bold">
            {check.restWithinRule
              ? `${REST_REQUIRED_HOURS}h or more`
              : `Under ${REST_REQUIRED_HOURS}h`}
            <Mark ok={check.restWithinRule} />
          </dd>
        </div>
      </dl>

      <div
        role="status"
        className="mt-5 grid grid-cols-[auto_1fr] items-stretch border-2 border-ink bg-night text-lit"
      >
        <span
          className={`block w-12 border-r-2 border-lit sm:w-16 ${check.refused ? 'unlit' : 'bg-afternoon'}`}
          aria-hidden="true"
        />
        <div className="px-4 py-4 sm:px-6">
          <p className="t-label !text-dawn">Result</p>
          <p className="mt-1.5 text-[1.375rem] font-extrabold leading-[1.12] tracking-[-0.015em] sm:text-[1.75rem]">
            {check.refused
              ? 'This roster is not proposed. Adjust the next shift and run it again.'
              : 'This roster can be proposed.'}
          </p>
        </div>
      </div>

      <p className="pb-2 pt-3 text-sm leading-6 text-ink-soft">
        Illustration of the documented solver limits, not legal or award
        interpretation.
      </p>
    </div>
  );
}
