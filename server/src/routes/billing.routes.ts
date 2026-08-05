import express from 'express';
import {
  createCheckout,
  createPortal,
  getSubscription,
  stripeWebhook,
} from '../controllers/billing.controller';
import { requireApiAuth } from '../middleware/unified-auth.middleware';
import { requireRole } from '../middleware/rbac.middleware';
import { Role } from '../../../shared/types/user.types';

const router = express.Router();

// Webhook is mounted FIRST and has NO auth — Stripe signs the payload itself.
router.post('/webhook', stripeWebhook);

// Any authed user can read their company's plan (drives the trial banner).
router.get('/subscription', requireApiAuth, getSubscription);

// Only admins can start checkout / open the billing portal.
router.post(
  '/checkout',
  requireApiAuth,
  requireRole(Role.Admin),
  createCheckout,
);
router.post('/portal', requireApiAuth, requireRole(Role.Admin), createPortal);

export default router;
