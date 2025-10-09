import { Router } from "express";
import { getShiftsByEmployee } from "../controllers/shift.controller";

const router = Router();

router.get("/employee/:employee_id", getShiftsByEmployee);

export default router;