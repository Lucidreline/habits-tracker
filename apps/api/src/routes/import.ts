import { Router } from 'express';
import { prisma } from '../lib/prisma.js';

const router = Router();

router.post('/', async (req, res) => {
  const data = req.body;

  if (!data?.habits || !Array.isArray(data.habits)) {
    return res.status(400).json({ error: 'Invalid export format — expected { habits: [...] }' });
  }

  try {
    await prisma.$transaction(async (tx) => {
      // Wipe in dependency order (habits cascade to checks/reflections/habitTags)
      await tx.check.deleteMany();
      await tx.reflection.deleteMany();
      await tx.habitTag.deleteMany();
      await tx.habit.deleteMany();
      await tx.tag.deleteMany();

      // Collect unique tags across all habits
      const tagMap = new Map<string, string>(); // name → id
      for (const h of data.habits) {
        for (const tag of (h.tags ?? [])) {
          if (tagMap.has(tag.name)) continue;
          const created = await tx.tag.create({
            data: { name: tag.name, color: tag.color ?? 'tag-sky' },
          });
          tagMap.set(tag.name, created.id);
        }
      }

      // Recreate habits with their original IDs so references stay consistent
      for (let i = 0; i < data.habits.length; i++) {
        const h = data.habits[i];
        await tx.habit.create({
          data: {
            id: h.id,
            name: h.name,
            type: h.type,
            description: h.description ?? null,
            period: h.period,
            targetCount: h.targetCount ?? 1,
            lockedDays: h.lockedDays ?? [],
            cue: h.cue ?? null,
            craving: h.craving ?? null,
            response: h.response ?? null,
            reward: h.reward ?? null,
            archived: h.archived ?? false,
            favorite: h.favorite ?? false,
            sortOrder: h.sortOrder ?? i,
            strictMode: h.strictMode ?? false,
            decayEnabled: h.decayEnabled ?? false,
            decayEndTarget: h.decayEndTarget ?? 0,
            decayWeeks: h.decayWeeks ?? null,
            reminderTime: h.reminderTime ?? null,
            createdAt: new Date(h.createdAt),
            tags: {
              create: (h.tags ?? []).map((tag: { name: string }) => ({
                tagId: tagMap.get(tag.name)!,
              })),
            },
            checks: {
              create: (h.checks ?? []).map((c: { date: string; result: string; isAuto: boolean; createdAt: string }) => ({
                date: new Date(c.date + 'T12:00:00.000Z'),
                result: c.result,
                isAuto: c.isAuto ?? false,
                createdAt: new Date(c.createdAt),
              })),
            },
            reflections: {
              create: (h.reflections ?? []).map((r: { body: string; createdAt: string }) => ({
                body: r.body,
                createdAt: new Date(r.createdAt),
              })),
            },
          },
        });
      }
    }, { timeout: 30_000 });

    res.json({ ok: true, habits: data.habits.length });
  } catch (e) {
    console.error('[import]', e);
    res.status(500).json({ error: 'Import failed' });
  }
});

export default router;
