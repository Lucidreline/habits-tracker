import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { todayLA } from '../lib/date.js';

const router = Router();

router.get('/', async (req, res) => {
  const format = (req.query.format as string) ?? 'json';

  try {
    const habits = await prisma.habit.findMany({
      include: {
        tags: { include: { tag: true } },
        checks: { orderBy: { date: 'asc' } },
        reflections: { orderBy: { createdAt: 'asc' } },
      },
      orderBy: { sortOrder: 'asc' },
    });

    if (format === 'csv') {
      const rows = ['habitId,habitName,habitType,date,result,isAuto'];
      for (const h of habits) {
        for (const c of h.checks) {
          const date = c.date.toISOString().slice(0, 10);
          const name = JSON.stringify(h.name);
          rows.push(`${h.id},${name},${h.type},${date},${c.result},${c.isAuto}`);
        }
      }
      const today = todayLA();
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="habits-checks-${today}.csv"`);
      res.send(rows.join('\n'));
      return;
    }

    const today = todayLA();
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="habits-${today}.json"`);
    res.json({
      exportedAt: new Date().toISOString(),
      version: '1',
      habits: habits.map(h => ({
        id: h.id,
        name: h.name,
        type: h.type,
        description: h.description,
        period: h.period,
        targetCount: h.targetCount,
        lockedDays: h.lockedDays,
        cue: h.cue,
        craving: h.craving,
        response: h.response,
        reward: h.reward,
        archived: h.archived,
        favorite: h.favorite,
        sortOrder: h.sortOrder,
        strictMode: h.strictMode,
        decayEnabled: h.decayEnabled,
        decayEndTarget: h.decayEndTarget,
        decayWeeks: h.decayWeeks,
        reminderTime: h.reminderTime ?? null,
        createdAt: h.createdAt,
        tags: h.tags.map(ht => ({ name: ht.tag.name, color: ht.tag.color })),
        checks: h.checks.map(c => ({
          date: c.date.toISOString().slice(0, 10),
          result: c.result,
          isAuto: c.isAuto,
          createdAt: c.createdAt,
        })),
        reflections: h.reflections.map(r => ({
          body: r.body,
          createdAt: r.createdAt,
        })),
      })),
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
