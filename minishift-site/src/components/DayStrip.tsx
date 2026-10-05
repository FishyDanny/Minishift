import type { CSSProperties } from 'react';
import { hourColourVar } from '../sky';

interface HourStyle extends CSSProperties {
  '--hr': string;
}

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);

/** The whole day in 24 flat cells, midnight to 11pm, as a thin edge. */
export default function DayStrip({ className = '' }: { className?: string }) {
  return (
    <div className={`day-strip ${className}`} aria-hidden="true">
      {HOURS.map((hour) => {
        const style: HourStyle = { '--hr': hourColourVar(hour) };
        return <span key={hour} style={style} />;
      })}
    </div>
  );
}
