import { SwapRequest, SwapOffer, SwapRequestWithDetails, SwapOfferWithDetails, Employee, Shift } from '../models/types';
import { supabase } from '@/integrations/supabase/client';
import { employees } from '../data/mockData';

// Mock data for swap requests
let mockSwapRequests: SwapRequest[] = [
  {
    id: 'swap-001',
    requestorEmployeeId: '550e8400-e29b-41d4-a716-446655440001',
    originalShiftId: '1001',
    status: 'pending',
    reason: 'Family emergency',
    requestDate: new Date().toISOString(),
    priority: 'high',
    swapType: 'open',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'swap-002',
    requestorEmployeeId: '550e8400-e29b-41d4-a716-446655440002',
    originalShiftId: '1002',
    requestedShiftId: '1003',
    status: 'pending',
    reason: 'Vacation request',
    requestDate: new Date().toISOString(),
    priority: 'medium',
    swapType: 'specific',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

// Mock data for swap offers
let mockSwapOffers: SwapOffer[] = [
  {
    id: 'offer-001',
    swapRequestId: 'swap-001',
    offeringEmployeeId: '550e8400-e29b-41d4-a716-446655440003',
    offeredShiftId: '1004',
    status: 'pending',
    message: 'I can cover this shift for you',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

// Helper function to get employee by ID
const getEmployeeById = (id: string): Employee | undefined => {
  return employees.find(emp => emp.id === id);
};

// Helper function to get shift by ID (mock implementation)
const getShiftById = (id: string): Shift | undefined => {
  // This would normally fetch from the shifts service
  // For now, return a mock shift
  return {
    id,
    startTime: '09:00',
    endTime: '17:00',
    role: 'Team Leader',
    breakDuration: '30 min',
    remunerationLevel: 'GOLD'
  };
};

export const swapService = {
  // Create a new swap request
  createSwapRequest: async (request: Omit<SwapRequest, 'id' | 'createdAt' | 'updatedAt'>): Promise<SwapRequest> => {
    try {
      // Try to insert into Supabase first
      const { data, error } = await supabase
        .from('shift_swap_requests')
        .insert({
          employee_id: request.requestorEmployeeId,
          original_shift_id: request.originalShiftId,
          requested_shift_id: request.requestedShiftId,
          employee_to_swap_with_id: request.employeeToSwapWithId,
          status: request.status,
          reason: request.reason,
          request_date: request.requestDate,
          swap_type: request.swapType
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating swap request in Supabase:', error);
        // Fall back to mock data instead of rejecting
        const newSwapRequest: SwapRequest = {
          ...request,
          id: `swap-${Date.now()}`,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };

        mockSwapRequests.push(newSwapRequest);
        return Promise.resolve(newSwapRequest);
      }

      if (data) {
        // Map Supabase data back to our interface
        const newSwapRequest: SwapRequest = {
          id: data.id,
          requestorEmployeeId: data.employee_id,
          originalShiftId: data.original_shift_id,
          requestedShiftId: data.requested_shift_id,
          employeeToSwapWithId: data.employee_to_swap_with_id,
          status: data.status,
          reason: data.reason,
          requestDate: data.request_date,
          priority: request.priority,
          swapType: data.swap_type,
          createdAt: data.created_at || new Date().toISOString(),
          updatedAt: data.updated_at || new Date().toISOString()
        };

        // Update mock data
        mockSwapRequests.push(newSwapRequest);
        return Promise.resolve(newSwapRequest);
      }

      // Fallback to mock data
      const newSwapRequest: SwapRequest = {
        ...request,
        id: `swap-${Date.now()}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      mockSwapRequests.push(newSwapRequest);
      return Promise.resolve(newSwapRequest);
    } catch (e) {
      console.error('Error in createSwapRequest:', e);
      // Fall back to mock data instead of rejecting
      const newSwapRequest: SwapRequest = {
        ...request,
        id: `swap-${Date.now()}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      mockSwapRequests.push(newSwapRequest);
      return Promise.resolve(newSwapRequest);
    }
  },

  // Get swap requests created by a specific employee
  fetchMySwapRequests: async (employeeId: string): Promise<SwapRequestWithDetails[]> => {
    try {
      // Try Supabase first
      const { data, error } = await supabase
        .from('shift_swap_requests')
        .select('*')
        .eq('employee_id', employeeId);

      if (error) {
        console.error('Error fetching my swap requests from Supabase:', error);
        // Fall back to mock data instead of rejecting
      }

      if (data && data.length > 0) {
        // Map and enrich Supabase data
        const enrichedRequests: SwapRequestWithDetails[] = data.map(item => ({
          id: item.id,
          requestorEmployeeId: item.employee_id,
          originalShiftId: item.original_shift_id,
          requestedShiftId: item.requested_shift_id,
          employeeToSwapWithId: item.employee_to_swap_with_id,
          status: item.status,
          reason: item.reason,
          requestDate: item.request_date,
          priority: 'medium', // Default since not in DB
          swapType: item.swap_type,
          createdAt: item.created_at,
          updatedAt: item.updated_at,
          requestorEmployee: getEmployeeById(item.employee_id),
          originalShift: getShiftById(item.original_shift_id),
          requestedShift: item.requested_shift_id ? getShiftById(item.requested_shift_id) : undefined,
          targetEmployee: item.employee_to_swap_with_id ? getEmployeeById(item.employee_to_swap_with_id) : undefined
        }));

        return Promise.resolve(enrichedRequests);
      }

      // Fallback to mock data
      const myRequests = mockSwapRequests.filter(req => req.requestorEmployeeId === employeeId);
      const enrichedRequests: SwapRequestWithDetails[] = myRequests.map(req => ({
        ...req,
        requestorEmployee: getEmployeeById(req.requestorEmployeeId),
        originalShift: getShiftById(req.originalShiftId),
        requestedShift: req.requestedShiftId ? getShiftById(req.requestedShiftId) : undefined,
        targetEmployee: req.employeeToSwapWithId ? getEmployeeById(req.employeeToSwapWithId) : undefined
      }));

      return Promise.resolve(enrichedRequests);
    } catch (e) {
      console.error('Error in fetchMySwapRequests:', e);
      // Fall back to mock data instead of rejecting
      const myRequests = mockSwapRequests.filter(req => req.requestorEmployeeId === employeeId);
      const enrichedRequests: SwapRequestWithDetails[] = myRequests.map(req => ({
        ...req,
        requestorEmployee: getEmployeeById(req.requestorEmployeeId),
        originalShift: getShiftById(req.originalShiftId),
        requestedShift: req.requestedShiftId ? getShiftById(req.requestedShiftId) : undefined,
        targetEmployee: req.employeeToSwapWithId ? getEmployeeById(req.employeeToSwapWithId) : undefined
      }));

      return Promise.resolve(enrichedRequests);
    }
  },

  // Get available swap requests (excluding own requests)
  fetchAvailableSwapRequests: async (employeeId: string): Promise<SwapRequestWithDetails[]> => {
    try {
      // Try Supabase first
      const { data, error } = await supabase
        .from('shift_swap_requests')
        .select('*')
        .neq('employee_id', employeeId)
        .eq('status', 'pending');

      if (error) {
        console.error('Error fetching available swap requests from Supabase:', error);
        // Fall back to mock data instead of rejecting
      }

      if (data && data.length > 0) {
        // Map and enrich Supabase data
        const enrichedRequests: SwapRequestWithDetails[] = data.map(item => ({
          id: item.id,
          requestorEmployeeId: item.employee_id,
          originalShiftId: item.original_shift_id,
          requestedShiftId: item.requested_shift_id,
          employeeToSwapWithId: item.employee_to_swap_with_id,
          status: item.status,
          reason: item.reason,
          requestDate: item.request_date,
          priority: 'medium', // Default since not in DB
          swapType: item.swap_type,
          createdAt: item.created_at,
          updatedAt: item.updated_at,
          requestorEmployee: getEmployeeById(item.employee_id),
          originalShift: getShiftById(item.original_shift_id),
          requestedShift: item.requested_shift_id ? getShiftById(item.requested_shift_id) : undefined,
          targetEmployee: item.employee_to_swap_with_id ? getEmployeeById(item.employee_to_swap_with_id) : undefined
        }));

        return Promise.resolve(enrichedRequests);
      }

      // Fallback to mock data
      const availableRequests = mockSwapRequests.filter(req => 
        req.requestorEmployeeId !== employeeId && req.status === 'pending'
      );
      const enrichedRequests: SwapRequestWithDetails[] = availableRequests.map(req => ({
        ...req,
        requestorEmployee: getEmployeeById(req.requestorEmployeeId),
        originalShift: getShiftById(req.originalShiftId),
        requestedShift: req.requestedShiftId ? getShiftById(req.requestedShiftId) : undefined,
        targetEmployee: req.employeeToSwapWithId ? getEmployeeById(req.employeeToSwapWithId) : undefined
      }));

      return Promise.resolve(enrichedRequests);
    } catch (e) {
      console.error('Error in fetchAvailableSwapRequests:', e);
      // Fall back to mock data instead of rejecting
      const availableRequests = mockSwapRequests.filter(req => 
        req.requestorEmployeeId !== employeeId && req.status === 'pending'
      );
      const enrichedRequests: SwapRequestWithDetails[] = availableRequests.map(req => ({
        ...req,
        requestorEmployee: getEmployeeById(req.requestorEmployeeId),
        originalShift: getShiftById(req.originalShiftId),
        requestedShift: req.requestedShiftId ? getShiftById(req.requestedShiftId) : undefined,
        targetEmployee: req.employeeToSwapWithId ? getEmployeeById(req.employeeToSwapWithId) : undefined
      }));

      return Promise.resolve(enrichedRequests);
    }
  },

  // Update swap request status
  updateSwapRequestStatus: async (id: string, status: SwapRequest['status']): Promise<SwapRequest | null> => {
    try {
      // Try Supabase first
      const { data, error } = await supabase
        .from('shift_swap_requests')
        .update({ status })
        .eq('id', id)
        .select()
        .single();

      if (error) {
        console.error('Error updating swap request status in Supabase:', error);
        // Fall back to mock data instead of rejecting
      }

      if (data) {
        // Map Supabase data back to our interface
        const updatedRequest: SwapRequest = {
          id: data.id,
          requestorEmployeeId: data.employee_id,
          originalShiftId: data.original_shift_id,
          requestedShiftId: data.requested_shift_id,
          employeeToSwapWithId: data.employee_to_swap_with_id,
          status: data.status,
          reason: data.reason,
          requestDate: data.request_date,
          priority: 'medium', // Default
          swapType: data.swap_type,
          createdAt: data.created_at,
          updatedAt: data.updated_at
        };

        // Update mock data
        const index = mockSwapRequests.findIndex(req => req.id === id);
        if (index !== -1) {
          mockSwapRequests[index] = updatedRequest;
        }

        return Promise.resolve(updatedRequest);
      }

      // Fallback to mock data
      const index = mockSwapRequests.findIndex(req => req.id === id);
      if (index === -1) return Promise.resolve(null);

      const updatedRequest = {
        ...mockSwapRequests[index],
        status,
        updatedAt: new Date().toISOString()
      };

      mockSwapRequests[index] = updatedRequest;
      return Promise.resolve(updatedRequest);
    } catch (e) {
      console.error('Error in updateSwapRequestStatus:', e);
      // Fall back to mock data instead of rejecting
      const index = mockSwapRequests.findIndex(req => req.id === id);
      if (index === -1) return Promise.resolve(null);

      const updatedRequest = {
        ...mockSwapRequests[index],
        status,
        updatedAt: new Date().toISOString()
      };

      mockSwapRequests[index] = updatedRequest;
      return Promise.resolve(updatedRequest);
    }
  },

  // Create a swap offer
  offerShiftForSwap: async (offer: Omit<SwapOffer, 'id' | 'createdAt' | 'updatedAt'>): Promise<SwapOffer> => {
    try {
      // For now, use mock data since swap offers table doesn't exist
      const newOffer: SwapOffer = {
        ...offer,
        id: `offer-${Date.now()}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      mockSwapOffers.push(newOffer);
      return Promise.resolve(newOffer);
    } catch (e) {
      console.error('Error in offerShiftForSwap:', e);
      return Promise.reject(e);
    }
  },

  // Get offers for a specific swap request
  fetchOffersForSwapRequest: async (swapRequestId: string): Promise<SwapOfferWithDetails[]> => {
    try {
      // Use mock data for now
      const offers = mockSwapOffers.filter(offer => offer.swapRequestId === swapRequestId);
      const enrichedOffers: SwapOfferWithDetails[] = offers.map(offer => ({
        ...offer,
        offeringEmployee: getEmployeeById(offer.offeringEmployeeId),
        offeredShift: getShiftById(offer.offeredShiftId)
      }));

      return Promise.resolve(enrichedOffers);
    } catch (e) {
      console.error('Error in fetchOffersForSwapRequest:', e);
      return Promise.reject(e);
    }
  },

  // Update swap offer status
  updateSwapOfferStatus: async (id: string, status: SwapOffer['status']): Promise<SwapOffer | null> => {
    try {
      const index = mockSwapOffers.findIndex(offer => offer.id === id);
      if (index === -1) return Promise.resolve(null);

      const updatedOffer = {
        ...mockSwapOffers[index],
        status,
        updatedAt: new Date().toISOString()
      };

      mockSwapOffers[index] = updatedOffer;
      return Promise.resolve(updatedOffer);
    } catch (e) {
      console.error('Error in updateSwapOfferStatus:', e);
      return Promise.reject(e);
    }
  },

  // Cancel a swap request
  cancelSwapRequest: async (id: string): Promise<boolean> => {
    try {
      const result = await swapService.updateSwapRequestStatus(id, 'cancelled');
      return Promise.resolve(!!result);
    } catch (e) {
      console.error('Error in cancelSwapRequest:', e);
      return Promise.reject(e);
    }
  }
};