import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { computeStreak } from '../services/streak.js';
import { todayLA, getWeekdayStr } from '../lib/date.js';

const router = Router();

// ─── Schemas ──────────────────────────────────────────────────────────────────

const WeekdayEnum = z.enum(['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']);

const HabitBody = z.object({
  name: z.string().min(1),
  type: z.enum(['BUILD', 'BREAK']),
  description: z.string().optional().nullable(),
  period: z.enum(['DAY', 'WEEK', 'MONTH']),
  targetCount: z.number().int().min(0),
  lockedDays: z.array(WeekdayEnum).optional().default([]),
  cue: z.string().optional().nullable(),
  craving: z.string().optional().nullable(),
  response: z.string().optional().nullable(),
  reward: z.string().optional().nullable(),
  tagIds: z.array(z.string()).optional().default([]),
  // v3
  strictMode: z.boolean().optional().default(false),
  decayEnabled: z.boolean().optional().default(false),
  decayEndTarget: z.number().int().min(0).optional().default(0),
  decayWeeks: z.number().int().min(1).optional().nullable(),
  // v5
  reminderTime: z.string().regex(/^\d{2}:\d{2}$/).optional().nullable(),
});

// ─── Helpers ──────────────────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function enrichHabit(habit: any) {
  const today = todayLA();
  const todayChecks = habit.checks.filter(
    (c) => c.date.toISOString().slice(0, 10) === today,
  );

  const streak = computeStreak(habit, habit.checks);
  const tags = habit.tags.map((ht) => ht.tag);

  let todayProgress = 0;
  let todayTarget = habit.targetCount;
  let todayResult: 'GOOD' | 'BAD' | null = null;

  if (habit.type === 'BUILD') {
    todayProgress = todayChecks.filter((c) => c.result === 'GOOD').length;
    const locked = habit.lockedDays as string[];
    if (locked.length > 0 && !locked.includes(getWeekdayStr(today))) {
      todayTarget = 0;
    }
  } else {
    const bad = todayChecks.find((c) => c.result === 'BAD');
    const good = todayChecks.find((c) => c.result === 'GOOD');
    todayResult = bad ? 'BAD' : good ? 'GOOD' : null;
  }

  return {
    id: habit.id,
    name: habit.name,
    type: habit.type,
    description: habit.description,
    period: habit.period,
    targetCount: habit.targetCount,
    lockedDays: habit.lockedDays,
    cue: habit.cue,
    craving: habit.craving,
    response: habit.response,
    reward: habit.reward,
    archived: habit.archived,
    favorite: habit.favorite,
    sortOrder: habit.sortOrder,
    strictMode: habit.strictMode,
    decayEnabled: habit.decayEnabled,
    decayEndTarget: habit.decayEndTarget,
    decayWeeks: habit.decayWeeks,
    reminderTime: habit.reminderTime ?? null,
    createdAt: habit.createdAt,
    updatedAt: habit.updatedAt,
    tags,
    todayChecks: todayChecks.map((c) => ({
      id: c.id,
      date: c.date.toISOString().slice(0, 10),
      result: c.result,
      isAuto: c.isAuto,
    })),
    todayProgress,
    todayTarget,
    todayResult,
    currentStreak: streak.current,
    bestStreak: streak.best,
  };
}

const habitInclude = {
  tags: { include: { tag: true } },
  checks: true,
};

// ─── Routes ───────────────────────────────────────────────────────────────────

// GET /api/habits
router.get('/', async (_req, res) => {
  try {
    const habits = await prisma.habit.findMany({
      include: habitInclude,
      orderBy: { sortOrder: 'asc' },
    });
    res.json(habits.map(enrichHabit));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/habits/:id
router.get('/:id', async (req, res) => {
  try {
    const habit = await prisma.habit.findUnique({
      where: { id: req.params.id },
      include: {
        ...habitInclude,
        reflections: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!habit) return res.status(404).json({ error: 'Not found' });

    const base = enrichHabit(habit);

    // Build 364-day history for contribution chart (oldest → newest)
    const today = todayLA();
    const historyDays = 364;
    const checkMap = new Map<string, { good: number; bad: number }>();
    for (const c of habit.checks) {
      const d = c.date.toISOString().slice(0, 10);
      const entry = checkMap.get(d) ?? { good: 0, bad: 0 };
      if (c.result === 'GOOD') entry.good++;
      else entry.bad++;
      checkMap.set(d, entry);
    }

    const history: (number | null)[] = [];
    for (let i = historyDays - 1; i >= 0; i--) {
      const dateStr = new Date(
        new Date(today + 'T00:00:00.000Z').getTime() - i * 86400000,
      )
        .toISOString()
        .slice(0, 10);
      const entry = checkMap.get(dateStr);
      if (!entry) {
        history.push(null);
      } else if (habit.type === 'BUILD') {
        history.push(entry.good / habit.targetCount);
      } else {
        if (entry.bad > 0) history.push(-1);
        else if (entry.good > 0) history.push(1);
        else history.push(null);
      }
    }

    res.json({
      ...base,
      history,
      reflections: habit.reflections.map((r) => ({
        id: r.id,
        habitId: r.habitId,
        body: r.body,
        createdAt: r.createdAt,
      })),
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/habits
router.post('/', async (req, res) => {
  const parsed = HabitBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  try {
    const { tagIds, ...data } = parsed.data;
    const maxOrder = await prisma.habit.aggregate({ _max: { sortOrder: true } });
    const sortOrder = (maxOrder._max.sortOrder ?? 0) + 1;

    const habit = await prisma.habit.create({
      data: {
        ...data,
        sortOrder,
        tags: {
          create: tagIds.map((tagId) => ({ tagId })),
        },
      },
      include: habitInclude,
    });
    res.status(201).json(enrichHabit(habit));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PATCH /api/habits/:id
router.patch('/:id', async (req, res) => {
  const parsed = HabitBody.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  try {
    const { tagIds, ...data } = parsed.data;
    const existing = await prisma.habit.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'Not found' });

    const habit = await prisma.habit.update({
      where: { id: req.params.id },
      data: {
        ...data,
        ...(tagIds !== undefined && {
          tags: {
            deleteMany: {},
            create: tagIds.map((tagId) => ({ tagId })),
          },
        }),
      },
      include: habitInclude,
    });
    res.json(enrichHabit(habit));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/habits/:id  (hard delete)
router.delete('/:id', async (req, res) => {
  try {
    await prisma.habit.delete({ where: { id: req.params.id } });
    res.json({ id: req.params.id });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PATCH /api/habits/:id/archive  (toggle)
router.patch('/:id/archive', async (req, res) => {
  try {
    const existing = await prisma.habit.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'Not found' });
    const habit = await prisma.habit.update({
      where: { id: req.params.id },
      data: { archived: !existing.archived },
      include: habitInclude,
    });
    res.json(enrichHabit(habit));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PATCH /api/habits/:id/favorite  (toggle)
router.patch('/:id/favorite', async (req, res) => {
  try {
    const existing = await prisma.habit.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'Not found' });
    const habit = await prisma.habit.update({
      where: { id: req.params.id },
      data: { favorite: !existing.favorite },
      select: { id: true, favorite: true },
    });
    res.json(habit);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PATCH /api/habits/reorder  (batch sort order update)
router.patch('/reorder/batch', async (req, res) => {
  const schema = z.array(z.object({ id: z.string(), sortOrder: z.number().int() }));
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  try {
    await prisma.$transaction(
      parsed.data.map(({ id, sortOrder }) =>
        prisma.habit.update({ where: { id }, data: { sortOrder } }),
      ),
    );
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
