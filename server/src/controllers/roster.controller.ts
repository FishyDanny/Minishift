import { Request, Response } from 'express';
import { RosterService } from '../services/roster.service';

export async function getMyRoster(req: Request, res: Response) {
  const { date, companyId } = req.query;

  try {
    const roster = await RosterService.getRoster(
      date as string,
      companyId as string,
    );
    res.status(200).json({ success: true, data: roster });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
}

export async function getMyRosterFromId(req: Request, res: Response) {
  const { id } = req.query;

  try {
    const roster = await RosterService.getRosterFromId(id as string);
    res.status(200).json({ success: true, data: roster });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
}

export async function createNewRoster(req: Request, res: Response) {
  const { date, rosterName, shifts, assigned, companyId, createdBy } = req.body;

  try {
    const newRoster = await RosterService.createRoster(
      date as string,
      rosterName as string,
      shifts as number[],
      companyId as string,
      createdBy as string,
      assigned as number,
    );
    res.status(200).json({ success: true, data: newRoster });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
}

export async function updateRoster(req: Request, res: Response) {
  const { shiftId, rosterId } = req.body;

  try {
    const changeRoster = await RosterService.updateRoster(
      shiftId as number,
      rosterId as number,
    );
    res.status(200).json({ success: true, data: changeRoster });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
}

export async function deleteRoster(req: Request, res: Response) {
  const { id } = req.query;

  try {
    await RosterService.deleteRoster(id as string);
    res.status(200).json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
}
