import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { swapService } from '../services/swapService';
import { SwapRequest, SwapOffer, SwapRequestWithDetails, SwapOfferWithDetails } from '../models/types';

export const useSwaps = () => {
  const queryClient = useQueryClient();

  // Get swap requests created by the current employee
  const useMySwapRequests = (employeeId: string) => {
    return useQuery({
      queryKey: ['swapRequests', 'my', employeeId],
      queryFn: () => swapService.fetchMySwapRequests(employeeId),
      enabled: !!employeeId
    });
  };

  // Get available swap requests (excluding own requests)
  const useAvailableSwapRequests = (employeeId: string) => {
    return useQuery({
      queryKey: ['swapRequests', 'available', employeeId],
      queryFn: () => swapService.fetchAvailableSwapRequests(employeeId),
      enabled: !!employeeId
    });
  };

  // Get offers for a specific swap request
  const useOffersForSwapRequest = (swapRequestId: string) => {
    return useQuery({
      queryKey: ['swapOffers', swapRequestId],
      queryFn: () => swapService.fetchOffersForSwapRequest(swapRequestId),
      enabled: !!swapRequestId
    });
  };

  // Create a new swap request
  const useCreateSwapRequest = () => {
    return useMutation({
      mutationFn: (request: Omit<SwapRequest, 'id' | 'createdAt' | 'updatedAt'>) => 
        swapService.createSwapRequest(request),
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: ['swapRequests'] });
        queryClient.invalidateQueries({ queryKey: ['swapRequests', 'my', data.requestorEmployeeId] });
        queryClient.invalidateQueries({ queryKey: ['swapRequests', 'available'] });
      }
    });
  };

  // Update swap request status
  const useUpdateSwapRequestStatus = () => {
    return useMutation({
      mutationFn: ({ id, status }: { id: string; status: SwapRequest['status'] }) => 
        swapService.updateSwapRequestStatus(id, status),
      onSuccess: (data) => {
        if (data) {
          queryClient.invalidateQueries({ queryKey: ['swapRequests'] });
          queryClient.invalidateQueries({ queryKey: ['swapRequests', 'my', data.requestorEmployeeId] });
          queryClient.invalidateQueries({ queryKey: ['swapRequests', 'available'] });
        }
      }
    });
  };

  // Offer a shift for swap
  const useOfferShiftForSwap = () => {
    return useMutation({
      mutationFn: (offer: Omit<SwapOffer, 'id' | 'createdAt' | 'updatedAt'>) => 
        swapService.offerShiftForSwap(offer),
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: ['swapOffers', data.swapRequestId] });
        queryClient.invalidateQueries({ queryKey: ['swapRequests'] });
      }
    });
  };

  // Update swap offer status
  const useUpdateSwapOfferStatus = () => {
    return useMutation({
      mutationFn: ({ id, status }: { id: string; status: SwapOffer['status'] }) => 
        swapService.updateSwapOfferStatus(id, status),
      onSuccess: (data) => {
        if (data) {
          queryClient.invalidateQueries({ queryKey: ['swapOffers', data.swapRequestId] });
          queryClient.invalidateQueries({ queryKey: ['swapRequests'] });
        }
      }
    });
  };

  // Cancel a swap request
  const useCancelSwapRequest = () => {
    return useMutation({
      mutationFn: (id: string) => swapService.cancelSwapRequest(id),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['swapRequests'] });
      }
    });
  };

  return {
    useMySwapRequests,
    useAvailableSwapRequests,
    useOffersForSwapRequest,
    useCreateSwapRequest,
    useUpdateSwapRequestStatus,
    useOfferShiftForSwap,
    useUpdateSwapOfferStatus,
    useCancelSwapRequest
  };
};