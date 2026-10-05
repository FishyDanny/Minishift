import { useId, useState } from 'react';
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

/** The scale runs from Tuesday noon for 32 hours, in whole-hour ghost ticks. */
const SCALE_ORIGIN = 12;
const SCALE_HOURS = 32;
const TICKS = Array.from({ length: SCALE_HOURS + 1 }, (_, index) => index);

function pct(hoursSinceTuesdayMidnight: number): number {
  return ((hoursSinceTuesdayMidnight - SCALE_ORIGIN) / SCALE_HOURS) * 100;
}

function axisLabel(hoursFromOrigin: number): string {
  return formatClock(SCALE_ORIGIN + hoursFromOrigin).replace(':00', '');
}

function Mark({ ok }: { ok: boolean }) {
  return ok ? (
    <svg
      className="h-[1.125rem] w-[1.125rem] flex-none text-carbon"
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      aria-hidden="true"
    >
      <path d="M2.5 9.5l4.2 4.2L15.5 4.5" strokeLinecap="square" />
    </svg>
  ) : (
    <svg
      className="h-[1.125rem] w-[1.125rem] flex-none text-void-deep"
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      aria-hidden="true"
    >
      <path d="M3 3l12 12M15 3L3 15" strokeLinecap="square" />
    </svg>
  );
}

interface DimensionProps {
  left: number;
  width: number;
  top: number;
  label: string;
  labelBelow?: boolean;
  tone: 'ink' | 'void' | 'carbon';
}

/** A dimension line, as on a drawing: end ticks, a rule and a measured label. */
function Dimension({
  left,
  width,
  top,
  label,
  labelBelow,
  tone,
}: DimensionProps) {
  const toneClass =
    tone === 'void'
      ? 'text-void-deep'
      : tone === 'carbon'
        ? 'text-carbon'
        : 'text-ink';
  return (
    <div
      className={`absolute ${toneClass}`}
      style={{ left: `${left}%`, width: `${width}%`, top }}
    >
      <div className="relative h-px bg-current">
        <span className="absolute -top-[6px] left-0 h-3 w-px bg-current" />
        <span className="absolute -top-[6px] right-0 h-3 w-px bg-current" />
      </div>
      <span
        className={`entry absolute left-1/2 -translate-x-1/2 whitespace-nowrap text-[0.8125rem] leading-none text-current ${labelBelow ? 'top-[9px]' : '-top-[22px]'}`}
      >
        {label}
      </span>
    </div>
  );
}

/**
 * The hero docket body: a worked, illustrative check of one fictional person
 * closing on Tuesday and opening on Wednesday. The visitor moves Wednesday's
 * start; the refusal and its red stroke lift once the rest reaches 10 hours.
 */
