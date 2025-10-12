import express from 'express';
import { changeUserRole } from '../controllers/users.controller';

const router = express.Router();

router.put('/:id/role', changeUserRole);

export default router;
