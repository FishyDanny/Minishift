import { hourColourVar } from '../sky';

export type LimitKind = 'daily' | 'monthly' | 'rest';

/**
 * Small working drawings of what each documented limit counts. The hour is
 * the unit: a lit bar is hours worked, dark cells are rest, and the hatched
 * cell is the hour the solver would refuse.
 */

const INK = 'var(--color-ink)';
const LIT = 'var(--color-lit)';

/** The sky for a run of hours, as a thin strip of flat cells. */
function SkyStrip({
  firstHour,
  count,
  pitch,
  y,
}: {
  firstHour: number;
  count: number;
  pitch: number;
  y: number;
}) {
  return (
    <g>
      {Array.from({ length: count }, (_, index) => (
        <rect
          key={index}
          x={index * pitch}
          y={y}
          width={pitch}
          height="9"
          style={{ fill: hourColourVar(firstHour + index) }}
        />
      ))}
      <rect
        x="1"
        y={y + 1}
        width={count * pitch - 2}
        height="8"
        fill="none"
        stroke={INK}
        strokeWidth="2"
      />
    </g>
  );
}

/** A measure: end ticks, a rule and the figure above it. */
function Measure({
  x1,
  x2,
  y,
  label,
}: {
  x1: number;
  x2: number;
  y: number;
  label: string;
}) {
  return (
    <g stroke={INK} strokeWidth="2">
      <line x1={x1} y1={y} x2={x2} y2={y} />
      <line x1={x1} y1={y - 7} x2={x1} y2={y + 7} />
      <line x1={x2} y1={y - 7} x2={x2} y2={y + 7} />
      <text
        x={(x1 + x2) / 2}
        y={y - 11}
        textAnchor="middle"
        fill={INK}
        stroke="none"
        fontSize="19"
        fontWeight="800"
      >
        {label}
      </text>
    </g>
  );
}

function Unlit({
  x,
  y,
  width,
  height,
  id,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  id: string;
}) {
  return (
    <>
      <defs>
        <pattern
          id={id}
          width="8"
          height="8"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-45)"
        >
          <rect width="8" height="8" fill={INK} />
          <rect width="2.5" height="8" fill={LIT} />
        </pattern>
      </defs>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        fill={`url(#${id})`}
        stroke={INK}
        strokeWidth="2"
      />
    </>
  );
}

function DailyDrawing() {
  // 20 units per hour from 5am: a 12-hour shift from 7am to 7pm, and the hour it may not take.
  return (
    <svg viewBox="0 0 480 130" className="h-auto w-full" aria-hidden="true">
      <Measure x1={40} x2={280} y={30} label="12h" />
      <rect
        x="41"
        y="52"
        width="238"
        height="38"
        fill={LIT}
        stroke={INK}
        strokeWidth="2"
      />
      <Unlit x={280} y={52} width={20} height={38} id="unlit-daily" />
      <SkyStrip firstHour={5} count={24} pitch={20} y={104} />
    </svg>
  );
}

function MonthlyDrawing() {
  // 19 columns of 8 hours: 152 lit cells, then the column the solver would refuse.
  const columns = Array.from({ length: 19 }, (_, index) => index);
  const rows = Array.from({ length: 8 }, (_, index) => index);
  return (
    <svg viewBox="0 0 480 132" className="h-auto w-full" aria-hidden="true">
      <Measure x1={1} x2={417} y={28} label="152h" />
      {columns.map((column) =>
        rows.map((row) => (
          <rect
            key={`${column}-${row}`}
            x={column * 22 + 1}
            y={40 + row * 11.5}
            width="20"
            height="9.5"
            fill={LIT}
            stroke={INK}
            strokeWidth="1.5"
          />
        )),
      )}
      <Unlit x={419} y={40} width={21} height={90.5} id="unlit-monthly" />
    </svg>
  );
}

function RestDrawing() {
  // 16 units per hour from 2pm: an 8-hour shift, the 10 dark hours the rule asks for, then the next shift.
  return (
    <svg viewBox="0 0 480 130" className="h-auto w-full" aria-hidden="true">
      <rect
        x="1"
        y="52"
        width="126"
        height="38"
        fill={LIT}
        stroke={INK}
        strokeWidth="2"
      />
      <rect
        x="129"
        y="52"
        width="158"
        height="38"
        fill={INK}
        stroke={LIT}
        strokeWidth="2"
      />
      {Array.from({ length: 9 }, (_, index) => (
        <line
          key={index}
          x1={145 + index * 16}
          y1="56"
          x2={145 + index * 16}
          y2="86"
          stroke={LIT}
          strokeOpacity="0.35"
        />
      ))}
      <rect
        x="289"
        y="52"
        width="126"
        height="38"
        fill={LIT}
        stroke={INK}
        strokeWidth="2"
      />
      <Measure x1={129} x2={289} y={30} label="10h" />
      <SkyStrip firstHour={14} count={26} pitch={16} y={104} />
    </svg>
  );
}

export default function LimitDiagram({ kind }: { kind: LimitKind }) {
  if (kind === 'daily') return <DailyDrawing />;
  if (kind === 'monthly') return <MonthlyDrawing />;
  return <RestDrawing />;
}
