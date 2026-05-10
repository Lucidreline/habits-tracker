import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { dateUTC } from '../lib/date.js';

const router = Router({ mergeParams: true });

const CheckBody = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  result: z.enum(['GOOD', 'BAD']),
});

// POST /api/habits/:habitId/checks
router.post('/', async (req: Request<{ habitId: string }>, res: Response) => {
  const parsed = CheckBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  try {
    const habit = await prisma.habit.findUnique({ where: { id: req.params.habitId } });
    if (!habit) return res.status(404).json({ error: 'Habit not found' });

    const check = await prisma.check.create({
      data: {
        habitId: req.params.habitId,
        date: dateUTC(parsed.data.date),
        result: parsed.data.result,
      },
    });
    res.status(201).json({
      id: check.id,
      habitId: check.habitId,
      date: check.date.toISOString().slice(0, 10),
      result: check.result,
      isAuto: check.isAuto,
      createdAt: check.createdAt,
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/habits/:habitId/checks  (returns all checks for the habit)
router.get('/', async (req: Request<{ habitId: string }>, res: Response) => {
  try {
    const checks = await prisma.check.findMany({
      where: { habitId: req.params.habitId },
      orderBy: { date: 'asc' },
    });
    res.json(
      checks.map((c: { id: string; habitId: string; date: Date; result: string; isAuto: boolean; createdAt: Date }) => ({
        id: c.id,
        habitId: c.habitId,
        date: c.date.toISOString().slice(0, 10),
        result: c.result,
        isAuto: c.isAuto,
        createdAt: c.createdAt,
      })),
    );
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
