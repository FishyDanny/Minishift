import React, { useState, useMemo } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useSwaps } from '@/api/hooks/useSwaps';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Search, 
  Filter, 
  ArrowUpDown, 
  RefreshCw, 
  Calendar, 
  Clock, 
  User, 
  ChevronDown, 
  ChevronUp,
  AlertTriangle,
  CheckCircle,
  XCircle,
  MessageSquare
} from 'lucide-react';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { 
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { SwapRequestWithDetails, SwapOfferWithDetails } from '@/api/models/types';
import { motion } from 'framer-motion';
import OfferSwapModal from '@/components/swaps/OfferSwapModal';
import SwapOffersSection from '@/components/swaps/SwapOffersSection';

const MySwapsPage: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  // State for active tab
  const [activeTab, setActiveTab] = useState<'my-shifts' | 'available-shifts'>('my-shifts');
  
  // State for search, sort, and filter
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'date' | 'priority' | 'status'>('date');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  
  // State for bulk actions
  const [selectedRequests, setSelectedRequests] = useState<string[]>([]);
  const [expandedRequests, setExpandedRequests] = useState<Record<string, boolean>>({});
  
  // State for modals
  const [selectedSwapRequest, setSelectedSwapRequest] = useState<SwapRequestWithDetails | null>(null);
  const [isOfferModalOpen, setIsOfferModalOpen] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState<string | null>(null);

  // Hooks for data fetching
  const { 
    useMySwapRequests, 
    useAvailableSwapRequests, 
    useOffersForSwapRequest,
    useUpdateSwapRequestStatus,
    useCancelSwapRequest,
    useOfferShiftForSwap
  } = useSwaps();

  const { data: mySwapRequests = [], isLoading: loadingMyRequests } = useMySwapRequests(user?.id || '');
  const { data: availableSwapRequests = [], isLoading: loadingAvailableRequests } = useAvailableSwapRequests(user?.id || '');
  
  const updateStatusMutation = useUpdateSwapRequestStatus();
  const cancelRequestMutation = useCancelSwapRequest();
  const offerSwapMutation = useOfferShiftForSwap();

  // Filter and sort logic
  const filteredRequests = useMemo(() => {
    const requests = activeTab === 'my-shifts' ? mySwapRequests : availableSwapRequests;
    
    return requests.filter(request => {
      // Search filter
      if (searchQuery) {
        const searchLower = searchQuery.toLowerCase();
        const matchesSearch = (
          request.requestorEmployee?.name?.toLowerCase().includes(searchLower) ||
          request.originalShift?.role?.toLowerCase().includes(searchLower) ||
          request.reason?.toLowerCase().includes(searchLower) ||
          request.originalShift?.startTime?.includes(searchLower) ||
          request.originalShift?.endTime?.includes(searchLower)
        );
        if (!matchesSearch) return false;
      }
      
      // Status filter
      if (statusFilter !== 'all' && request.status !== statusFilter) {
        return false;
      }
      
      // Priority filter
      if (priorityFilter !== 'all' && request.priority !== priorityFilter) {
        return false;
      }
      
      return true;
    });
  }, [activeTab, mySwapRequests, availableSwapRequests, searchQuery, statusFilter, priorityFilter]);

  const sortedRequests = useMemo(() => {
    return [...filteredRequests].sort((a, b) => {
      let comparison = 0;
      
      switch (sortBy) {
        case 'date':
          comparison = new Date(a.requestDate).getTime() - new Date(b.requestDate).getTime();
          break;
        case 'priority':
          const priorityOrder: Record<string, number> = { urgent: 4, high: 3, medium: 2, low: 1 };
          comparison = priorityOrder[a.priority] - priorityOrder[b.priority];
          break;
        case 'status':
          comparison = a.status.localeCompare(b.status);
          break;
        default:
          comparison = 0;
      }
      
      return sortDirection === 'asc' ? comparison : -comparison;
    });
  }, [filteredRequests, sortBy, sortDirection]);

  // Toggle request selection
  const toggleRequestSelection = (requestId: string) => {
    setSelectedRequests(prev => 
      prev.includes(requestId) 
        ? prev.filter(id => id !== requestId)
        : [...prev, requestId]
    );
  };

  // Toggle request expansion
  const toggleRequestExpansion = (requestId: string) => {
    setExpandedRequests(prev => ({
      ...prev,
      [requestId]: !prev[requestId]
    }));
  };

  // Handle bulk actions
  const handleBulkCancel = () => {
    if (selectedRequests.length === 0) return;
    
    Promise.all(
      selectedRequests.map(id => 
        new Promise((resolve, reject) => {
          cancelRequestMutation.mutate(id, {
            onSuccess: resolve,
            onError: reject
          });
        })
      )
    ).then(() => {
      setSelectedRequests([]);
      toast({
        title: 'Requests Cancelled',
        description: `${selectedRequests.length} swap requests have been cancelled.`
      });
    }).catch(() => {
      toast({
        title: 'Error',
        description: 'Some requests could not be cancelled. Please try again.',
        variant: 'destructive'
      });
    });
  };

  // Handle individual cancel
  const handleCancelRequest = (requestId: string) => {
    cancelRequestMutation.mutate(requestId, {
      onSuccess: () => {
        toast({
          title: 'Request Cancelled',
          description: 'Your swap request has been cancelled.'
        });
        setShowCancelConfirm(null);
      },
      onError: () => {
        toast({
          title: 'Error',
          description: 'Failed to cancel the request. Please try again.',
          variant: 'destructive'
        });
      }
    });
  };

  // Handle offering a shift for swap
  const handleOfferShift = (swapRequest: SwapRequestWithDetails) => {
    setSelectedSwapRequest(swapRequest);
    setIsOfferModalOpen(true);
  };

  // Get status badge color
  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30';
      case 'approved': return 'bg-green-500/20 text-green-300 border-green-500/30';
      case 'rejected': return 'bg-red-500/20 text-red-300 border-red-500/30';
      case 'cancelled': return 'bg-gray-500/20 text-gray-300 border-gray-500/30';
      case 'completed': return 'bg-blue-500/20 text-blue-300 border-blue-500/30';
      default: return 'bg-gray-500/20 text-gray-300 border-gray-500/30';
    }
  };

  // Get priority badge color
  const getPriorityBadgeColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'bg-red-600/20 text-red-300 border-red-600/30';
      case 'high': return 'bg-orange-500/20 text-orange-300 border-orange-500/30';
      case 'medium': return 'bg-blue-500/20 text-blue-300 border-blue-500/30';
      case 'low': return 'bg-gray-500/20 text-gray-300 border-gray-500/30';
      default: return 'bg-gray-500/20 text-gray-300 border-gray-500/30';
    }
  };

  // Render swap request card
  const renderSwapRequestCard = (request: SwapRequestWithDetails) => {
    const isExpanded = expandedRequests[request.id];
    const isSelected = selectedRequests.includes(request.id);
    const canCancel = activeTab === 'my-shifts' && request.status === 'pending';

    return (
      <motion.div
        key={request.id}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/5 border border-white/10 rounded-lg overflow-hidden"
      >
        <div className="p-4">
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-3">
              {activeTab === 'my-shifts' && (
                <Checkbox
                  checked={isSelected}
                  onCheckedChange={() => toggleRequestSelection(request.id)}
                />
              )}
              
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="font-medium text-white">
                    {request.originalShift?.role} - {request.requestorEmployee?.name}
                  </h3>
                  <Badge className={getStatusBadgeColor(request.status)}>
                    {request.status}
                  </Badge>
                  <Badge className={getPriorityBadgeColor(request.priority)}>
                    {request.priority}
                  </Badge>
                </div>
                
                <div className="grid grid-cols-2 gap-4 text-sm text-white/70">
                  <div className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    <span>{format(new Date(request.requestDate), 'MMM d, yyyy')}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock className="h-4 w-4" />
                    <span>{request.originalShift?.startTime} - {request.originalShift?.endTime}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <User className="h-4 w-4" />
                    <span>{request.originalShift?.role}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-xs">Level {request.originalShift?.remunerationLevel || 'N/A'}</span>
                  </div>
                </div>
                
                {request.reason && (
                  <p className="text-sm text-white/60 mt-2">
                    <strong>Reason:</strong> {request.reason}
                  </p>
                )}
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              {activeTab === 'available-shifts' && request.status === 'pending' && (
                <Button
                  onClick={() => handleOfferShift(request)}
                  size="sm"
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  Offer Shift
                </Button>
              )}
              
              {canCancel && (
                <Button
                  onClick={() => setShowCancelConfirm(request.id)}
                  size="sm"
                  variant="outline"
                  className="text-red-400 border-red-400/30 hover:bg-red-400/10"
                >
                  Cancel Request
                </Button>
              )}
              
              {activeTab === 'my-shifts' && (
                <Collapsible open={isExpanded} onOpenChange={() => toggleRequestExpansion(request.id)}>
                  <CollapsibleTrigger asChild>
                    <Button variant="ghost" size="sm">
                      <MessageSquare className="h-4 w-4 mr-1" />
                      Offers
                      {isExpanded ? <ChevronUp className="h-4 w-4 ml-1" /> : <ChevronDown className="h-4 w-4 ml-1" />}
                    </Button>
                  </CollapsibleTrigger>
                </Collapsible>
              )}
            </div>
          </div>
          
          {activeTab === 'my-shifts' && (
            <Collapsible open={isExpanded}>
              <CollapsibleContent>
                <div className="mt-4 pt-4 border-t border-white/10">
                  <SwapOffersSection swapRequestId={request.id} />
                </div>
              </CollapsibleContent>
            </Collapsible>
          )}
        </div>
      </motion.div>
    );
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Shift Swaps</h1>
          <p className="text-muted-foreground">Manage your shift swap requests and offers</p>
        </div>
        
        <Button
          variant="outline"
          size="sm"
          onClick={() => window.location.reload()}
        >
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'my-shifts' | 'available-shifts')}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="my-shifts">My Shifts</TabsTrigger>
          <TabsTrigger value="available-shifts">Available Shifts</TabsTrigger>
        </TabsList>

        {/* Search, Sort, Filter Bar */}
        <div className="flex flex-wrap items-center gap-4 mt-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, role, time, or reason..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          
          <Select value={sortBy} onValueChange={(value) => setSortBy(value as 'date' | 'priority' | 'status')}>
            <SelectTrigger className="w-[140px]">
              <ArrowUpDown className="h-4 w-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="date">Date</SelectItem>
              <SelectItem value="priority">Priority</SelectItem>
              <SelectItem value="status">Status</SelectItem>
            </SelectContent>
          </Select>
          
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc')}
            className="px-3"
          >
            {sortDirection === 'asc' ? '↑ Asc' : '↓ Desc'}
          </Button>
          
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[120px]">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
          
          <Select value={priorityFilter} onValueChange={setPriorityFilter}>
            <SelectTrigger className="w-[120px]">
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Priority</SelectItem>
              <SelectItem value="urgent">Urgent</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="low">Low</SelectItem>
            </SelectContent>
          </Select>
          
          {/* Quick Filter Buttons */}
          <div className="flex gap-2 border-l border-border pl-4">
            <Button
              variant={statusFilter === 'pending' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setStatusFilter(statusFilter === 'pending' ? 'all' : 'pending')}
            >
              Pending
            </Button>
            <Button
              variant={priorityFilter === 'urgent' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setPriorityFilter(priorityFilter === 'urgent' ? 'all' : 'urgent')}
            >
              Urgent
            </Button>
          </div>
        </div>

        {/* Bulk Actions Bar */}
        {activeTab === 'my-shifts' && selectedRequests.length > 0 && (
          <div className="bg-primary/10 border border-primary/20 rounded-lg p-4 flex items-center justify-between">
            <span className="text-sm">
              {selectedRequests.length} request{selectedRequests.length !== 1 ? 's' : ''} selected
            </span>
            <div className="flex gap-2">
              <Button
                variant="destructive"
                size="sm"
                onClick={handleBulkCancel}
              >
                Cancel Selected
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedRequests([])}
              >
                Clear Selection
              </Button>
            </div>
          </div>
        )}

        <TabsContent value="my-shifts" className="space-y-4">
          {loadingMyRequests ? (
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-32 bg-muted/20 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : sortedRequests.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Calendar className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-medium mb-2">No Swap Requests</h3>
                <p className="text-muted-foreground">
                  You haven't created any shift swap requests yet. Go to "My Roster" to request a swap for any of your shifts.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {sortedRequests.map(request => renderSwapRequestCard(request))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="available-shifts" className="space-y-4">
          {loadingAvailableRequests ? (
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-32 bg-muted/20 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : sortedRequests.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <MessageSquare className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-medium mb-2">No Available Swaps</h3>
                <p className="text-muted-foreground">
                  No shift swap requests are currently available from other employees. Check back later or create your own swap request.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {sortedRequests.map(request => renderSwapRequestCard(request))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Offer Swap Modal */}
      <OfferSwapModal
        isOpen={isOfferModalOpen}
        onClose={() => {
          setIsOfferModalOpen(false);
          setSelectedSwapRequest(null);
        }}
        swapRequest={selectedSwapRequest}
        currentEmployeeId={user?.id || ''}
      />

      {/* Cancel Confirmation Dialog */}
      {showCancelConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-6 max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-2">Cancel Swap Request</h3>
            <p className="text-gray-300 mb-4">
              Are you sure you want to cancel this swap request? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setShowCancelConfirm(null)}
              >
                Keep Request
              </Button>
              <Button
                variant="destructive"
                onClick={() => handleCancelRequest(showCancelConfirm)}
                disabled={cancelRequestMutation.isPending}
              >
                {cancelRequestMutation.isPending ? 'Cancelling...' : 'Cancel Request'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};


export default MySwapsPage;