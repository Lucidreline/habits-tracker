import express from 'express';
import cron from 'node-cron';
import healthRouter from './routes/health.js';
import habitsRouter from './routes/habits.js';
import tagsRouter from './routes/tags.js';
import checksRouter from './routes/checks.js';
import checkByIdRouter from './routes/checkById.js';
import { habitReflectionsRouter, reflectionByIdRouter, globalReflectionsRouter } from './routes/reflections.js';
import settingsRouter from './routes/settings.js';
import analyticsRouter from './routes/analytics.js';
import exportRouter from './routes/export.js';
import importRouter from './routes/import.js';
import { runAutoBadChecks } from './services/autoBadCheck.js';

const app = express();
app.use(express.json());

app.use('/api/health', healthRouter);
app.use('/api/habits', habitsRouter);
app.use('/api/habits/:habitId/checks', checksRouter);
app.use('/api/habits/:habitId/reflections', habitReflectionsRouter);
app.use('/api/checks', checkByIdRouter);
app.use('/api/reflections', globalReflectionsRouter);
app.use('/api/reflections', reflectionByIdRouter);
app.use('/api/tags', tagsRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api/export', exportRouter);
app.use('/api/import', importRouter);

// Auto-bad-check cron: runs at midnight LA time daily
cron.schedule('0 0 * * *', () => {
  runAutoBadChecks().catch((e) => console.error('[auto-bad-check] error:', e));
}, { timezone: 'America/Los_Angeles' });

const port = Number(process.env.PORT ?? 3000);
app.listen(port, '0.0.0.0', () => {
  console.log(`api listening on :${port}`);
});
