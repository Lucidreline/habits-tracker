import { Router } from 'express';
import { prisma } from '../lib/prisma.js';

const router = Router();

// DELETE /api/checks/:id
router.delete('/:id', async (req, res) => {
  try {
    await prisma.check.delete({ where: { id: req.params.id } });
    res.json({ id: req.params.id });
  } catch (e: any) {
    if (e?.code === 'P2025') return res.status(404).json({ error: 'Not found' });
    console.error(e);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
