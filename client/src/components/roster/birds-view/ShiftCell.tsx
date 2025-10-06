// src/components/birds-view/ShiftCell.tsx
import React from 'react';
import clsx from 'clsx';
import { isToday } from 'date-fns';
import { Button } from '@/components/ui/button';
import { ShiftCard } from './ShiftCard';
import { DAY_COL_W } from './constants';

interface Props {
  day: Date;
  rowOdd: boolean;
  shifts: any[];          // same “enriched shift” object you built before
  onShowMore?: (shifts: any[]) => void;
}

export const ShiftCell: React.FC<Props> = ({ day, rowOdd, shifts, onShowMore }) => (
  <td
    style={{ width: DAY_COL_W }}
    className={clsx(
      'border-l border-neutral-700 p-1 align-top',
      isToday(day) && 'bg-purple-900/15',
      rowOdd && 'bg-gray-800'
    )}
  >
    <div className="space-y-1">
      {shifts.slice(0, 2).map((s, i) => (
        <ShiftCard 
          key={i} 
          shift={s} 
          group={s.group} 
          subGroup={s.sub}
          onClick={() => onShowMore && onShowMore(shifts)}
        />
      ))}
    </div>

    {shifts.length > 2 && (
      <Button
        variant="ghost"
        size="sm"
        className="w-full mt-1 h-6 text-[10px] bg-neutral-700/30 hover:bg-neutral-600/40 text-neutral-300"
        onClick={() => onShowMore && onShowMore(shifts)}
      >
        +{shifts.length - 2} more shifts
      </Button>
    )}
  </td>
);
