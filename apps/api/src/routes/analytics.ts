import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { todayLA, addDays, getWeekdayStr, weekStartMon, dateLA } from '../lib/date.js';

const router = Router();

const VALID_RANGES = new Set(['7', '30', '90', '365']);

// Per-habit, per-day fraction: 0–1 (or null if habit predates date)
function habitDayFraction(
  habit: { type: string; period: string; targetCount: number; createdAt: Date },
  checks: Map<string, { good: number; bad: number }>,
  dateStr: string,
): number | null {
  const created = dateLA(habit.createdAt);
  if (dateStr < created) return null;

  const get = (d: string) => checks.get(d) ?? { good: 0, bad: 0 };

  if (habit.type === 'BUILD') {
    if (habit.period === 'DAY') {
      return Math.min(1, get(dateStr).good / Math.max(1, habit.targetCount));
    }
    if (habit.period === 'WEEK') {
      const ws = weekStartMon(dateStr);
      let total = 0;
      for (let i = 0; i < 7; i++) total += get(addDays(ws, i)).good;
      return Math.min(1, total / Math.max(1, habit.targetCount));
    }
    // MONTH
    const mk = dateStr.slice(0, 7);
    const [y, m] = mk.split('-').map(Number);
    const dim = new Date(Date.UTC(y, m, 0)).getUTCDate();
    let total = 0;
    for (let d = 1; d <= dim; d++) {
      total += get(`${mk}-${String(d).padStart(2, '0')}`).good;
    }
    return Math.min(1, total / Math.max(1, habit.targetCount));
  } else {
    // BREAK
    if (habit.targetCount === 0) {
      return get(dateStr).bad > 0 ? 0 : 1;
    }
    if (habit.period === 'DAY') {
      return get(dateStr).bad <= habit.targetCount ? 1 : 0;
    }
    if (habit.period === 'WEEK') {
      const ws = weekStartMon(dateStr);
      let totalBad = 0;
      for (let i = 0; i < 7; i++) totalBad += get(addDays(ws, i)).bad;
      return totalBad <= habit.targetCount ? 1 : 0;
    }
    // MONTH
    const mk = dateStr.slice(0, 7);
    const [y, m] = mk.split('-').map(Number);
    const dim = new Date(Date.UTC(y, m, 0)).getUTCDate();
    let totalBad = 0;
    for (let d = 1; d <= dim; d++) {
      totalBad += get(`${mk}-${String(d).padStart(2, '0')}`).bad;
    }
    return totalBad <= habit.targetCount ? 1 : 0;
  }
}

// Exact fraction without clamping to 1, for contribution chart overlay
function habitDayRaw(
  habit: { type: string; period: string; targetCount: number; createdAt: Date },
  checks: Map<string, { good: number; bad: number }>,
  dateStr: string,
): number | null {
  const created = dateLA(habit.createdAt);
  if (dateStr < created) return null;
  const get = (d: string) => checks.get(d) ?? { good: 0, bad: 0 };

  if (habit.type === 'BUILD' && habit.period === 'DAY') {
    return get(dateStr).good / Math.max(1, habit.targetCount);
  }
  // For weekly/monthly and BREAK: same as clamped
  return habitDayFraction(habit, checks, dateStr);
}

