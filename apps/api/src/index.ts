import express from 'express';
import healthRouter from './routes/health.js';

const app = express();
app.use(express.json());

app.use('/api/health', healthRouter);

const port = Number(process.env.PORT ?? 3000);
app.listen(port, '0.0.0.0', () => {
  console.log(`api listening on :${port}`);
});
