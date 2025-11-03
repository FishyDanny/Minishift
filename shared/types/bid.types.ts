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
