export type LimitKind = 'daily' | 'monthly' | 'rest';

/**
 * Small working drawings of what each documented limit stops. They use the
 * hero's vocabulary: ink bars for hours worked, a dashed outline for the rule,
 * red hatching only for what the solver would refuse.
 */

function Hatch({ id }: { id: string }) {
  return (
    <pattern
      id={id}
      width="6"
      height="6"
      patternUnits="userSpaceOnUse"
      patternTransform="rotate(-45)"
    >
      <line
        x1="0"
        y1="0"
        x2="0"
        y2="6"
        className="stroke-void"
        strokeWidth="2"
      />
    </pattern>
  );
}

function Ticks({ count, step, y }: { count: number; step: number; y: number }) {
  return (
    <g className="stroke-ink">
      <line x1="0" y1={y} x2={count * step} y2={y} strokeWidth="1" />
      {Array.from({ length: count + 1 }, (_, index) => (
        <line
          key={index}
          x1={index * step}
          y1={y}
          x2={index * step}
          y2={y + (index % 6 === 0 ? 8 : 4)}
          strokeWidth="1"
          opacity={index % 6 === 0 ? 1 : 0.4}
        />
      ))}
    </g>
  );
}

function DailyDrawing() {
  // 20 units per hour: a 12-hour shift from 7am to 7pm, and the hour it may not take.
  return (
    <svg viewBox="0 0 480 118" className="h-auto w-full" aria-hidden="true">
      <defs>
        <Hatch id="hatch-daily" />
      </defs>
      <g transform="translate(0 0)">
        <Ticks count={24} step={20} y={96} />
        <rect x="140" y="44" width="240" height="34" className="fill-ink" />
        <rect
          x="380"
          y="44"
          width="60"
          height="34"
          fill="url(#hatch-daily)"
          className="stroke-void"
          strokeDasharray="5 4"
          strokeWidth="2"
        />
        <line
          x1="380"
          y1="30"
          x2="380"
          y2="86"
          className="stroke-void"
          strokeWidth="3"
        />
        <g className="stroke-carbon" strokeWidth="1.5">
          <line x1="140" y1="22" x2="380" y2="22" />
          <line x1="140" y1="16" x2="140" y2="28" />
          <line x1="380" y1="16" x2="380" y2="28" />
        </g>
        <text
          x="260"
          y="14"
          textAnchor="middle"
          className="entry fill-carbon"
          fontSize="17"
        >
          12h
        </text>
      </g>
    </svg>
  );
}

function MonthlyDrawing() {
  // Shifts stacked end to end until the cap, with the shift that would pass it refused.
  const segments = Array.from({ length: 19 }, (_, index) => index);
  return (
    <svg viewBox="0 0 480 118" className="h-auto w-full" aria-hidden="true">
      <defs>
        <Hatch id="hatch-monthly" />
      </defs>
      {segments.map((index) => (
        <rect
          key={index}
          x={index * 22.5}
          y="44"
          width="20.5"
          height="34"
          className="fill-ink"
        />
      ))}
      <rect
        x="427.5"
        y="44"
        width="20.5"
        height="34"
        fill="url(#hatch-monthly)"
        className="stroke-void"
        strokeDasharray="5 4"
        strokeWidth="2"
      />
      <line
        x1="427.5"
        y1="30"
        x2="427.5"
        y2="86"
        className="stroke-void"
        strokeWidth="3"
      />
      <g className="stroke-carbon" strokeWidth="1.5">
        <line x1="0" y1="22" x2="427.5" y2="22" />
        <line x1="0" y1="16" x2="0" y2="28" />
        <line x1="427.5" y1="16" x2="427.5" y2="28" />
      </g>
      <text
        x="214"
        y="14"
        textAnchor="middle"
        className="entry fill-carbon"
        fontSize="17"
      >
        152h
      </text>
      <line
        x1="0"
        y1="96"
        x2="480"
        y2="96"
        className="stroke-ink"
        strokeWidth="1"
      />
    </svg>
  );
}

function RestDrawing() {
  // 16 units per hour: a shift, the 10 hours of rest the rule asks for, then the next shift.
  return (
    <svg viewBox="0 0 480 118" className="h-auto w-full" aria-hidden="true">
      <rect x="10" y="44" width="128" height="34" className="fill-ink" />
      <rect
        x="138"
        y="40"
        width="160"
        height="42"
        fill="none"
        className="stroke-carbon"
        strokeDasharray="6 4"
        strokeWidth="2"
      />
      <rect x="298" y="44" width="128" height="34" className="fill-ink" />
      <g className="stroke-carbon" strokeWidth="1.5">
        <line x1="138" y1="22" x2="298" y2="22" />
        <line x1="138" y1="16" x2="138" y2="28" />
        <line x1="298" y1="16" x2="298" y2="28" />
      </g>
      <text
        x="218"
        y="14"
        textAnchor="middle"
        className="entry fill-carbon"
        fontSize="17"
      >
        10h
      </text>
      <line
        x1="0"
        y1="96"
        x2="480"
        y2="96"
        className="stroke-ink"
        strokeWidth="1"
      />
    </svg>
  );
}

export default function LimitDiagram({ kind }: { kind: LimitKind }) {
  if (kind === 'daily') return <DailyDrawing />;
  if (kind === 'monthly') return <MonthlyDrawing />;
  return <RestDrawing />;
}
