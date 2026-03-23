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
  app.listen(port, () =>
    console.log(`Server running on http://localhost:${port}`),
  );
}

export default app;

