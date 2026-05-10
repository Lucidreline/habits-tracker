import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';

const router = Router();

const TagBody = z.object({
  name: z.string().min(1),
  color: z.string().min(1),
});

router.get('/', async (_req, res) => {
  try {
    const tags = await prisma.tag.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { habits: true } } },
    });
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    res.json(tags.map(({ _count, ...t }) => ({ ...t, usageCount: _count.habits })));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', async (req, res) => {
  const parsed = TagBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  try {
    const tag = await prisma.tag.create({ data: parsed.data });
    res.status(201).json({ ...tag, usageCount: 0 });
  } catch (e: any) {
    if (e?.code === 'P2002') return res.status(409).json({ error: 'Tag name already exists' });
    console.error(e);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.patch('/:id', async (req, res) => {
  const parsed = TagBody.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  try {
    const { _count, ...tag } = await prisma.tag.update({
      where: { id: req.params.id },
      data: parsed.data,
      include: { _count: { select: { habits: true } } },
    });
    res.json({ ...tag, usageCount: _count.habits });
  } catch (e: any) {
    if (e?.code === 'P2025') return res.status(404).json({ error: 'Not found' });
    if (e?.code === 'P2002') return res.status(409).json({ error: 'Tag name already exists' });
    console.error(e);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await prisma.tag.delete({ where: { id: req.params.id } });
    res.json({ id: req.params.id });
  } catch (e: any) {
    if (e?.code === 'P2025') return res.status(404).json({ error: 'Not found' });
    console.error(e);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/tags/:id/merge — merge this tag into another (moves habits, deletes this one)
router.post('/:id/merge', async (req, res) => {
  const { into } = req.body as { into?: string };
  if (!into || into === req.params.id) {
    return res.status(400).json({ error: 'Invalid target tag' });
  }
  try {
    const [src, target] = await Promise.all([
      prisma.tag.findUnique({ where: { id: req.params.id } }),
      prisma.tag.findUnique({ where: { id: into } }),
    ]);
    if (!src || !target) return res.status(404).json({ error: 'Tag not found' });

    // Get habits using the source tag that don't already have the target tag
    const srcHabitTags = await prisma.habitTag.findMany({ where: { tagId: req.params.id } });
    const targetHabitTagSet = new Set(
      (await prisma.habitTag.findMany({ where: { tagId: into } })).map((ht) => ht.habitId),
    );

    await prisma.$transaction([
      // Create target tag associations for habits that don't already have it
      prisma.habitTag.createMany({
        data: srcHabitTags
          .filter((ht) => !targetHabitTagSet.has(ht.habitId))
          .map((ht) => ({ habitId: ht.habitId, tagId: into })),
        skipDuplicates: true,
      }),
      // Delete all source tag associations
      prisma.habitTag.deleteMany({ where: { tagId: req.params.id } }),
      // Delete the source tag
      prisma.tag.delete({ where: { id: req.params.id } }),
    ]);

    const { _count, ...updatedTarget } = await prisma.tag.findUnique({
      where: { id: into },
      include: { _count: { select: { habits: true } } },
    }) as any;

    res.json({ ...updatedTarget, usageCount: _count.habits });
  } catch (e: any) {
    if (e?.code === 'P2025') return res.status(404).json({ error: 'Not found' });
    console.error(e);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
