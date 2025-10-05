import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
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
import { Card, CardContent } from '@/components/ui/card';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Calendar, 
  Clock, 
  AlertTriangle,
  ArrowRightLeft
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { Shift } from '@/api/models/types';

interface CreateSwapRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  shift: Shift;
  shiftDate: string;
  groupName: string;
  subGroupName: string;
}

const CreateSwapRequestModal: React.FC<CreateSwapRequestModalProps> = ({
  isOpen,
  onClose,
  shift,
  shiftDate,
  groupName,
  subGroupName
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [reason, setReason] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high' | 'urgent'>('medium');
  const [swapType, setSwapType] = useState<'open' | 'direct' | 'specific'>('open');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { useCreateSwapRequest } = useSwaps();
  const createSwapMutation = useCreateSwapRequest();

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setMessage('');
      setPriority('medium');
      setSwapType('open');
    }
  }, [isOpen]);

  const handleSubmit = async () => {
    if (!reason.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Please provide a reason for the swap request.',
        variant: 'destructive'
      });
      return;
    }

    if (!user?.id) {
      toast({
        title: 'Authentication Error',
        description: 'You must be logged in to create a swap request.',
        variant: 'destructive'
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await createSwapMutation.mutateAsync({
        requestorEmployeeId: user.id,
        originalShiftId: shift.id,
        status: 'pending',
        reason: reason.trim(),
        requestDate: new Date().toISOString(),
        priority,
        swapType
      });

      toast({
        title: 'Swap Request Created',
        description: 'Your shift swap request has been posted and is now visible to other employees.'
      });

      onClose();
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to create swap request. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getPriorityDescription = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'Needs immediate attention (within 24 hours)';
      case 'high': return 'Important request (within 3 days)';
      case 'medium': return 'Standard request (within 1 week)';
      case 'low': return 'Flexible timing (no rush)';
      default: return '';
    }
  };

  const getSwapTypeDescription = (type: string) => {
    switch (type) {
      case 'open': return 'Any qualified employee can offer to take your shift';
      case 'specific': return 'You\'re looking for a particular shift in exchange';
      case 'direct': return 'You want to swap directly with a specific person';
      default: return '';
    }
  };

  // Format the shift date for display
  const formattedShiftDate = format(new Date(shiftDate), 'EEEE, MMMM d, yyyy');

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ArrowRightLeft className="h-5 w-5" />
            Request Shift Swap
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Shift Details */}
          <Card className="bg-blue-500/10 border-blue-500/20">
            <CardContent className="p-4">
              <h3 className="font-medium mb-2 flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Your Shift to Swap
              </h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  <span>{formattedShiftDate}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  <span>{shift.startTime} - {shift.endTime}</span>
                </div>
              </div>
              <div className="mt-2">
                <strong>Role:</strong> {shift.role}
              </div>
              <div className="mt-2">
                <strong>Department:</strong> {groupName} - {subGroupName}
              </div>
            </CardContent>
          </Card>

          {/* Priority Selection */}
          <div className="space-y-2">
            <Label htmlFor="priority">Priority Level</Label>
            <Select value={priority} onValueChange={(value) => setPriority(value as any)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="urgent">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-red-500" />
                    Urgent
                  </div>
                </SelectItem>
                <SelectItem value="high">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-orange-500" />
                    High
                  </div>
                </SelectItem>
                <SelectItem value="medium">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-blue-500" />
                    Medium
                  </div>
                </SelectItem>
                <SelectItem value="low">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-gray-500" />
                    Low
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground mt-1">
              {getPriorityDescription(priority)}
            </p>
          </div>

          {/* Swap Type Selection */}
          <div className="space-y-2">
            <Label htmlFor="swapType">Swap Type</Label>
            <Select value={swapType} onValueChange={(value) => setSwapType(value as any)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="open">Open Swap - Any eligible employee can offer</SelectItem>
                <SelectItem value="specific">Specific Shift - Looking for a particular shift</SelectItem>
                <SelectItem value="direct">Direct Swap - Swap with a specific person</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              {getSwapTypeDescription(swapType)}
            </p>
          </div>

          {/* Reason */}
          <div className="space-y-2">
            <Label htmlFor="reason">Reason for Swap *</Label>
            <Textarea
              id="reason"
              placeholder="Please explain why you need to swap this shift..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              required
            />
          </div>

          {/* Compliance Notice */}
          <Card className="bg-amber-500/10 border-amber-500/20">
            <CardContent className="p-4">
              <div className="flex items-start gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-500 mt-0.5" />
                <div className="text-sm">
                  <p className="font-medium mb-1">Swap Guidelines</p>
                  <ul className="text-muted-foreground space-y-1 text-xs">
                    <li>• Swap requests must be submitted at least 24 hours before the shift</li>
                    <li>• Both employees must be qualified for the respective roles</li>
                    <li>• Swaps cannot violate maximum work hour regulations</li>
                    <li>• Manager approval may be required for certain swaps</li>
                  </ul>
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
            disabled={!reason.trim() || isSubmitting}
            className="bg-purple-600 hover:bg-purple-700"
          >
            {isSubmitting ? 'Creating Request...' : 'Create Swap Request'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CreateSwapRequestModal;