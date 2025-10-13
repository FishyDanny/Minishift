import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.routes';
import shiftRoutes from './routes/shift.routes';
import rosterRoutes from './routes/roster.routes';

const app = express();
const port = process.env.PORT || 3080;

app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:3000' }));
app.use(express.json());

app.get('/', (_, res) => res.send('Hello world!'));
app.use('/auth', authRoutes);
app.use('/shifts', shiftRoutes);
app.use('/rosters', rosterRoutes);

app.listen(port, () => console.log(`Server running on http://localhost:${port}`));
