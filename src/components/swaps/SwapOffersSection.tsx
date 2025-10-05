import React from 'react';
import { useSwaps } from '@/api/hooks/useSwaps';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  CheckCircle, 
  XCircle, 
  Clock, 
  User, 
  Calendar,
  MessageSquare,
  AlertTriangle
} from 'lucide-react';
import { SwapOfferWithDetails } from '@/api/models/types';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';

interface SwapOffersSectionProps {
  swapRequestId: string;
}

const SwapOffersSection: React.FC<SwapOffersSectionProps> = ({ swapRequestId }) => {
  const { useOffersForSwapRequest, useUpdateSwapOfferStatus } = useSwaps();
  const { data: offers = [], isLoading } = useOffersForSwapRequest(swapRequestId);
  const updateOfferStatusMutation = useUpdateSwapOfferStatus();
  const { toast } = useToast();

  const handleAcceptOffer = (offerId: string) => {
    updateOfferStatusMutation.mutate(
      { id: offerId, status: 'accepted' },
      {
        onSuccess: () => {
          toast({
            title: 'Offer Accepted',
            description: 'The swap offer has been accepted successfully.'
          });
        },
        onError: () => {
          toast({
            title: 'Error',
            description: 'Failed to accept the offer. Please try again.',
            variant: 'destructive'
          });
        }
      }
    );
  };

  const handleDeclineOffer = (offerId: string) => {
    updateOfferStatusMutation.mutate(
      { id: offerId, status: 'rejected' },
      {
        onSuccess: () => {
          toast({
            title: 'Offer Declined',
            description: 'The swap offer has been declined.'
          });
        },
        onError: () => {
          toast({
            title: 'Error',
            description: 'Failed to decline the offer. Please try again.',
            variant: 'destructive'
          });
        }
      }
    );
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30';
      case 'accepted': return 'bg-green-500/20 text-green-300 border-green-500/30';
      case 'rejected': return 'bg-red-500/20 text-red-300 border-red-500/30';
      default: return 'bg-gray-500/20 text-gray-300 border-gray-500/30';
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
    );
  }

  if (offers.length === 0) {
    return (
      <div className="text-center py-6 text-muted-foreground">
        <MessageSquare className="h-8 w-8 mx-auto mb-2 opacity-50" />
        <p className="text-sm">No offers received yet</p>
        <p className="text-xs">Other employees will see your swap request and can offer their shifts</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h4 className="text-sm font-medium flex items-center gap-2">
        <MessageSquare className="h-4 w-4" />
        Offers Received ({offers.length})
      </h4>
      
      <div className="space-y-3">
        {offers.map((offer: SwapOfferWithDetails) => (
          <div key={offer.id} className="bg-black/20 rounded-lg p-4 border border-white/10">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={offer.offeringEmployee?.avatar} />
                  <AvatarFallback>
                    {offer.offeringEmployee?.name?.charAt(0) || 'U'}
                  </AvatarFallback>
                </Avatar>
                
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-white">
                      {offer.offeringEmployee?.name || 'Unknown Employee'}
                    </span>
                    <Badge className={getStatusBadgeColor(offer.status)}>
                      {offer.status}
                    </Badge>
                  </div>
                  
                  <div className="text-sm text-white/70 space-y-1">
                    <div className="flex items-center gap-1">
                      <User className="h-3 w-3" />
                      <span>{offer.offeringEmployee?.role || 'Unknown Role'}</span>
                    </div>
                    
                    {offer.offeredShift && (
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        <span>
                          {offer.offeredShift.role} • {offer.offeredShift.startTime} - {offer.offeredShift.endTime}
                        </span>
                      </div>
                    )}
                    
                    <div className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      <span>Offered {format(new Date(offer.createdAt), 'MMM d, h:mm a')}</span>
                    </div>
                  </div>
                  
                  {offer.message && (
                    <div className="mt-2 p-2 bg-black/20 rounded text-sm text-white/80">
                      <strong>Message:</strong> {offer.message}
                    </div>
                  )}
                </div>
              </div>
              
              {offer.status === 'pending' && (
                <div className="flex gap-2 ml-4">
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-green-400 border-green-400/30 hover:bg-green-400/10"
                    onClick={() => handleAcceptOffer(offer.id)}
                    disabled={updateOfferStatusMutation.isPending}
                  >
                    <CheckCircle className="h-4 w-4 mr-1" />
                    Accept
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-red-400 border-red-400/30 hover:bg-red-400/10"
                    onClick={() => handleDeclineOffer(offer.id)}
                    disabled={updateOfferStatusMutation.isPending}
                  >
                    <XCircle className="h-4 w-4 mr-1" />
                    Decline
                  </Button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
      
      {offers.some(offer => offer.status === 'pending') && (
        <div className="mt-4 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
          <div className="flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 text-blue-400 mt-0.5" />
            <div className="text-sm text-blue-300">
              <p className="font-medium">Review Offers Carefully</p>
              <p className="text-xs text-blue-400/80 mt-1">
                Accepting an offer will finalize the swap and update both schedules. 
                Make sure you can fulfill the offered shift before accepting.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SwapOffersSection;