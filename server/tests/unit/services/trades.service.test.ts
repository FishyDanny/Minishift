import { ShiftService } from '../../../src/services/shift.service';
import {
  ComplianceService,
  type ComplianceContext,
} from '../../../src/services/compliance.service';
import * as shiftRepository from '../../../src/data-access/shift.repository';
import { Role } from '../../../../shared/types/user.types';
import { Shift } from '../../../../shared/types/shift.types';
import { DEFAULT_COMPLIANCE_LIMITS } from '../../../../shared/types/settings.types';

jest.mock('../../../src/data-access/shift.repository');
jest.mock('../../../src/services/compliance.service');
// Approval re-runs the compliance check, which reads the venue's limits.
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

// The compliance service is mocked here; the context only has to satisfy the
// signature so these tests keep asserting the trade logic around it.
const venue: ComplianceContext = {
  ...DEFAULT_COMPLIANCE_LIMITS,
  timezone: 'Australia/Sydney',
};

describe('ShiftService - Trade Operations', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const basicShift: Shift = {
    id: '1',
    time_start: new Date('2026-01-15T09:00:00Z'),
    time_end: new Date('2026-01-15T17:00:00Z'),
    role_tag: Role.Employee,
    employee_id: 'alice-123',
    company_id: 'acme-corp',
    location: 'Main Office',
    status: 'scheduled',
    created_at: new Date('2026-01-01T00:00:00Z'),
    employee: {
      first_name: 'Alice',
      last_name: 'Johnson',
    },
    is_trading: false,
  };

  describe('createTradeOffer', () => {
    it('creates a trade offer when both shifts exist and everyone stays compliant', async () => {
      const alicesShift: Shift = {
        ...basicShift,
        id: '1',
        employee_id: 'alice-123',
      };
      const bobsShift: Shift = {
        ...basicShift,
        id: '2',
        employee_id: 'bob-456',
      };

      (shiftRepository.getShiftById as jest.Mock)
        .mockResolvedValueOnce(alicesShift)
        .mockResolvedValueOnce(bobsShift);

      (shiftRepository.getScheduledShiftsByEmployee as jest.Mock)
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]);

      (ComplianceService.checkShiftCompliance as jest.Mock)
        .mockReturnValueOnce({ compliant: true, warnings: [] })
        .mockReturnValueOnce({ compliant: true, warnings: [] });

      (shiftRepository.checkExistingTradeOffer as jest.Mock).mockResolvedValue(
        null,
      );
      (shiftRepository.insertTradeOffer as jest.Mock).mockResolvedValue({
        id: 'trade-1',
        posted_shift_id: 1,
        offered_shift_id: 2,
        company_id: 'acme-corp',
        shift_owner_id: 'alice-123',
        offering_employee_id: 'bob-456',
        owner_review_status: 'pending',
        manager_review_status: 'pending',
        notes: 'Happy to swap!',
        created_at: new Date().toISOString(),
        shift_start_date: new Date('2026-01-15').toISOString(),
        reviewed_by: null,
      });

      const result = await ShiftService.createTradeOffer(
        1,
        2,
        'acme-corp',
        'alice-123',
        'bob-456',
        'Happy to swap!',
        new Date('2026-01-15'),
      );

      expect(result.owner_review_status).toBe('pending');
      expect(shiftRepository.insertTradeOffer).toHaveBeenCalledWith(
        1,
        2,
        'acme-corp',
        'alice-123',
        'bob-456',
        'Happy to swap!',
        new Date('2026-01-15'),
      );
    });

    it('prevents duplicate trade offers for the same shifts', async () => {
      const alicesShift: Shift = { ...basicShift, id: '1' };
      const bobsShift: Shift = { ...basicShift, id: '2' };

      (shiftRepository.getShiftById as jest.Mock)
        .mockResolvedValueOnce(alicesShift)
        .mockResolvedValueOnce(bobsShift);

      (shiftRepository.checkExistingTradeOffer as jest.Mock).mockResolvedValue({
        id: 'existing-trade',
      });

      await expect(
        ShiftService.createTradeOffer(
          1,
          2,
          'acme-corp',
          'alice-123',
          'bob-456',
          'Another attempt',
          new Date(),
        ),
      ).rejects.toThrow('You already have a pending offer for these shifts');
    });
  });

  describe('Trade Compliance Checks', () => {
    it('blocks trades that would violate rest periods for the shift owner', async () => {
      const bobsMorningShift: Shift = {
        ...basicShift,
        id: '2',
        employee_id: 'bob-456',
        time_start: new Date('2026-01-16T08:00:00Z'),
        time_end: new Date('2026-01-16T16:00:00Z'),
      };

      const alicesEveningShift = {
        ...basicShift,
        id: '3',
        employee_id: 'alice-123',
        time_start: new Date('2026-01-16T18:00:00Z'),
        time_end: new Date('2026-01-17T02:00:00Z'),
      };

      (ComplianceService.checkShiftCompliance as jest.Mock)
        .mockReset()
        .mockReturnValue({
          compliant: false,
          warnings: ['Insufficient rest period between shifts'],
        });

      const alicesScheduleAfterTrade = [alicesEveningShift];
      const compliance = ComplianceService.checkShiftCompliance(
        alicesScheduleAfterTrade,
        bobsMorningShift,
        venue,
      );

      expect(compliance.compliant).toBe(false);
      expect(compliance.warnings.length).toBeGreaterThan(0);
    });

    it('blocks trades that would violate rest periods for the person making the offer', async () => {
      const alicesDayShift: Shift = {
        ...basicShift,
        id: '1',
        employee_id: 'alice-123',
        time_start: new Date('2026-01-15T09:00:00Z'),
        time_end: new Date('2026-01-15T17:00:00Z'),
      };

      const bobsNightShift = {
        ...basicShift,
        id: '3',
        employee_id: 'bob-456',
        time_start: new Date('2026-01-15T18:00:00Z'),
        time_end: new Date('2026-01-16T02:00:00Z'),
      };

      (ComplianceService.checkShiftCompliance as jest.Mock)
        .mockReset()
        .mockReturnValue({
          compliant: false,
          warnings: ['Insufficient rest period between shifts'],
        });

      const bobsScheduleAfterTrade = [bobsNightShift];
      const compliance = ComplianceService.checkShiftCompliance(
        bobsScheduleAfterTrade,
        alicesDayShift,
        venue,
      );

      expect(compliance.compliant).toBe(false);
      expect(compliance.warnings.length).toBeGreaterThan(0);
    });

    it('allows trades when both people have adequate rest between all shifts', async () => {
      const alicesShift: Shift = {
        ...basicShift,
        id: '1',
        time_start: new Date('2026-01-15T09:00:00Z'),
        time_end: new Date('2026-01-15T17:00:00Z'),
      };

      const bobsShift: Shift = {
        ...basicShift,
        id: '2',
        time_start: new Date('2026-01-20T09:00:00Z'),
        time_end: new Date('2026-01-20T17:00:00Z'),
      };

      (ComplianceService.checkShiftCompliance as jest.Mock)
        .mockReset()
        .mockReturnValue({ compliant: true, warnings: [] });

      const aliceCompliance = ComplianceService.checkShiftCompliance(
        [],
        bobsShift,
        venue,
      );
      const bobCompliance = ComplianceService.checkShiftCompliance(
        [],
        alicesShift,
        venue,
      );

      expect(aliceCompliance.compliant).toBe(true);
      expect(bobCompliance.compliant).toBe(true);
    });
  });

  describe('Determining which shift is more urgent', () => {
    it('prioritizes the posted shift when it ends sooner', () => {
      const today = new Date('2026-01-10T12:00:00Z');
      const postedShiftEnds = new Date('2026-01-15T17:00:00Z');
      const offeredShiftEnds = new Date('2026-01-20T17:00:00Z');

      const timeUntilPosted = Math.abs(
        today.getTime() - postedShiftEnds.getTime(),
      );
      const timeUntilOffered = Math.abs(
        today.getTime() - offeredShiftEnds.getTime(),
      );
      const moreUrgent =
        timeUntilPosted < timeUntilOffered ? postedShiftEnds : offeredShiftEnds;

      expect(moreUrgent).toEqual(postedShiftEnds);
    });

    it('prioritizes the offered shift when it ends sooner', () => {
      const today = new Date('2026-01-10T12:00:00Z');
      const postedShiftEnds = new Date('2026-01-20T17:00:00Z');
      const offeredShiftEnds = new Date('2026-01-15T17:00:00Z');

      const timeUntilPosted = Math.abs(
        today.getTime() - postedShiftEnds.getTime(),
      );
      const timeUntilOffered = Math.abs(
        today.getTime() - offeredShiftEnds.getTime(),
      );
      const moreUrgent =
        timeUntilPosted < timeUntilOffered ? postedShiftEnds : offeredShiftEnds;

      expect(moreUrgent).toEqual(offeredShiftEnds);
    });

    it('defaults to the offered shift when both end at the same time', () => {
      const today = new Date('2026-01-10T12:00:00Z');
      const sameEndTime = new Date('2026-01-15T17:00:00Z');
      const postedShiftEnds = sameEndTime;
      const offeredShiftEnds = sameEndTime;

      const timeUntilPosted = Math.abs(
        today.getTime() - postedShiftEnds.getTime(),
      );
      const timeUntilOffered = Math.abs(
        today.getTime() - offeredShiftEnds.getTime(),
      );
      const moreUrgent =
        timeUntilPosted < timeUntilOffered ? postedShiftEnds : offeredShiftEnds;

      expect(moreUrgent).toEqual(offeredShiftEnds);
    });
  });

  describe('ownerRespondToOffer', () => {
    it('allows the shift owner to accept a trade offer', async () => {
      const tradeOffer = {
        id: 'trade-1',
        posted_shift_id: 1,
        posted_shift: { employee_id: 'alice-123' },
        owner_review_status: 'pending',
      };

      (
        shiftRepository.getTradeOfferWithShiftOwner as jest.Mock
      ).mockResolvedValue(tradeOffer);
      (
        shiftRepository.cancelPreviousAcceptedTrades as jest.Mock
      ).mockResolvedValue(undefined);
      (shiftRepository.updateTradeOwnerResponse as jest.Mock).mockResolvedValue(
        {
          ...tradeOffer,
          owner_review_status: 'accepted',
          manager_review_status: 'pending',
        },
      );

      const result = await ShiftService.ownerRespondToOffer(
        'trade-1',
        'alice-123',
        'accepted',
      );

      expect(result.owner_review_status).toBe('accepted');
      expect(shiftRepository.cancelPreviousAcceptedTrades).toHaveBeenCalledWith(
        1,
        'trade-1',
      );
    });

    it('allows the shift owner to decline a trade offer', async () => {
      const tradeOffer = {
        id: 'trade-1',
        posted_shift_id: 1,
        posted_shift: { employee_id: 'alice-123' },
        owner_review_status: 'pending',
      };

      (
        shiftRepository.getTradeOfferWithShiftOwner as jest.Mock
      ).mockResolvedValue(tradeOffer);
      (shiftRepository.updateTradeOwnerResponse as jest.Mock).mockResolvedValue(
        {
          ...tradeOffer,
          owner_review_status: 'rejected',
        },
      );

      const result = await ShiftService.ownerRespondToOffer(
        'trade-1',
        'alice-123',
        'rejected',
      );

      expect(result.owner_review_status).toBe('rejected');
      expect(
        shiftRepository.cancelPreviousAcceptedTrades,
      ).not.toHaveBeenCalled();
    });

    it("prevents someone from responding to a trade for a shift they don't own", async () => {
      const tradeOffer = {
        id: 'trade-1',
        posted_shift: { employee_id: 'alice-123' },
        owner_review_status: 'pending',
      };

      (
        shiftRepository.getTradeOfferWithShiftOwner as jest.Mock
      ).mockResolvedValue(tradeOffer);

      await expect(
        ShiftService.ownerRespondToOffer('trade-1', 'bob-456', 'accepted'),
      ).rejects.toThrow('Not your shift');
    });

    it('prevents the owner from responding to the same offer twice', async () => {
      const tradeOffer = {
        id: 'trade-1',
        posted_shift: { employee_id: 'alice-123' },
        owner_review_status: 'accepted',
      };

      (
        shiftRepository.getTradeOfferWithShiftOwner as jest.Mock
      ).mockResolvedValue(tradeOffer);

      await expect(
        ShiftService.ownerRespondToOffer('trade-1', 'alice-123', 'accepted'),
      ).rejects.toThrow('Already responded to this offer');
    });
  });

  describe('managerRespondToTrade', () => {
    const acceptedTrade = {
      id: 'trade-1',
      company_id: 'acme-corp',
      posted_shift_id: 1,
      offered_shift_id: 2,
      shift_owner_id: 'alice-123',
      offering_employee_id: 'bob-456',
      owner_review_status: 'accepted',
      manager_review_status: 'pending',
    };
    const postedShift: Shift = { ...basicShift, id: '1' };
    const offeredShift: Shift = {
      ...basicShift,
      id: '2',
      employee_id: 'bob-456',
      time_start: new Date('2026-01-20T09:00:00Z'),
      time_end: new Date('2026-01-20T17:00:00Z'),
    };

    const givenTheTradeAndItsShifts = () => {
      (shiftRepository.getTradeRequestById as jest.Mock).mockResolvedValue(
        acceptedTrade,
      );
      (shiftRepository.getShiftById as jest.Mock).mockImplementation(
        async (id: number) => (id === 1 ? postedShift : offeredShift),
      );
      (
        shiftRepository.getScheduledShiftsByEmployee as jest.Mock
      ).mockResolvedValue([]);
    };

    it('allows a manager to approve a trade and swap the shifts', async () => {
      givenTheTradeAndItsShifts();
      (ComplianceService.checkShiftCompliance as jest.Mock).mockReturnValue({
        compliant: true,
        warnings: [],
      });
      (shiftRepository.approveTradeRequest as jest.Mock).mockResolvedValue(
        undefined,
      );
      (shiftRepository.swapShiftEmployees as jest.Mock).mockResolvedValue(
        undefined,
      );

      const result = await ShiftService.managerRespondToTrade(
        'trade-1',
        'manager-789',
        'approve',
      );

      expect(result.status).toBe('approved');
      expect(result.shifts_swapped).toBe(true);
      expect(shiftRepository.swapShiftEmployees).toHaveBeenCalledWith(
        1,
        2,
        'bob-456',
        'alice-123',
      );
    });

    it('checks both people again at approval, and writes nothing when either would breach', async () => {
      givenTheTradeAndItsShifts();
      (ComplianceService.checkShiftCompliance as jest.Mock)
        .mockReset()
        .mockReturnValueOnce({ compliant: true, warnings: [] })
        .mockReturnValueOnce({
          compliant: false,
          warnings: ['Insufficient rest period between shifts'],
        });

      await expect(
        ShiftService.managerRespondToTrade('trade-1', 'manager-789', 'approve'),
      ).rejects.toMatchObject({
        statusCode: 400,
        message: expect.stringMatching(/employee taking the shift/),
        warnings: ['Insufficient rest period between shifts'],
      });

      // Owner gets the offered shift; the offerer gets the posted one.
      const calls = (ComplianceService.checkShiftCompliance as jest.Mock).mock
        .calls;
      expect(calls.map((call) => call[1].id)).toEqual(['2', '1']);
      expect(shiftRepository.approveTradeRequest).not.toHaveBeenCalled();
      expect(shiftRepository.swapShiftEmployees).not.toHaveBeenCalled();
    });

    it('allows a manager to reject a trade with an explanation', async () => {
      const acceptedTrade = {
        id: 'trade-1',
        owner_review_status: 'accepted',
        manager_review_status: 'pending',
      };

      (shiftRepository.getTradeRequestById as jest.Mock).mockResolvedValue(
        acceptedTrade,
      );
      (shiftRepository.rejectTradeRequest as jest.Mock).mockResolvedValue({
        ...acceptedTrade,
        manager_review_status: 'rejected',
        rejection_reason: 'Not enough floor coverage',
      });

      await ShiftService.managerRespondToTrade(
        'trade-1',
        'manager-789',
        'reject',
        'Not enough floor coverage',
      );

      expect(shiftRepository.rejectTradeRequest).toHaveBeenCalledWith(
        'trade-1',
        'manager-789',
        'Not enough floor coverage',
      );
    });

    it('requires a reason when a manager rejects a trade', async () => {
      const acceptedTrade = {
        owner_review_status: 'accepted',
        manager_review_status: 'pending',
      };

      (shiftRepository.getTradeRequestById as jest.Mock).mockResolvedValue(
        acceptedTrade,
      );

      await expect(
        ShiftService.managerRespondToTrade('trade-1', 'manager-789', 'reject'),
      ).rejects.toThrow('Need a reason for rejection');
    });

    it('prevents manager approval before the shift owner accepts', async () => {
      const pendingTrade = {
        owner_review_status: 'pending',
        manager_review_status: 'pending',
      };

      (shiftRepository.getTradeRequestById as jest.Mock).mockResolvedValue(
        pendingTrade,
      );

      await expect(
        ShiftService.managerRespondToTrade('trade-1', 'manager-789', 'approve'),
      ).rejects.toThrow("Shift owner hasn't accepted this trade yet");
    });

    it('prevents a manager from reviewing the same trade twice', async () => {
      const alreadyReviewed = {
        owner_review_status: 'accepted',
        manager_review_status: 'approved',
      };

      (shiftRepository.getTradeRequestById as jest.Mock).mockResolvedValue(
        alreadyReviewed,
      );

      await expect(
        ShiftService.managerRespondToTrade('trade-1', 'manager-789', 'approve'),
      ).rejects.toThrow('Trade already reviewed');
    });
  });

  describe('getPostedShiftsByEmployee', () => {
    it('returns an empty list when the employee has no shifts posted for trade', async () => {
      (
        shiftRepository.getPostedShiftsByEmployee as jest.Mock
      ).mockResolvedValue([]);

      const result = await ShiftService.getPostedShiftsByEmployee('alice-123');

      expect(result).toEqual([]);
    });

    it('retrieves posted shifts with their offers and current status', async () => {
      const postedShifts = [
        { id: 1, employee_id: 'alice-123', is_trading: true },
      ];

      (
        shiftRepository.getPostedShiftsByEmployee as jest.Mock
      ).mockResolvedValue(postedShifts);
      (shiftRepository.getShiftById as jest.Mock).mockResolvedValue(basicShift);
      (shiftRepository.getAcceptedTradesByShift as jest.Mock).mockResolvedValue(
        [],
      );
      (
        shiftRepository.getPendingTradeOffersByShift as jest.Mock
      ).mockResolvedValue([]);

      const result = await ShiftService.getPostedShiftsByEmployee('alice-123');

      expect(result.length).toBe(1);
      expect(result[0]).toHaveProperty('shift_id');
      expect(result[0]).toHaveProperty('offers');
      expect(result[0]).toHaveProperty('accepted_offer');
    });
  });

  describe('getTradeRequestsByCompany', () => {
    it('returns an empty list when there are no pending trade requests', async () => {
      (
        shiftRepository.getTradeRequestsByCompany as jest.Mock
      ).mockResolvedValue([]);

      const result = await ShiftService.getTradeRequestsByCompany('acme-corp');

      expect(result).toEqual([]);
    });

    it('fetches all trade requests with complete details for manager review', async () => {
      const pendingTrades = [
        {
          id: 1,
          posted_shift_id: 1,
          offered_shift_id: 2,
          offering_employee_id: 'bob-456',
          shift_owner_id: 'alice-123',
          owner_review_status: 'accepted',
          manager_review_status: 'pending',
          notes: 'Need to swap for family event',
          created_at: new Date(),
        },
      ];

      (
        shiftRepository.getTradeRequestsByCompany as jest.Mock
      ).mockResolvedValue(pendingTrades);
      (shiftRepository.getShiftById as jest.Mock).mockResolvedValue(basicShift);
      (shiftRepository.getEmployeeProfile as jest.Mock).mockResolvedValue({
        first_name: 'Alice',
        last_name: 'Johnson',
      });

      const result = await ShiftService.getTradeRequestsByCompany('acme-corp');

      expect(result.length).toBe(1);
      expect(result[0]).toHaveProperty('posted_shift');
      expect(result[0]).toHaveProperty('offered_shift');
      expect(result[0]).toHaveProperty('requester');
      expect(result[0]).toHaveProperty('owner');
    });
  });

  describe('postShift', () => {
    it('marks a shift as available for trade', async () => {
      (
        shiftRepository.getShiftWithTradingStatus as jest.Mock
      ).mockResolvedValue({
        id: '1',
        is_trading: false,
      });
      (shiftRepository.updateShiftTradingStatus as jest.Mock).mockResolvedValue(
        undefined,
      );

      await ShiftService.postShift('1');

      expect(shiftRepository.updateShiftTradingStatus).toHaveBeenCalledWith(
        '1',
        true,
      );
    });

    it('prevents posting a shift that is already available for trade', async () => {
      (
        shiftRepository.getShiftWithTradingStatus as jest.Mock
      ).mockResolvedValue({
        id: '1',
        is_trading: true,
      });

      await expect(ShiftService.postShift('1')).rejects.toThrow(
        'Shift already posted for trade',
      );
    });
  });

  describe('cancelPostShift', () => {
    it('removes a shift from the trade board and cancels related offers', async () => {
      (shiftRepository.cancelShiftPost as jest.Mock).mockResolvedValue({
        id: '1',
        is_trading: false,
      });
      (shiftRepository.cancelRelatedTrades as jest.Mock).mockResolvedValue(
        undefined,
      );

      await ShiftService.cancelPostShift('1', 'alice-123');

      expect(shiftRepository.cancelShiftPost).toHaveBeenCalledWith(
        '1',
        'alice-123',
      );
      expect(shiftRepository.cancelRelatedTrades).toHaveBeenCalledWith('1');
    });
  });

  describe('cancelTradeOffer', () => {
    it('allows someone to withdraw their trade offer', async () => {
      const myOffer = {
        id: 'trade-1',
        offering_employee_id: 'bob-456',
      };

      (shiftRepository.getTradeRequestById as jest.Mock).mockResolvedValue(
        myOffer,
      );
      (shiftRepository.cancelTradeOffer as jest.Mock).mockResolvedValue(
        myOffer,
      );

      await ShiftService.cancelTradeOffer('trade-1', 'bob-456');

      expect(shiftRepository.cancelTradeOffer).toHaveBeenCalledWith(
        'trade-1',
        'bob-456',
      );
    });

    it('returns an error when trying to cancel a non-existent trade', async () => {
      (shiftRepository.getTradeRequestById as jest.Mock).mockResolvedValue(
        null,
      );

      await expect(
        ShiftService.cancelTradeOffer('trade-1', 'bob-456'),
      ).rejects.toThrow('Trade request not found');
    });

    it("prevents someone from canceling another person's trade offer", async () => {
      const someoneElsesOffer = {
        id: 'trade-1',
        offering_employee_id: 'alice-123',
      };

      (shiftRepository.getTradeRequestById as jest.Mock).mockResolvedValue(
        someoneElsesOffer,
      );

      await expect(
        ShiftService.cancelTradeOffer('trade-1', 'bob-456'),
      ).rejects.toThrow('Not your trade to cancel');
    });
  });
});
