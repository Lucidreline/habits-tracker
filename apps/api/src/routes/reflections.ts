import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';

// ─── Nested: /api/habits/:habitId/reflections ────────────────────────────────
export const habitReflectionsRouter = Router({ mergeParams: true });

const ReflectionBody = z.object({ body: z.string().min(1) });

habitReflectionsRouter.get('/', async (req: Request<{ habitId: string }>, res: Response) => {
  try {
    const reflections = await prisma.reflection.findMany({
      where: { habitId: req.params.habitId },
      orderBy: { createdAt: 'desc' },
    });
    res.json(reflections);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal server error' });
  }
});

habitReflectionsRouter.post('/', async (req: Request<{ habitId: string }>, res: Response) => {
  const parsed = ReflectionBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  try {
    const habit = await prisma.habit.findUnique({ where: { id: req.params.habitId } });
    if (!habit) return res.status(404).json({ error: 'Habit not found' });
    const reflection = await prisma.reflection.create({
      data: { habitId: req.params.habitId, body: parsed.data.body },
    });
    res.status(201).json(reflection);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ─── Top-level: /api/reflections (global feed) ───────────────────────────────
export const globalReflectionsRouter = Router();

globalReflectionsRouter.get('/', async (req, res) => {
  try {
    const { keyword, tags, type, includeArchived } = req.query as Record<string, string | string[]>;
    const tagIds = tags ? (Array.isArray(tags) ? tags : [tags]) : [];
    const includeArch = includeArchived === 'true';

    const reflections = await (prisma as any).reflection.findMany({
      where: {
        body: keyword ? { contains: String(keyword), mode: 'insensitive' } : undefined,
        habit: {
          archived: includeArch ? undefined : false,
          type: type ? String(type) : undefined,
          ...(tagIds.length > 0 && { tags: { some: { tagId: { in: tagIds } } } }),
        },
      },
      include: { habit: { include: { tags: { include: { tag: true } } } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    res.json(reflections.map((r: any) => ({
      id: r.id,
      habitId: r.habitId,
      body: r.body,
      createdAt: r.createdAt,
      habit: {
        id: r.habit.id,
        name: r.habit.name,
        type: r.habit.type,
        archived: r.habit.archived,
        tags: r.habit.tags.map((ht: any) => ht.tag),
      },
    })));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ─── Top-level: /api/reflections/:id ────────────────────────────────────────
export const reflectionByIdRouter = Router();

reflectionByIdRouter.patch('/:id', async (req, res) => {
  const parsed = ReflectionBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  try {
    const reflection = await prisma.reflection.update({
      where: { id: req.params.id },
      data: { body: parsed.data.body },
    });
    res.json(reflection);
  } catch (e: any) {
    if (e?.code === 'P2025') return res.status(404).json({ error: 'Not found' });
    console.error(e);
    res.status(500).json({ error: 'Internal server error' });
  }
});

reflectionByIdRouter.delete('/:id', async (req, res) => {
  try {
    await prisma.reflection.delete({ where: { id: req.params.id } });
    res.json({ id: req.params.id });
  } catch (e: any) {
    if (e?.code === 'P2025') return res.status(404).json({ error: 'Not found' });
    console.error(e);
    res.status(500).json({ error: 'Internal server error' });
  }
});
