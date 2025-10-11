import { Router } from "express";
import {
  getMyShifts,
  getShiftsByEmployee,
} from "../controllers/shift.controller";
import { requireAuth } from "../middleware/auth.middleware";

const router = Router();

router.get("/my-shifts", requireAuth, getMyShifts);

router.get("/employee/:employee_id", requireAuth, getShiftsByEmployee);

export default router;
