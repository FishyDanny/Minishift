import express from 'express';
import {
  register,
  login,
  generateInviteCode,
  getProfile,
  getAssignableUsers,
} from '../controllers/auth.controller';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/generate-code', generateInviteCode);
router.post('/profile', getProfile);
router.get('/getAssignableUsers', getAssignableUsers);

export default router;
