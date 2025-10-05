import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useMyRoster } from '@/hooks/useMyRoster';
import { useSwaps } from '@/api/hooks/useSwaps';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { 
  Calendar, 
  Clock, 
  User, 
  AlertTriangle, 
  CheckCircle,
  ArrowRightLeft
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format, addDays } from 'date-fns';
import { SwapRequestWithDetails } from '@/api/models/types';

interface OfferSwapModalProps {
  isOpen: boolean;
  onClose: () => void;
  swapRequest: SwapRequestWithDetails | null;
  currentEmployeeId: string;
}

const OfferSwapModal: React.FC<OfferSwapModalProps> = ({
  isOpen,
  onClose,
  swapRequest,
  currentEmployeeId
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedShiftId, setSelectedShiftId] = useState<string>('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Get user's shifts for the next 30 days
  const { getShiftsForDate } = useMyRoster('month', new Date());
  const { useOfferShiftForSwap } = useSwaps();
  const offerSwapMutation = useOfferShiftForSwap();

  // Get user's available shifts
  const userShifts = React.useMemo(() => {
    const shifts = [];
    for (let i = 0; i < 30; i++) {
      const date = addDays(new Date(), i);
      const shiftsForDate = getShiftsForDate(date);
      shifts.push(...shiftsForDate.map(s => ({ ...s, date })));
    }
    return shifts;
  }, [getShiftsForDate]);

  // Filter out shifts that conflict with the requested shift
  const eligibleShifts = userShifts.filter(shiftData => {
    // Basic compliance check - don't offer the same shift
    if (shiftData.shift.id === swapRequest?.originalShiftId) {
      return false;
    }
    
    // Don't offer shifts on the same date/time as the requested shift
    if (swapRequest?.originalShift && shiftData.shift.startTime && shiftData.shift.endTime) {
      const isSameTime = 
        shiftData.shift.startTime === swapRequest.originalShift.startTime &&
        shiftData.shift.endTime === swapRequest.originalShift.endTime;
      if (isSameTime) return false;
    }
    
    // Don't offer shifts on the same date/time (basic conflict check)
    // In a real app, this would be more sophisticated
    return true;
  });

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setSelectedShiftId('');
      setMessage('');
    }
  }, [isOpen]);

  const handleSubmit = async () => {
    if (!swapRequest || !selectedShiftId) {
      toast({
        title: 'Validation Error',
        description: 'Please select a shift to offer.',
        variant: 'destructive'
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await offerSwapMutation.mutateAsync({
        swapRequestId: swapRequest.id,
        offeringEmployeeId: currentEmployeeId,
        offeredShiftId: selectedShiftId,
        status: 'pending',
        message: message.trim() || undefined
      });

      toast({
        title: 'Offer Submitted',
        description: 'Your shift offer has been submitted successfully.'
      });

      onClose();
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to submit offer. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!swapRequest) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ArrowRightLeft className="h-5 w-5" />
            Offer Shift for Swap
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Requested Shift Details */}
          <Card className="bg-blue-500/10 border-blue-500/20">
            <CardContent className="p-4">
              <h3 className="font-medium mb-2 flex items-center gap-2">
                <User className="h-4 w-4" />
                Requested by {swapRequest.requestorEmployee?.name}
              </h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  <span>{swapRequest.requestDate ? format(new Date(swapRequest.requestDate), 'MMM d, yyyy') : 'Unknown date'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  <span>{swapRequest.originalShift?.startTime} - {swapRequest.originalShift?.endTime}</span>
                </div>
              </div>
              <div className="mt-2">
                <strong>Role:</strong> {swapRequest.originalShift?.role}
              </div>
              {swapRequest.reason && (
                <div className="mt-2">
                  <strong>Reason:</strong> {swapRequest.reason}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Select Your Shift to Offer */}
          <div className="space-y-4">
            <Label className="text-base font-medium">Select a shift to offer in exchange:</Label>
            
            {eligibleShifts.length === 0 ? (
              <Card className="bg-yellow-500/10 border-yellow-500/20">
                <CardContent className="p-4 text-center">
                  <AlertTriangle className="h-8 w-8 mx-auto mb-2 text-yellow-500" />
                  <p className="text-sm">No eligible shifts available to offer</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    You may not have any shifts that comply with swap rules.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-3 max-h-60 overflow-y-auto">
                {eligibleShifts.map((shiftData, index) => (
                  <Card
                    key={`${shiftData.shift.id}-${index}`}
                    className={`cursor-pointer transition-colors ${
                      selectedShiftId === shiftData.shift.id
                        ? 'bg-primary/20 border-primary/40'
                        : 'bg-muted/20 hover:bg-muted/30'
                    }`}
                    onClick={() => setSelectedShiftId(shiftData.shift.id)}
                  >
                    <CardContent className="p-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{shiftData.shift.role || 'Unknown Role'}</span>
                            <Badge variant="outline">{shiftData.groupName}</Badge>
                          </div>
                          <div className="text-sm text-muted-foreground mt-1">
                            {format(shiftData.date, 'MMM d, yyyy')} • {shiftData.shift.startTime} - {shiftData.shift.endTime}
                          </div>
                        </div>
                        {selectedShiftId === shiftData.shift.id && (
                          <CheckCircle className="h-5 w-5 text-primary" />
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
            
            {eligibleShifts.length > 0 && (
              <div className="text-xs text-muted-foreground bg-muted/20 p-3 rounded-lg">
                <p className="font-medium mb-1">💡 Swap Tips:</p>
                <ul className="space-y-1">
                  <li>• Choose shifts with similar hours and responsibilities</li>
                  <li>• Consider the other employee's experience level</li>
                  <li>• Ensure you can fulfill the original shift requirements</li>
                </ul>
              </div>
            )}
          </div>

          {/* Message */}
          <div className="space-y-2">
            <Label htmlFor="message">Message (Optional)</Label>
            <Textarea
              id="message"
              placeholder="Add a message to accompany your offer..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={3}
            />
          </div>

          {/* Compliance Notice */}
          <Card className="bg-amber-500/10 border-amber-500/20">
            <CardContent className="p-4">
              <div className="flex items-start gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-500 mt-0.5" />
                <div className="text-sm">
                  <p className="font-medium mb-1">Compliance Notice</p>
                  <p className="text-muted-foreground">
                    By offering this shift, you confirm that you can fulfill the swap without 
                    violating work hour limits or creating scheduling conflicts.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!selectedShiftId || isSubmitting || eligibleShifts.length === 0}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {isSubmitting ? 'Submitting...' : 'Submit Offer'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default OfferSwapModal;