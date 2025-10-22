import { Request, Response } from "express";
import axios from "axios";

const SCHEDULER_URL = process.env.SCHEDULER_URL || "http://localhost:3081";

export async function autogenerateSchedule(req: Request, res: Response) {
  try {
    const { company_id, month, year, shifts, availabilities } = req.body;

    // Validate required fields
    if (!company_id || !month || !year || !shifts || !availabilities) {
      return res.status(400).json({
        error: "Missing required fields: company_id, month, year, shifts, availabilities"
      });
    }

    console.log(`Calling scheduler at ${SCHEDULER_URL}/api/scheduler/generate-schedule`);

    const response = await axios.post(
      `${SCHEDULER_URL}/api/scheduler/generate-schedule`,
      {
        company_id,
        month,
        year,
        shifts,
        availabilities,
      }
    );

    return res.status(200).json(response.data);
  } catch (error: any) {
    console.error("Error auto-generating schedule:", error?.response?.data || error.message);
    return res.status(500).json({
      error: error?.response?.data?.detail || "Failed to auto-generate schedule"
    });
  }
}