export default function RosterCheck() {
  const [wednesdayStart, setWednesdayStart] = useState(WEDNESDAY_START_DEFAULT);
  const rangeId = useId();
  const check = checkRoster(wednesdayStart);

  const tuesdayLeft = pct(TUESDAY_START);
  const tuesdayWidth = pct(TUESDAY_END) - tuesdayLeft;
  const wednesdayLeft = pct(24 + check.wednesdayStart);
  const wednesdayWidth = pct(24 + check.wednesdayEnd) - wednesdayLeft;
  const windowLeft = pct(TUESDAY_END);
  const windowWidth = (REST_REQUIRED_HOURS / SCALE_HOURS) * 100;
  const restWidth = (check.restHours / SCALE_HOURS) * 100;
  const stolenWidth =
    (Math.min(check.restShortfall, WEDNESDAY_START_MAX) / SCALE_HOURS) * 100;
  const midnight = pct(24);

  const restLabel = `Rest ${formatHours(check.restHours)}`;

  return (
    <div className="flex flex-col">
      <div className="grid grid-cols-[1fr_auto] items-stretch border-b border-ink">
        <div className="field pb-3">
          <span className="field-label">
            Solver check &middot; illustration
          </span>
          <p className="printed text-[2rem] sm:text-[2.25rem]">
            Candidate roster
          </p>
        </div>
        <div className="flex items-center border-l border-ink px-4 sm:px-6">
          <span
            className={`printed inline-block border-2 px-3 py-1.5 text-[1.5rem] ${
              check.refused
                ? 'border-void-deep text-void-deep'
                : 'border-carbon text-carbon'
            }`}
          >
            {check.refused ? 'Refused' : 'Proposed'}
          </span>
        </div>
      </div>

      <div className="relative px-4 pb-1 pt-4 sm:px-6">
        <div className="relative h-[10.5rem] select-none" aria-hidden="true">
          <span className="printed absolute left-0 top-0 text-xl">Tue</span>
          <span
            className="printed absolute top-0 pl-2 text-xl"
            style={{ left: `${midnight}%` }}
          >
            Wed
          </span>
          <span
            className="absolute top-0 h-[8.5rem] border-l border-dashed border-ink-soft"
            style={{ left: `${midnight}%` }}
          />

          <Dimension
            left={windowLeft}
            width={windowWidth}
            top={50}
            label={`Needs ${formatHours(REST_REQUIRED_HOURS)}`}
            tone="ink"
          />

          <div
            className={`absolute top-[3.6rem] h-[3.25rem] border-2 ${
              check.refused
                ? 'border-dashed border-ink'
                : 'border-solid border-carbon'
            }`}
            style={{ left: `${windowLeft}%`, width: `${windowWidth}%` }}
          />

          <div
            className="hatch-ink absolute top-[3.6rem] h-[3.25rem]"
            style={{ left: `${windowLeft}%`, width: `${restWidth}%` }}
          />

          <div
            className="absolute top-[3.95rem] flex h-[2.5rem] items-center bg-ink pl-2.5 text-sheet"
            style={{ left: `${tuesdayLeft}%`, width: `${tuesdayWidth}%` }}
          >
            <span className="entry hidden !text-sheet text-[0.8125rem] sm:inline">
              {formatClock(TUESDAY_START)}&ndash;{formatClock(TUESDAY_END)}
            </span>
          </div>

          <div
            className="absolute top-[3.95rem] h-[2.5rem] bg-ink transition-[left] duration-200 ease-out"
            style={{ left: `${wednesdayLeft}%`, width: `${wednesdayWidth}%` }}
          >
            {check.refused ? (
              <div
                className="absolute inset-y-0 left-0 bg-void"
                style={{ width: `${(stolenWidth / wednesdayWidth) * 100}%` }}
              />
            ) : null}
            <span className="entry absolute inset-y-0 right-2.5 hidden items-center !text-sheet text-[0.8125rem] sm:flex">
              {formatClock(check.wednesdayStart)}&ndash;
              {formatClock(check.wednesdayEnd)}
            </span>
          </div>

          <Dimension
            left={windowLeft}
            width={restWidth}
            top={121}
            label={restLabel}
            labelBelow
            tone={check.refused ? 'void' : 'carbon'}
          />

          <div className="absolute inset-x-0 bottom-0 h-px bg-ink" />
          {TICKS.map((tick) => {
            const major = tick % 4 === 0;
            return (
              <span
                key={tick}
                className={`absolute bottom-0 w-px bg-ink ${major ? 'h-2.5' : 'h-1 opacity-40'}`}
                style={{ left: `${(tick / SCALE_HOURS) * 100}%` }}
              />
            );
          })}
          {TICKS.filter((tick) => tick % 4 === 0).map((tick) => (
            <span
              key={`label-${tick}`}
              className={`absolute bottom-[-1.35rem] -translate-x-1/2 text-xs leading-none text-ink-soft ${
                tick % 8 === 4 ? 'hidden sm:block' : ''
              }`}
              style={{ left: `${(tick / SCALE_HOURS) * 100}%` }}
            >
              {axisLabel(tick)}
            </span>
          ))}
        </div>

        <svg
          className="void-stroke-draw pointer-events-none absolute inset-x-4 top-4 h-[10.5rem] w-[calc(100%-2rem)] sm:inset-x-6 sm:w-[calc(100%-3rem)]"
          data-lifted={!check.refused}
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <line
            className={`void-stroke ${check.refused ? 'void-stroke-intro' : ''}`}
            x1="1"
            y1="96"
            x2="99"
            y2="2"
          />
        </svg>

        <p className="mt-8 text-sm text-ink-soft sm:hidden">
          Tue {formatClock(TUESDAY_START)}&ndash;{formatClock(TUESDAY_END)}. Wed{' '}
          {formatClock(check.wednesdayStart)}&ndash;
          {formatClock(check.wednesdayEnd)}.
        </p>
        <div className="mt-6 sm:mt-8" />
      </div>

      <div className="field mx-4 border border-ink sm:mx-6">
        <label className="field-label" htmlFor={rangeId}>
          Move Wednesday&rsquo;s start
        </label>
        <output
          htmlFor={rangeId}
          aria-live="off"
          className="entry absolute right-3 top-2.5 text-lg leading-none"
        >
          {formatClock(check.wednesdayStart)}
        </output>
        <input
          id={rangeId}
          className="shift-range"
          type="range"
          min={WEDNESDAY_START_MIN}
          max={WEDNESDAY_START_MAX}
          step={WEDNESDAY_START_STEP}
          value={wednesdayStart}
          aria-valuetext={`${formatClock(check.wednesdayStart)}, ${formatHours(check.restHours)} of rest after Tuesday`}
          onChange={(event) => setWednesdayStart(Number(event.target.value))}
        />
      </div>

      <dl className="mx-4 mt-4 grid grid-cols-1 border border-ink sm:mx-6 sm:grid-cols-3">
        <div className="field">
          <dt className="field-label">Daily hours</dt>
          <dd className="flex items-center justify-between gap-3 text-base font-bold">
            Within {DAILY_CAP_HOURS}h
            <Mark ok={check.dailyWithinCap} />
          </dd>
        </div>
        <div className="field border-t border-ink sm:border-l sm:border-t-0">
          <dt className="field-label">Monthly hours</dt>
          <dd className="flex items-center justify-between gap-3 text-base font-bold">
            Within {MONTHLY_CAP_HOURS}h
            <Mark ok />
          </dd>
        </div>
        <div className="field border-t border-ink sm:border-l sm:border-t-0">
          <dt className="field-label">Rest between days</dt>
          <dd
            className={`flex items-center justify-between gap-3 text-base font-bold ${check.restWithinRule ? '' : 'text-void-deep'}`}
          >
            {check.restWithinRule
              ? `${REST_REQUIRED_HOURS}h or more`
              : `Under ${REST_REQUIRED_HOURS}h`}
            <Mark ok={check.restWithinRule} />
          </dd>
        </div>
      </dl>

      <div
        role="status"
        className="mx-4 mt-4 bg-ink px-4 py-3.5 text-sheet sm:mx-6 sm:px-5"
      >
        <p className="text-xs font-bold uppercase tracking-[0.07em] text-canary">
          Result
        </p>
        <p className="printed mt-1.5 text-[1.55rem] leading-[1.05] sm:text-[1.75rem]">
          {check.refused
            ? 'This roster is not proposed. Adjust the next shift and run it again.'
            : 'This roster can be proposed.'}
        </p>
      </div>

      <p className="px-4 pb-5 pt-3 text-[0.8125rem] leading-5 text-ink-soft sm:px-6">
        Illustration of the documented solver limits, not legal or award
        interpretation.
      </p>
    </div>
  );
}
