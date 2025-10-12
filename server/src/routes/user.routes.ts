import express from 'express';
import { changeUserRole, getEmployees } from '../controllers/users.controller';

const router = express.Router();

router.put('/:id/role', changeUserRole);
router.get('/get-employees', getEmployees);

export default router;
