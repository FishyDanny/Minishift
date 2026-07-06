import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import authRoutes from './routes/auth.routes';
import shiftRoutes from './routes/shift.routes';
import rosterRoutes from './routes/roster.routes';
import userRoutes from './routes/user.routes';
import schedulerRoutes from './routes/scheduler.routes';
import availabilityRoutes from './routes/availability.routes';
import templatesRoutes from './routes/templates.routes';
import bidsRoutes from './routes/bids.routes';
import { loadRequiredEnv } from './utils/env';

const app = express();
const port = process.env.PORT || 3080;

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    credentials: true,
  }),
);
app.use(express.json());
// eslint-disable-next-line
app.use(cookieParser() as any);

// --- Health & readiness (mounted before auth so they're always reachable) ---
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'backend', ts: new Date().toISOString() });
});

app.get('/readyz', async (_req, res) => {
  // Lightweight reachability check for the configured Supabase project.
  const supabaseUrl = process.env.SUPABASE_URL;
  if (!supabaseUrl) {
    res.status(503).json({ status: 'not ready', reason: 'SUPABASE_URL unset' });
    return;
  }
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    await fetch(`${supabaseUrl}/auth/v1/health`, {
      signal: controller.signal,
    });
    clearTimeout(timeout);
    res.json({ status: 'ready', service: 'backend', supabase: 'reachable' });
  } catch (err) {
    res.status(503).json({
      status: 'not ready',
      reason: 'supabase unreachable',
      detail: err instanceof Error ? err.message : String(err),
    });
  }
});

app.get('/', (_, res) => res.send('Hello world!'));
app.use('/auth', authRoutes);
app.use('/shifts', shiftRoutes);
app.use('/rosters', rosterRoutes);
app.use('/user', userRoutes);
app.use('/scheduler', schedulerRoutes);
app.use('/availabilities', availabilityRoutes);
app.use('/templates', templatesRoutes);
app.use('/bids', bidsRoutes);

// Also mount under /api prefix for Vercel serverless deployment
app.use('/api/auth', authRoutes);
app.use('/api/shifts', shiftRoutes);
app.use('/api/rosters', rosterRoutes);
app.use('/api/user', userRoutes);
app.use('/api/scheduler', schedulerRoutes);
app.use('/api/availabilities', availabilityRoutes);
app.use('/api/templates', templatesRoutes);
app.use('/api/bids', bidsRoutes);

// Only listen when running locally (not on Vercel)
if (!process.env.VERCEL) {
  loadRequiredEnv(); // fail fast on missing config in container/standalone boot
  app.listen(port, () =>
    console.log(`Server running on http://localhost:${port}`),
  );
}

export default app;
