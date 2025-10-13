import { Router } from "express";
import {
  getMyShifts,
  getShiftsByEmployee,
  getShiftById,
  createShift,
} from "../controllers/shift.controller";
import { requireAuth } from "../middleware/auth.middleware";

const router = Router();

router.get("/my-shifts", requireAuth, getMyShifts);
router.get("/employee/:employee_id", requireAuth, getShiftsByEmployee);
router.get("/my-shifts/:shift_id", requireAuth, getShiftById);
router.post("/my-shifts", requireAuth, createShift);

export default router;
