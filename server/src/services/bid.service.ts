import {
	deleteBid as repoDeleteBid,
	fetchAvailableShifts,
	fetchBidCountsForShiftIds,
	fetchMyBidShiftIds,
	fetchShiftsByIds,
	insertBidIfNotExists,
	ShiftWithCount,
} from '../data-access/bid.repository';
import { getShiftById, getShiftsByEmployee } from '../data-access/shift.repository';
import { ComplianceService } from './compliance.service';

export class BidService {
	static async getAvailableBids(companyId: string, role: string, bidderId: string) {
		const shifts = await fetchAvailableShifts(companyId, role, true);
		const ids = shifts.map((s) => s.id);
		const counts = await fetchBidCountsForShiftIds(ids);
		const myBidIds = await fetchMyBidShiftIds(companyId, bidderId);
		const myBidsSet = new Set(myBidIds);

		const withCounts: (ShiftWithCount & { hasBid: boolean })[] = shifts.map((s) => ({
			...(s as any),
			bid_count: counts[s.id] ?? 0,
			hasBid: myBidsSet.has(s.id),
		}));

		return withCounts;
	}

	static async getMyBids(companyId: string, bidderId: string) {
		const myIds = await fetchMyBidShiftIds(companyId, bidderId);
		const shifts = await fetchShiftsByIds(companyId, myIds);
		const counts = await fetchBidCountsForShiftIds(shifts.map((s) => s.id));

		const items = shifts.map((s) => {
			const derivedStatus = !s.employee_id
				? 'pending'
				: s.employee_id === bidderId
				? 'accepted'
				: 'lost';

			return {
				...(s as any),
				bid_count: counts[s.id] ?? 0,
				derivedStatus,
			};
		});

		return items;
	}

	static async placeBid(companyId: string, shiftId: number, bidderId: string, role: string) {
		// validate shift exists and same company
		const shift = await getShiftById(shiftId);
		if (!shift || shift.company_id !== companyId) {
			const err: any = new Error('Shift not found');
			err.status = 404;
			throw err;
		}

		// check if shift open
		if (shift.employee_id) {
			const err: any = new Error('Shift is no longer open');
			err.status = 409;
			throw err;
		}

		// role compatibility
		if (String(shift.role_tag) !== String(role)) {
			const err: any = new Error('Role mismatch');
			err.status = 400;
			throw err;
		}

		// compliance check
		const existing = await getShiftsByEmployee(bidderId);
		const compliance = ComplianceService.checkShiftCompliance(existing as any, shift as any);
		if (!compliance.compliant) {
			const err: any = new Error(
				compliance.warnings.join(' | ') || 'Compliance check failed',
			);
			err.status = 400;
			err.details = compliance.warnings;
			throw err;
		}

		const { created } = await insertBidIfNotExists(companyId, shiftId, bidderId);
		return created ? 'created' : 'exists';
	}

	static async withdrawBid(shiftId: number, bidderId: string) {
		await repoDeleteBid(shiftId, bidderId);
	}
}
