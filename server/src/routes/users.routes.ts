import express from "express";
import { getEmployees, changeUserRole } from "../controllers/users.controller";

const router = express.Router();

router.get("/staff", getEmployees);
router.put("/staff/role", changeUserRole);

export default router;
