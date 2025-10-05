import React from 'react';
import { format } from 'date-fns';
import { Clock, User, Award, Calendar, X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Employee, Shift, Group, SubGroup } from '@/api/models/types';

interface DayShiftsModalProps {
  isOpen: boolean;
  onClose: () => void;
  employee: Employee | null;
  date: Date | null;
  shifts: Array<Shift & {
    group?: Group;
    sub?: SubGroup;
  }>;
}

export const DayShiftsModal: React.FC<DayShiftsModalProps> = ({
  isOpen,
  onClose,
  employee,
  date,
  shifts
}) => {
  if (!employee || !date) return null;

  const formatTime = (timeStr: string) => {
    try {
      const [hours, minutes] = timeStr.split(':').map(Number);
      const period = hours >= 12 ? 'PM' : 'AM';
      const displayHours = hours % 12 || 12;
      return `${displayHours}:${minutes.toString().padStart(2, '0')} ${period}`;
    } catch {
      return timeStr;
    }
  };

  const getShiftDuration = (startTime: string, endTime: string) => {
    try {
      const [startHour, startMin] = startTime.split(':').map(Number);
      const [endHour, endMin] = endTime.split(':').map(Number);
      const startMinutes = startHour * 60 + startMin;
      const endMinutes = endHour * 60 + endMin;
      const durationMinutes = endMinutes - startMinutes;
      const hours = Math.floor(durationMinutes / 60);
      const minutes = durationMinutes % 60;
      return `${hours}h ${minutes}m`;
    } catch {
      return 'Unknown';
    }
  };

  const getGroupColorClass = (color: string) => {
    switch (color?.toLowerCase()) {
      case 'blue':
        return 'bg-blue-500/20 border-blue-500/30 text-blue-300';
      case 'green':
        return 'bg-green-500/20 border-green-500/30 text-green-300';
      case 'red':
        return 'bg-red-500/20 border-red-500/30 text-red-300';
      case 'purple':
        return 'bg-purple-500/20 border-purple-500/30 text-purple-300';
      default:
        return 'bg-gray-500/20 border-gray-500/30 text-gray-300';
    }
  };

  const totalHours = shifts.reduce((total, shift) => {
    const duration = getShiftDuration(shift.startTime || '', shift.endTime || '');
    const hours = parseFloat(duration.split('h')[0]) || 0;
    return total + hours;
  }, 0);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] bg-gray-900/95 backdrop-blur-xl border-gray-800">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl font-bold text-white flex items-center gap-3">
              <Avatar className="h-10 w-10">
                <AvatarImage src={employee.avatar} />
                <AvatarFallback>{employee.name.charAt(0)}</AvatarFallback>
              </Avatar>
              <div>
                <div>{employee.name}</div>
                <div className="text-sm text-gray-400 font-normal">
                  {format(date, 'EEEE, MMMM d, yyyy')}
                </div>
              </div>
            </DialogTitle>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="text-gray-400 hover:text-white"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
        </DialogHeader>

        <div className="space-y-4">
          {/* Summary */}
          <div className="bg-black/30 rounded-lg p-4 border border-white/10">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-2xl font-bold text-white">{shifts.length}</div>
                <div className="text-xs text-gray-400">Total Shifts</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-white">{totalHours.toFixed(1)}h</div>
                <div className="text-xs text-gray-400">Total Hours</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-white">{employee.tier || 'N/A'}</div>
                <div className="text-xs text-gray-400">Employee Tier</div>
              </div>
            </div>
          </div>

          {/* Shifts List */}
          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-white flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Shifts for this Day
            </h3>
            
            {shifts.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No shifts scheduled for this day</p>
              </div>
            ) : (
              <ScrollArea className="max-h-[400px] pr-4">
                <div className="space-y-3">
                  {shifts.map((shift, index) => {
                    return (
                      <div
                        key={index}
                        className={`p-4 rounded-lg border transition-all duration-200 hover:shadow-md ${getGroupColorClass(shift.group?.color)}`}
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <h4 className="font-semibold text-lg">{shift.role}</h4>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge className="bg-black/30 text-white/90">
                                {shift.group?.name || 'Unknown Department'}
                              </Badge>
                              <Badge variant="outline" className="border-white/30 text-white/80">
                                {shift.sub?.name || 'Unknown Sub-Group'}
                              </Badge>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-sm text-white/80">
                              Duration: {getShiftDuration(shift.startTime, shift.endTime)}
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4" />
                            <span>
                              {formatTime(shift.startTime)} - {formatTime(shift.endTime)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Award className="h-4 w-4" />
                            <span>Level {shift.remunerationLevel || 'N/A'}</span>
                          </div>
                        </div>

                        {shift.breakDuration && (
                          <div className="mt-2 text-xs text-white/70">
                            Break: {shift.breakDuration}
                          </div>
                        )}

                        {shift.notes && (
                          <div className="mt-3 p-2 bg-black/20 rounded border border-white/20">
                            <div className="text-xs text-white/60 mb-1">Notes:</div>
                            <div className="text-sm text-white/80">{shift.notes}</div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};