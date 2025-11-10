export interface BidCountRow {
  shift_id: number;
  bid_count: number;
}

export interface ShiftBidRow {
  shift_id: number;
}

export interface BulkBidResult {
  shiftId: number;
  success: boolean;
  error?: string;
  details?: string[];
}

// Database table interfaces
export interface ShiftBid {
  id: string;
  shift_id: number;
  bidder_id: string;
  company_id: string;
  created_at: string;
}

export interface ShiftBidCount {
  shift_id: number;
  bid_count: number;
}
