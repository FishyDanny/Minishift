import React, { useState } from 'react';
import { Clock, Award } from 'lucide-react';
import { Group, SubGroup } from '@/api/models/types';
import { Badge } from '@/components/ui/badge';

interface ShiftCardProps {
  shift: any; // mix of types + extra fields
  group?: Group; // ✅ now optional
  subGroup: SubGroup;
  onClick?: () => void;
}

export const ShiftCard: React.FC<ShiftCardProps> = ({
  shift,
  group,
  subGroup,
  onClick
}) => {
  /* ----- helper fns -------------------------------------------------- */
  const getCardBgClass = () => {
    switch (group?.color) {
      case 'blue':
        return 'bg-blue-900/40 hover:bg-blue-900/60 border-blue-700/30';
      case 'green':
        return 'bg-green-900/40 hover:bg-green-900/60 border-green-700/30';
      case 'red':
        return 'bg-red-900/40 hover:bg-red-900/60 border-red-700/30';
      case 'purple':
        return 'bg-purple-900/40 hover:bg-purple-900/60 border-purple-700/30';
      default:
        // neutral fallback if group or color missing
        return 'bg-blue-900/40 hover:bg-blue-900/60 border-blue-700/30';
    }
  };

  const calcDuration = (start: string, end: string) => {
    const [sh, sm] = start.split(':').map(Number);
    const [eh, em] = end.split(':').map(Number);
    let h = eh - sh;
    let m = em - sm;
    if (m < 0) {
      h -= 1;
      m += 60;
    }
    return `${h}h ${m}m`;
  };

  const calcNet = (start: string, end: string, br = '00:00') => {
    const [sh, sm] = start.split(':').map(Number);
    const [eh, em] = end.split(':').map(Number);
    const [bh, bm] = br.split(':').map(Number);
    const mins = eh * 60 + em - (sh * 60 + sm) - (bh * 60 + bm);
    return `${Math.floor(mins / 60)}h ${mins % 60}m`;
  };

  const shiftDuration = calcDuration(shift.startTime, shift.endTime);
  const netDuration = calcNet(
    shift.startTime,
    shift.endTime,
    shift.breakDuration,
  );

  /* ----- render ------------------------------------------------------ */
  return (
    <div
      className={`p-1 rounded-md border ${getCardBgClass()} transition-colors text-xs cursor-pointer hover:opacity-80`}
      onClick={onClick}
    >
      <div className="flex justify-between mb-1">
        <span className="font-semibold truncate">{shift.role}</span>
        <Badge variant="outline" className="text-[10px] px-1 py-0 border-white/30 text-white/80">
          {shift.remunerationLevel}
        </Badge>
      </div>

      <div className="text-neutral-200 mb-1">
        <div className="flex items-center gap-1">
          <Clock className="h-3 w-3" />
          <span>{shift.startTime} – {shift.endTime}</span>
        </div>
      </div>

      <div className="flex justify-between items-center">
        <div className="text-neutral-400 text-[10px]">
          {shift.breakDuration && `Break: ${shift.breakDuration}`}
        </div>
        <div className="text-neutral-400 text-[10px]">
          {netDuration}
        </div>
      </div>

      {shift.employee && (
        <div className="mt-1 text-[10px] text-neutral-300 truncate">
          Assigned: {shift.employee.name}
        </div>
      )}
    </div>
  );
};