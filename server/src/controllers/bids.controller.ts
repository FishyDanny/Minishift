import { Response } from 'express';
import { AuthRequest } from '../types/auth-request';
import { BidService } from '../services/bid.service';

export const getAvailable = async (req: AuthRequest, res: Response) => {
	try {
		const user = req.user!;
		const data = await BidService.getAvailableBids(
			user.company_id,
			String(user.role),
			user.id,
		);
		res.status(200).json({ success: true, data, count: data.length });
	} catch (e) {
		res.status(500).json({ success: false, error: (e as Error).message });
	}
};

export const getMine = async (req: AuthRequest, res: Response) => {
	try {
		const user = req.user!;
		const data = await BidService.getMyBids(user.company_id, user.id);
		res.status(200).json({ success: true, data, count: data.length });
	} catch (e) {
		res.status(500).json({ success: false, error: (e as Error).message });
	}
};

export const postBid = async (req: AuthRequest, res: Response) => {
	try {
		const user = req.user!;
		const { shiftId } = req.body as { shiftId?: number };
		if (!shiftId) return res.status(400).json({ error: 'shiftId is required' });

		try {
			const result = await BidService.placeBid(
				user.company_id,
				Number(shiftId),
				user.id,
				String(user.role),
			);
			if (result === 'created') return res.status(201).json({ success: true });
			return res.status(200).json({ success: true });
		} catch (err) {
			const status = (err as any).status || 500;
			const body: any = { success: false, error: (err as Error).message };
			if ((err as any).details) body.details = (err as any).details;
			return res.status(status).json(body);
		}
	} catch (e) {
		res.status(500).json({ success: false, error: (e as Error).message });
	}
};

export const deleteBid = async (req: AuthRequest, res: Response) => {
	try {
		const user = req.user!;
		const shiftId = Number(req.params.shiftId);
		if (!shiftId) return res.status(400).json({ error: 'shiftId is required' });
		await BidService.withdrawBid(shiftId, user.id);
		res.status(204).send();
	} catch (e) {
		res.status(500).json({ success: false, error: (e as Error).message });
	}
};
