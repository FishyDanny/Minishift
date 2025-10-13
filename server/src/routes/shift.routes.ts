import { Router } from "express";
import {
  getMyShifts,
  getShiftsByEmployee,
  getDepartmentShifts,
  getShiftsByEmployeeName,
} from "../controllers/shift.controller";
import { requireAuth } from "../middleware/auth.middleware";

const router = Router();

router.get("/my-shifts", requireAuth, getMyShifts);

router.get("/department", requireAuth, getDepartmentShifts);

router.get("/search", requireAuth, getShiftsByEmployeeName);

router.get("/employee/:employee_id", requireAuth, getShiftsByEmployee);

export default router;