router.get('/', async (req, res) => {
  try {
    const rangeKey = VALID_RANGES.has(String(req.query.range)) ? String(req.query.range) : '30';
    const rangeDays = Number(rangeKey);
    const today = todayLA();
    const historyDays = 364;
    const histStart = addDays(today, -(historyDays - 1));

    // Fetch all habits with checks going back historyDays
    const habits = await prisma.habit.findMany({
      where: { archived: false },
      include: {
        tags: { include: { tag: true } },
        checks: {
          where: { date: { gte: new Date(histStart + 'T00:00:00.000Z') } },
        },
      },
      orderBy: { sortOrder: 'asc' },
    });

    // Build per-habit check maps (date → { good, bad })
    const habitCheckMaps = habits.map((habit) => {
      const map = new Map<string, { good: number; bad: number }>();
      for (const c of habit.checks) {
        const d = c.date.toISOString().slice(0, 10);
        const entry = map.get(d) ?? { good: 0, bad: 0 };
        if (c.result === 'GOOD') entry.good++;
        else entry.bad++;
        map.set(d, entry);
      }
      return map;
    });

    const rangeStart = addDays(today, -(rangeDays - 1));

    // ── Completion over time (range) ─────────────────────────────────────────
    const completionOverTime: { date: string; rate: number; total: number; done: number }[] = [];
    for (let i = rangeDays - 1; i >= 0; i--) {
      const dateStr = addDays(today, -i);
      let total = 0;
      let sum = 0;
      habits.forEach((habit, hi) => {
        const frac = habitDayFraction(habit, habitCheckMaps[hi], dateStr);
        if (frac !== null) { total++; sum += frac; }
      });
      completionOverTime.push({
        date: dateStr,
        rate: total > 0 ? sum / total : 0,
        total,
        done: Math.round(sum),
      });
    }

    // ── By tag ───────────────────────────────────────────────────────────────
    const tagMap = new Map<string, { tag: { id: string; name: string; color: string }; habitIndices: number[] }>();
    habits.forEach((habit, hi) => {
      for (const ht of habit.tags) {
        const t = ht.tag;
        if (!tagMap.has(t.id)) tagMap.set(t.id, { tag: { id: t.id, name: t.name, color: t.color }, habitIndices: [] });
        tagMap.get(t.id)!.habitIndices.push(hi);
      }
    });

    const byTag = Array.from(tagMap.values()).map(({ tag, habitIndices }) => {
      let total = 0; let sum = 0;
      for (let i = rangeDays - 1; i >= 0; i--) {
        const dateStr = addDays(today, -i);
        for (const hi of habitIndices) {
          const frac = habitDayFraction(habits[hi], habitCheckMaps[hi], dateStr);
          if (frac !== null) { total++; sum += frac; }
        }
      }
      return { tag, rate: total > 0 ? sum / total : 0, habitCount: habitIndices.length };
    }).sort((a, b) => b.rate - a.rate).slice(0, 6);

    // ── Build vs Break ────────────────────────────────────────────────────────
    let buildTotal = 0; let buildSum = 0;
    let breakTotal = 0; let breakSum = 0;
    for (let i = rangeDays - 1; i >= 0; i--) {
      const dateStr = addDays(today, -i);
      habits.forEach((habit, hi) => {
        const frac = habitDayFraction(habit, habitCheckMaps[hi], dateStr);
        if (frac === null) return;
        if (habit.type === 'BUILD') { buildTotal++; buildSum += frac; }
        else { breakTotal++; breakSum += frac; }
      });
    }
    const buildVsBreak = {
      build: { rate: buildTotal > 0 ? buildSum / buildTotal : 0, habitDays: buildTotal },
      break: { rate: breakTotal > 0 ? breakSum / breakTotal : 0, habitDays: breakTotal },
    };

    // ── By day of week ────────────────────────────────────────────────────────
    const DOW_ORDER: string[] = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
    const dowMap = new Map<string, { sum: number; count: number }>();
    DOW_ORDER.forEach(d => dowMap.set(d, { sum: 0, count: 0 }));
    for (let i = rangeDays - 1; i >= 0; i--) {
      const dateStr = addDays(today, -i);
      const dow = getWeekdayStr(dateStr);
      const entry = dowMap.get(dow)!;
      habits.forEach((habit, hi) => {
        const frac = habitDayFraction(habit, habitCheckMaps[hi], dateStr);
        if (frac !== null) { entry.sum += frac; entry.count++; }
      });
    }
    const byDayOfWeek = DOW_ORDER.map(day => {
      const { sum, count } = dowMap.get(day)!;
      return { day, rate: count > 0 ? sum / count : 0, count };
    });

    // ── Habit ranking ─────────────────────────────────────────────────────────
    const ranking = habits.map((habit, hi) => {
      let total = 0; let sum = 0;
      for (let i = rangeDays - 1; i >= 0; i--) {
        const dateStr = addDays(today, -i);
        const frac = habitDayFraction(habit, habitCheckMaps[hi], dateStr);
        if (frac !== null) { total++; sum += frac; }
      }
      const rate = total > 0 ? sum / total : 0;
      const score = habit.type === 'BREAK' ? rate * 3 : rate;
      return { id: habit.id, name: habit.name, type: habit.type, rate, score };
    }).sort((a, b) => b.score - a.score);

    // ── Aggregate history (364 days) ──────────────────────────────────────────
    const aggregateHistory: (number | null)[] = [];
    for (let i = historyDays - 1; i >= 0; i--) {
      const dateStr = addDays(today, -i);
      let total = 0; let sum = 0;
      habits.forEach((habit, hi) => {
        const raw = habitDayRaw(habit, habitCheckMaps[hi], dateStr);
        if (raw !== null) { total++; sum += raw; }
      });
      aggregateHistory.push(total > 0 ? sum / total : null);
    }

    res.json({
      range: rangeDays,
      rangeStart,
      completionOverTime,
      byTag,
      buildVsBreak,
      byDayOfWeek,
      ranking,
      aggregateHistory,
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
