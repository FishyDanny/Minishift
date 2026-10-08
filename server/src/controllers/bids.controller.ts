import { Response } from 'express';
import { AuthRequest } from '../types/auth-request';
import { BidService } from '../services/bid.service';
import { auditActorOf } from '../utils/audit-actor';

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
        auditActorOf(req),
      );
      if (result === 'created') return res.status(201).json({ success: true });
      return res.status(200).json({ success: true });
    } catch (err: unknown) {
      return res.status(500).json({
        error: 'Failed to post bid',
        details: (err as Error).message,
      });
    }
  } catch (e) {
    res.status(500).json({ success: false, error: (e as Error).message });
  }
};

export const postBulkBids = async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;
    const { shiftIds } = req.body as { shiftIds?: number[] };

    if (!shiftIds || !Array.isArray(shiftIds) || shiftIds.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'shiftIds array is required and must not be empty',
      });
    }

    // Process all bids
    const results = await BidService.placeBulkBids(
      user.company_id,
      shiftIds,
      user.id,
      String(user.role),
      auditActorOf(req),
    );

    // Count successes and failures
    const successful = results.filter((r) => r.success).length;
    const failed = results.filter((r) => !r.success).length;

    return res.status(200).json({
      success: true,
      summary: {
        total: shiftIds.length,
        successful,
        failed,
      },
      results,
    });
  } catch (e) {
    res.status(500).json({ success: false, error: (e as Error).message });
  }
};

export const deleteBid = async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;
    const shiftId = Number(req.params.shiftId);
    if (!shiftId) return res.status(400).json({ error: 'shiftId is required' });
    await BidService.withdrawBid(shiftId, user.id, {
      companyId: user.company_id,
      actor: auditActorOf(req),
    });
    res.status(204).send();
  } catch (e) {
    res.status(500).json({ success: false, error: (e as Error).message });
  }
};

export const getBiddersForShift = async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;
    const shiftId = Number(req.params.shiftId);
    if (!shiftId)
      return res
        .status(400)
        .json({ success: false, error: 'shiftId is required' });

    const bidders = await BidService.getBiddersForShift(
      user.company_id,
      shiftId,
    );
    return res
      .status(200)
      .json({ success: true, data: bidders, count: bidders.length });
  } catch (e) {
    res.status(500).json({ success: false, error: (e as Error).message });
  }
};
