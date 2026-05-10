import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';

const router = Router();

const WeekdayEnum = z.enum(['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']);

const SettingsBody = z.object({
  weekStartsOn: WeekdayEnum.optional(),
  timezone: z.string().optional(),
  cardSortMode: z.string().optional(),
  analyticsFilters: z.any().optional(),
  pinnedGraphs: z.array(z.string()).optional(),
});

async function getOrCreateSettings() {
  return prisma.appSettings.upsert({
    where: { id: 1 },
    create: {},
    update: {},
  });
}

router.get('/', async (_req, res) => {
  try {
    const settings = await getOrCreateSettings();
    res.json(settings);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.patch('/', async (req, res) => {
  const parsed = SettingsBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  try {
    const settings = await prisma.appSettings.upsert({
      where: { id: 1 },
      create: { ...parsed.data },
      update: { ...parsed.data },
    });
    res.json(settings);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
