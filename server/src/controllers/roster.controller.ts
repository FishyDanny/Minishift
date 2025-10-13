import { Request, Response } from "express";
import { RosterService } from "../services/roster.service"


export async function getMyRoster(req: Request, res: Response) {
    const date = req.query.date; 

    try {
        const roster = await RosterService.getRoster(date as string);
        res.status(200).json({success: true, data: roster,});
    } catch (error) {
        res.status(500).json({success: false, error: (error as Error).message});
    }
}

export async function createNewRoster(req: Request, res: Response) {
    const { date, rosterName, shifts, assigned } = req.body;
    
    try {
        const newRoster = await RosterService.createRoster(date as string, rosterName as string, shifts as number[], assigned as number);
        res.status(200).json({success: true, data: newRoster,});
    } catch(error) {
        res.status(500).json({ success: false, error: (error as Error).message });
    }
}

export async function updateRoster(req: Request, res: Response) {
    const { shiftId, rosterId } = req.body;

    try {
        const changeRoster = await RosterService.updateRoster(shiftId as number, rosterId as number);
        res.status(200).json({success: true, data: changeRoster});
    } catch (error) {
        res.status(500).json({success: false, error: (error as Error).message});
    }


}