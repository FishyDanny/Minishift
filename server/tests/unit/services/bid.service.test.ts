import { BidService } from '../../../src/services/bid.service';
import * as bidRepository from '../../../src/data-access/bid.repository';
import * as shiftRepository from '../../../src/data-access/shift.repository';
import { ComplianceService } from '../../../src/services/compliance.service';
import { Role } from '../../../../shared/types/user.types';
import { Shift } from '../../../../shared/types/shift.types';
import { resetMockData } from '../../helpers/mockDatabase';
import { createTestShift } from '../../helpers/factories';
import { testCompanySettings } from '../../helpers/mockSettings';

// Mock the repositories
jest.mock('../../../src/data-access/bid.repository');
jest.mock('../../../src/data-access/shift.repository');

// The compliance check reads the company's configured limits and venue
// timezone; this suite has no database behind it.
jest.mock('../../../src/data-access/settings.repository', () => {
  const { testCompanySettings } = jest.requireActual(
    '../../helpers/mockSettings',
  );
  return {
    getCompanySettings: jest.fn(async (companyId: string) =>
      testCompanySettings(companyId),
    ),
  };
});

describe('BidService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetMockData();
  });

  describe('getAvailableBids', () => {
    it('should return available shifts with bid counts and hasBid flags', async () => {
      const companyId = 'test-company-123';
      const role = Role.Employee;
      const bidderId = 'bidder-123';

      // Mock shifts
      const mockShifts = [
        createTestShift({
          id: '1',
          employee_id: null as any,
          role_tag: Role.Employee,
          status: 'scheduled',
        }),
        createTestShift({
          id: '2',
          employee_id: null as any,
          role_tag: Role.Employee,
          status: 'scheduled',
        }),
      ];

      // Mock bid counts
      const mockCounts = {
        '1': 3,
        '2': 1,
      };

      // Mock bidder's bids
      const mockMyBidIds = ['1'];

      (bidRepository.fetchAvailableShifts as jest.Mock).mockResolvedValue(
        mockShifts,
      );
      (bidRepository.fetchBidCountsForShiftIds as jest.Mock).mockResolvedValue(
        mockCounts,
      );
      (bidRepository.fetchMyBidShiftIds as jest.Mock).mockResolvedValue(
        mockMyBidIds,
      );

      const result = await BidService.getAvailableBids(
        companyId,
        role,
        bidderId,
      );

      expect(result).toHaveLength(2);
      expect(result[0]).toEqual({
        ...mockShifts[0],
        bid_count: 3,
        hasBid: true,
      });
      expect(result[1]).toEqual({
        ...mockShifts[1],
        bid_count: 1,
        hasBid: false,
      });

      expect(bidRepository.fetchAvailableShifts).toHaveBeenCalledWith(
        companyId,
        role,
        true,
      );
      expect(bidRepository.fetchBidCountsForShiftIds).toHaveBeenCalledWith([
        '1',
        '2',
      ]);
      expect(bidRepository.fetchMyBidShiftIds).toHaveBeenCalledWith(
        companyId,
        bidderId,
      );
    });

    it('should handle shifts with no bids', async () => {
      const companyId = 'test-company-123';
      const role = Role.Employee;
      const bidderId = 'bidder-123';

      const mockShifts = [
        createTestShift({
          id: '1',
          employee_id: null as any,
          status: 'scheduled',
        }),
      ];

      (bidRepository.fetchAvailableShifts as jest.Mock).mockResolvedValue(
        mockShifts,
      );
      (bidRepository.fetchBidCountsForShiftIds as jest.Mock).mockResolvedValue(
        {},
      );
      (bidRepository.fetchMyBidShiftIds as jest.Mock).mockResolvedValue([]);

      const result = await BidService.getAvailableBids(
        companyId,
        role,
        bidderId,
      );

      expect(result).toHaveLength(1);
      expect(result[0].bid_count).toBe(0);
      expect(result[0].hasBid).toBe(false);
    });

    it('should return empty array when no shifts available', async () => {
      const companyId = 'test-company-123';
      const role = Role.Employee;
      const bidderId = 'bidder-123';

      (bidRepository.fetchAvailableShifts as jest.Mock).mockResolvedValue([]);
      (bidRepository.fetchBidCountsForShiftIds as jest.Mock).mockResolvedValue(
        {},
      );
      (bidRepository.fetchMyBidShiftIds as jest.Mock).mockResolvedValue([]);

      const result = await BidService.getAvailableBids(
        companyId,
        role,
        bidderId,
      );

      expect(result).toEqual([]);
    });
  });

  describe('getMyBids', () => {
    it('should return shifts with derived status for pending bids', async () => {
      const companyId = 'test-company-123';
      const bidderId = 'bidder-123';

      const mockShiftIds = [1, 2];
      const mockShifts = [
        createTestShift({
          id: '1',
          employee_id: null as any,
          status: 'scheduled',
        }),
        createTestShift({
          id: '2',
          employee_id: null as any,
          status: 'scheduled',
        }),
      ];

      const mockCounts = {
        1: 3,
        2: 5,
      };

      (bidRepository.fetchMyBidShiftIds as jest.Mock).mockResolvedValue(
        mockShiftIds,
      );
      (bidRepository.fetchShiftsByIds as jest.Mock).mockResolvedValue(
        mockShifts,
      );
      (bidRepository.fetchBidCountsForShiftIds as jest.Mock).mockResolvedValue(
        mockCounts,
      );

      const result = await BidService.getMyBids(companyId, bidderId);

      expect(result).toHaveLength(2);
      expect(result[0]).toMatchObject({
        id: '1',
        bid_count: 3,
        derivedStatus: 'pending',
      });
      expect(result[1]).toMatchObject({
        id: '2',
        bid_count: 5,
        derivedStatus: 'pending',
      });
    });

    it('should return shifts with derived status "accepted" for won bids', async () => {
      const companyId = 'test-company-123';
      const bidderId = 'bidder-123';

      const mockShiftIds = [1];
      const mockShifts = [
        createTestShift({
          id: '1',
          employee_id: 'bidder-123', // This bidder won the shift
          status: 'scheduled',
        }),
      ];

      const mockCounts = { 1: 2 };

      (bidRepository.fetchMyBidShiftIds as jest.Mock).mockResolvedValue(
        mockShiftIds,
      );
      (bidRepository.fetchShiftsByIds as jest.Mock).mockResolvedValue(
        mockShifts,
      );
      (bidRepository.fetchBidCountsForShiftIds as jest.Mock).mockResolvedValue(
        mockCounts,
      );

      const result = await BidService.getMyBids(companyId, bidderId);

      expect(result).toHaveLength(1);
      expect(result[0].derivedStatus).toBe('accepted');
    });

    it('should return shifts with derived status "lost" for lost bids', async () => {
      const companyId = 'test-company-123';
      const bidderId = 'bidder-123';

      const mockShiftIds = [1];
      const mockShifts = [
        createTestShift({
          id: '1',
          employee_id: 'another-bidder', // Different bidder won
          status: 'scheduled',
        }),
      ];

      const mockCounts = { 1: 2 };

      (bidRepository.fetchMyBidShiftIds as jest.Mock).mockResolvedValue(
        mockShiftIds,
      );
      (bidRepository.fetchShiftsByIds as jest.Mock).mockResolvedValue(
        mockShifts,
      );
      (bidRepository.fetchBidCountsForShiftIds as jest.Mock).mockResolvedValue(
        mockCounts,
      );

      const result = await BidService.getMyBids(companyId, bidderId);

      expect(result).toHaveLength(1);
      expect(result[0].derivedStatus).toBe('lost');
    });

    it('should return empty array when user has no bids', async () => {
      const companyId = 'test-company-123';
      const bidderId = 'bidder-123';

      (bidRepository.fetchMyBidShiftIds as jest.Mock).mockResolvedValue([]);
      (bidRepository.fetchShiftsByIds as jest.Mock).mockResolvedValue([]);
      (bidRepository.fetchBidCountsForShiftIds as jest.Mock).mockResolvedValue(
        {},
      );

      const result = await BidService.getMyBids(companyId, bidderId);

      expect(result).toEqual([]);
    });
  });

  describe('placeBid', () => {
    it('should successfully place a bid on a compliant shift', async () => {
      const companyId = 'test-company-123';
      const shiftId = 1;
      const bidderId = 'bidder-123';
      const role = Role.Employee;

      const mockShift: Shift = createTestShift({
        id: '1',
        company_id: companyId,
        employee_id: null as any,
        role_tag: Role.Employee,
        time_start: '2025-11-15T09:00:00Z' as any,
        time_end: '2025-11-15T17:00:00Z' as any,
      });

      const mockExistingShifts: Shift[] = [];

      (shiftRepository.getShiftById as jest.Mock).mockResolvedValue(mockShift);
      (shiftRepository.getShiftsByEmployee as jest.Mock).mockResolvedValue(
        mockExistingShifts,
      );
      (bidRepository.insertBidIfNotExists as jest.Mock).mockResolvedValue({
        created: true,
      });

      // Mock compliance check
      jest.spyOn(ComplianceService, 'checkShiftCompliance').mockReturnValue({
        compliant: true,
        warnings: [],
      });

      const result = await BidService.placeBid(
        companyId,
        shiftId,
        bidderId,
        role,
      );

      expect(result).toBe('created');
      expect(shiftRepository.getShiftById).toHaveBeenCalledWith(shiftId);
      expect(shiftRepository.getShiftsByEmployee).toHaveBeenCalledWith(
        bidderId,
      );
      expect(ComplianceService.checkShiftCompliance).toHaveBeenCalledWith(
        mockExistingShifts,
        mockShift,
        testCompanySettings(companyId),
      );
      expect(bidRepository.insertBidIfNotExists).toHaveBeenCalledWith(
        companyId,
        shiftId,
        bidderId,
      );
    });

    it('should return "exists" when bid already exists', async () => {
      const companyId = 'test-company-123';
      const shiftId = 1;
      const bidderId = 'bidder-123';
      const role = Role.Employee;

      const mockShift: Shift = createTestShift({
        id: '1',
        company_id: companyId,
        employee_id: null as any,
        role_tag: Role.Employee,
      });

      (shiftRepository.getShiftById as jest.Mock).mockResolvedValue(mockShift);
      (shiftRepository.getShiftsByEmployee as jest.Mock).mockResolvedValue([]);
      (bidRepository.insertBidIfNotExists as jest.Mock).mockResolvedValue({
        created: false,
      });

      jest.spyOn(ComplianceService, 'checkShiftCompliance').mockReturnValue({
        compliant: true,
        warnings: [],
      });

      const result = await BidService.placeBid(
        companyId,
        shiftId,
        bidderId,
        role,
      );

      expect(result).toBe('exists');
    });

    it('should throw error when shift not found', async () => {
      const companyId = 'test-company-123';
      const shiftId = 999;
      const bidderId = 'bidder-123';
      const role = Role.Employee;

      (shiftRepository.getShiftById as jest.Mock).mockResolvedValue(null);

      await expect(
        BidService.placeBid(companyId, shiftId, bidderId, role),
      ).rejects.toThrow('Shift not found');
    });

    it('should throw error when shift belongs to different company', async () => {
      const companyId = 'test-company-123';
      const shiftId = 1;
      const bidderId = 'bidder-123';
      const role = Role.Employee;

      const mockShift: Shift = createTestShift({
        id: '1',
        company_id: 'different-company',
        employee_id: null as any,
      });

      (shiftRepository.getShiftById as jest.Mock).mockResolvedValue(mockShift);

      await expect(
        BidService.placeBid(companyId, shiftId, bidderId, role),
      ).rejects.toThrow('Shift not found');
    });

    it('should throw error when shift is no longer open', async () => {
      const companyId = 'test-company-123';
      const shiftId = 1;
      const bidderId = 'bidder-123';
      const role = Role.Employee;

      const mockShift: Shift = createTestShift({
        id: '1',
        company_id: companyId,
        employee_id: 'another-employee', // Already assigned
      });

      (shiftRepository.getShiftById as jest.Mock).mockResolvedValue(mockShift);

      await expect(
        BidService.placeBid(companyId, shiftId, bidderId, role),
      ).rejects.toThrow('Shift is no longer open');
    });

    it('should throw error when role does not match', async () => {
      const companyId = 'test-company-123';
      const shiftId = 1;
      const bidderId = 'bidder-123';
      const role = Role.Employee;

      const mockShift: Shift = createTestShift({
        id: '1',
        company_id: companyId,
        employee_id: null as any,
        role_tag: Role.Manager, // Requires manager role
      });

      (shiftRepository.getShiftById as jest.Mock).mockResolvedValue(mockShift);

      await expect(
        BidService.placeBid(companyId, shiftId, bidderId, role),
      ).rejects.toThrow('Role mismatch - cannot bid on this shift');
    });

    it('should throw error when compliance check fails', async () => {
      const companyId = 'test-company-123';
      const shiftId = 1;
      const bidderId = 'bidder-123';
      const role = Role.Employee;

      const mockShift: Shift = createTestShift({
        id: '1',
        company_id: companyId,
        employee_id: null as any,
        role_tag: Role.Employee,
        time_start: '2025-11-15T09:00:00Z' as any,
        time_end: '2025-11-15T20:00:00Z' as any, // 11-hour shift
      });

      const mockExistingShifts: Shift[] = [
        createTestShift({
          id: '2',
          time_start: '2025-11-15T20:00:00Z' as any,
          time_end: '2025-11-16T02:00:00Z' as any, // 6-hour shift same day
        }),
      ];

      (shiftRepository.getShiftById as jest.Mock).mockResolvedValue(mockShift);
      (shiftRepository.getShiftsByEmployee as jest.Mock).mockResolvedValue(
        mockExistingShifts,
      );

      // Mock compliance failure
      jest.spyOn(ComplianceService, 'checkShiftCompliance').mockReturnValue({
        compliant: false,
        warnings: [
          'Non-compliant: if new shift is added, daily cap will exceed 12 hrs.',
        ],
      });

      await expect(
        BidService.placeBid(companyId, shiftId, bidderId, role),
      ).rejects.toThrow(
        'Non-compliant: if new shift is added, daily cap will exceed 12 hrs.',
      );

      expect(bidRepository.insertBidIfNotExists).not.toHaveBeenCalled();
    });

    it('should handle multiple compliance warnings', async () => {
      const companyId = 'test-company-123';
      const shiftId = 1;
      const bidderId = 'bidder-123';
      const role = Role.Employee;

      const mockShift: Shift = createTestShift({
        id: '1',
        company_id: companyId,
        employee_id: null as any,
        role_tag: Role.Employee,
      });

      (shiftRepository.getShiftById as jest.Mock).mockResolvedValue(mockShift);
      (shiftRepository.getShiftsByEmployee as jest.Mock).mockResolvedValue([]);

      // Mock multiple compliance failures
      jest.spyOn(ComplianceService, 'checkShiftCompliance').mockReturnValue({
        compliant: false,
        warnings: [
          'Non-compliant: daily cap exceeded',
          'Non-compliant: insufficient rest period',
        ],
      });

      await expect(
        BidService.placeBid(companyId, shiftId, bidderId, role),
      ).rejects.toThrow(
        'Non-compliant: daily cap exceeded | Non-compliant: insufficient rest period',
      );
    });
  });

  describe('placeBulkBids', () => {
    it('should successfully place multiple bids', async () => {
      const companyId = 'test-company-123';
      const shiftIds = [1, 2, 3];
      const bidderId = 'bidder-123';
      const role = Role.Employee;

      // Mock all shifts as valid
      for (let i = 1; i <= 3; i++) {
        const mockShift = createTestShift({
          id: String(i),
          company_id: companyId,
          employee_id: null as any,
          role_tag: Role.Employee,
        });

        (shiftRepository.getShiftById as jest.Mock).mockResolvedValueOnce(
          mockShift,
        );
      }

      (shiftRepository.getShiftsByEmployee as jest.Mock).mockResolvedValue([]);
      (bidRepository.insertBidIfNotExists as jest.Mock).mockResolvedValue({
        created: true,
      });

      jest.spyOn(ComplianceService, 'checkShiftCompliance').mockReturnValue({
        compliant: true,
        warnings: [],
      });

      const results = await BidService.placeBulkBids(
        companyId,
        shiftIds,
        bidderId,
        role,
      );

      expect(results).toHaveLength(3);
      expect(results.every((r) => r.success)).toBe(true);
      expect(results[0]).toEqual({ shiftId: 1, success: true });
      expect(results[1]).toEqual({ shiftId: 2, success: true });
      expect(results[2]).toEqual({ shiftId: 3, success: true });
    });

    it('should handle partial success when some bids fail', async () => {
      const companyId = 'test-company-123';
      const shiftIds = [1, 2, 3];
      const bidderId = 'bidder-123';
      const role = Role.Employee;

      // Shift 1: success
      (shiftRepository.getShiftById as jest.Mock).mockResolvedValueOnce(
        createTestShift({
          id: '1',
          company_id: companyId,
          employee_id: null as any,
          role_tag: Role.Employee,
        }),
      );

      // Shift 2: not found
      (shiftRepository.getShiftById as jest.Mock).mockResolvedValueOnce(null);

      // Shift 3: already assigned
      (shiftRepository.getShiftById as jest.Mock).mockResolvedValueOnce(
        createTestShift({
          id: '3',
          company_id: companyId,
          employee_id: 'another-employee',
          role_tag: Role.Employee,
        }),
      );

      (shiftRepository.getShiftsByEmployee as jest.Mock).mockResolvedValue([]);
      (bidRepository.insertBidIfNotExists as jest.Mock).mockResolvedValue({
        created: true,
      });

      jest.spyOn(ComplianceService, 'checkShiftCompliance').mockReturnValue({
        compliant: true,
        warnings: [],
      });

      const results = await BidService.placeBulkBids(
        companyId,
        shiftIds,
        bidderId,
        role,
      );

      expect(results).toHaveLength(3);
      expect(results[0]).toEqual({ shiftId: 1, success: true });
      expect(results[1]).toEqual({
        shiftId: 2,
        success: false,
        error: 'Shift not found',
      });
      expect(results[2]).toEqual({
        shiftId: 3,
        success: false,
        error: 'Shift is no longer open',
      });
    });

    it('should continue processing bids after encountering an error', async () => {
      const companyId = 'test-company-123';
      const shiftIds = [1, 2];
      const bidderId = 'bidder-123';
      const role = Role.Employee;

      // Shift 1: compliance failure
      (shiftRepository.getShiftById as jest.Mock).mockResolvedValueOnce(
        createTestShift({
          id: '1',
          company_id: companyId,
          employee_id: null as any,
          role_tag: Role.Employee,
        }),
      );

      // Shift 2: success
      (shiftRepository.getShiftById as jest.Mock).mockResolvedValueOnce(
        createTestShift({
          id: '2',
          company_id: companyId,
          employee_id: null as any,
          role_tag: Role.Employee,
        }),
      );

      (shiftRepository.getShiftsByEmployee as jest.Mock).mockResolvedValue([]);
      (bidRepository.insertBidIfNotExists as jest.Mock).mockResolvedValue({
        created: true,
      });

      // First call fails compliance, second passes
      jest
        .spyOn(ComplianceService, 'checkShiftCompliance')
        .mockReturnValueOnce({
          compliant: false,
          warnings: ['Daily cap exceeded'],
        })
        .mockReturnValueOnce({
          compliant: true,
          warnings: [],
        });

      const results = await BidService.placeBulkBids(
        companyId,
        shiftIds,
        bidderId,
        role,
      );

      expect(results).toHaveLength(2);
      expect(results[0]).toEqual({
        shiftId: 1,
        success: false,
        error: 'Daily cap exceeded',
      });
      expect(results[1]).toEqual({ shiftId: 2, success: true });
    });

    it('should handle role mismatches in bulk bids', async () => {
      const companyId = 'test-company-123';
      const shiftIds = [1, 2];
      const bidderId = 'bidder-123';
      const role = Role.Employee;

      // Shift 1: Employee role (matches)
      (shiftRepository.getShiftById as jest.Mock).mockResolvedValueOnce(
        createTestShift({
          id: '1',
          company_id: companyId,
          employee_id: null as any,
          role_tag: Role.Employee,
        }),
      );

      // Shift 2: Manager role (doesn't match)
      (shiftRepository.getShiftById as jest.Mock).mockResolvedValueOnce(
        createTestShift({
          id: '2',
          company_id: companyId,
          employee_id: null as any,
          role_tag: Role.Manager,
        }),
      );

      (shiftRepository.getShiftsByEmployee as jest.Mock).mockResolvedValue([]);
      (bidRepository.insertBidIfNotExists as jest.Mock).mockResolvedValue({
        created: true,
      });

      jest.spyOn(ComplianceService, 'checkShiftCompliance').mockReturnValue({
        compliant: true,
        warnings: [],
      });

      const results = await BidService.placeBulkBids(
        companyId,
        shiftIds,
        bidderId,
        role,
      );

      expect(results).toHaveLength(2);
      expect(results[0]).toEqual({ shiftId: 1, success: true });
      expect(results[1]).toEqual({
        shiftId: 2,
        success: false,
        error: 'Role mismatch - cannot bid on this shift',
      });
    });

    it('should return empty array for empty shift list', async () => {
      const companyId = 'test-company-123';
      const shiftIds: number[] = [];
      const bidderId = 'bidder-123';
      const role = Role.Employee;

      const results = await BidService.placeBulkBids(
        companyId,
        shiftIds,
        bidderId,
        role,
      );

      expect(results).toEqual([]);
    });
  });

  describe('withdrawBid', () => {
    it('should successfully withdraw a bid', async () => {
      const shiftId = 1;
      const bidderId = 'bidder-123';

      (bidRepository.deleteBid as jest.Mock).mockResolvedValue(undefined);

      await BidService.withdrawBid(shiftId, bidderId);

      expect(bidRepository.deleteBid).toHaveBeenCalledWith(shiftId, bidderId);
    });

    it('should handle repository errors when withdrawing bid', async () => {
      const shiftId = 1;
      const bidderId = 'bidder-123';

      const error = new Error('Database error');
      (bidRepository.deleteBid as jest.Mock).mockRejectedValue(error);

      await expect(BidService.withdrawBid(shiftId, bidderId)).rejects.toThrow(
        'Database error',
      );
    });
  });

  describe('bulk withdraw (frontend)', () => {
    it('should successfully withdraw multiple bids individually', async () => {
      const shiftIds = [1, 2, 3];
      const bidderId = 'bidder-123';

      (bidRepository.deleteBid as jest.Mock).mockResolvedValue(undefined);

      // Simulate frontend bulk withdraw by calling withdrawBid for each shift
      const results = await Promise.allSettled(
        shiftIds.map((shiftId) => BidService.withdrawBid(shiftId, bidderId)),
      );

      expect(results).toHaveLength(3);
      expect(results.every((r) => r.status === 'fulfilled')).toBe(true);
      expect(bidRepository.deleteBid).toHaveBeenCalledTimes(3);
      expect(bidRepository.deleteBid).toHaveBeenCalledWith(1, bidderId);
      expect(bidRepository.deleteBid).toHaveBeenCalledWith(2, bidderId);
      expect(bidRepository.deleteBid).toHaveBeenCalledWith(3, bidderId);
    });

    it('should handle partial failures when withdrawing multiple bids', async () => {
      const shiftIds = [1, 2, 3];
      const bidderId = 'bidder-123';

      // Shift 1: success
      (bidRepository.deleteBid as jest.Mock).mockResolvedValueOnce(undefined);
      // Shift 2: failure
      (bidRepository.deleteBid as jest.Mock).mockRejectedValueOnce(
        new Error('Bid not found'),
      );
      // Shift 3: success
      (bidRepository.deleteBid as jest.Mock).mockResolvedValueOnce(undefined);

      const results = await Promise.allSettled(
        shiftIds.map((shiftId) => BidService.withdrawBid(shiftId, bidderId)),
      );

      expect(results).toHaveLength(3);
      expect(results[0].status).toBe('fulfilled');
      expect(results[1].status).toBe('rejected');
      expect(results[2].status).toBe('fulfilled');

      if (results[1].status === 'rejected') {
        expect(results[1].reason).toEqual(new Error('Bid not found'));
      }
    });

    it('should continue processing remaining withdrawals after encountering an error', async () => {
      const shiftIds = [1, 2];
      const bidderId = 'bidder-123';

      // First withdrawal fails, second succeeds
      (bidRepository.deleteBid as jest.Mock)
        .mockRejectedValueOnce(new Error('Database error'))
        .mockResolvedValueOnce(undefined);

      const results = await Promise.allSettled(
        shiftIds.map((shiftId) => BidService.withdrawBid(shiftId, bidderId)),
      );

      expect(results).toHaveLength(2);
      expect(results[0].status).toBe('rejected');
      expect(results[1].status).toBe('fulfilled');
      expect(bidRepository.deleteBid).toHaveBeenCalledTimes(2);
    });
  });

  describe('getBiddersForShift', () => {
    it('should return list of bidder IDs for a shift', async () => {
      const companyId = 'test-company-123';
      const shiftId = 1;
      const mockBidderIds = ['bidder-1', 'bidder-2', 'bidder-3'];

      (bidRepository.fetchBidderIdsForShift as jest.Mock).mockResolvedValue(
        mockBidderIds,
      );

      const result = await BidService.getBiddersForShift(companyId, shiftId);

      expect(result).toEqual(mockBidderIds);
      expect(bidRepository.fetchBidderIdsForShift).toHaveBeenCalledWith(
        companyId,
        shiftId,
      );
    });

    it('should return empty array when no bidders exist', async () => {
      const companyId = 'test-company-123';
      const shiftId = 1;

      (bidRepository.fetchBidderIdsForShift as jest.Mock).mockResolvedValue([]);

      const result = await BidService.getBiddersForShift(companyId, shiftId);

      expect(result).toEqual([]);
    });

    it('should handle repository errors', async () => {
      const companyId = 'test-company-123';
      const shiftId = 1;

      const error = new Error('Database error');
      (bidRepository.fetchBidderIdsForShift as jest.Mock).mockRejectedValue(
        error,
      );

      await expect(
        BidService.getBiddersForShift(companyId, shiftId),
      ).rejects.toThrow('Database error');
    });
  });
});
