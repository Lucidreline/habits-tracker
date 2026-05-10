import { prisma } from '../lib/prisma.js';
import { todayLA, addDays, getWeekdayStr, prevMonth, lastDayOfMonth, dateUTC } from '../lib/date.js';

export async function runAutoBadChecks(): Promise<void> {
  const today = todayLA();
  const yesterday = addDays(today, -1);
  const dayOfWeek = getWeekdayStr(today);

  console.log(`[auto-bad-check] running for ${today}`);

  await processDailyClose(yesterday);

  if (dayOfWeek === 'MON') {
    // yesterday was Sunday — close the week Mon→Sun
    const weekEnd = yesterday;
    const weekStart = addDays(weekEnd, -6);
    await processWeeklyClose(weekStart, weekEnd);
  }

  if (today.endsWith('-01')) {
    const lastMK = prevMonth(today.slice(0, 7));
    await processMonthlyClose(lastMK);
  }
}

async function processDailyClose(date: string): Promise<void> {
  const habits = await prisma.habit.findMany({
    where: { type: 'BUILD', period: 'DAY', archived: false },
  });

  for (const h of habits) {
    const locked = h.lockedDays as string[];
    if (locked.length > 0 && !locked.includes(getWeekdayStr(date))) continue;

    const goodCount = await prisma.check.count({
      where: { habitId: h.id, date: dateUTC(date), result: 'GOOD' },
    });

    const missing = h.targetCount - goodCount;
    if (missing <= 0) continue;

    await prisma.check.createMany({
      data: Array.from({ length: missing }, () => ({
        habitId: h.id,
        date: dateUTC(date),
        result: 'BAD' as const,
        isAuto: true,
      })),
      skipDuplicates: false,
    });
    console.log(`[auto-bad-check] ${h.name}: added ${missing} BAD checks for ${date}`);
  }
}

async function processWeeklyClose(weekStart: string, weekEnd: string): Promise<void> {
  const habits = await prisma.habit.findMany({
    where: { type: 'BUILD', period: 'WEEK', archived: false },
  });

  for (const h of habits) {
    const goodCount = await prisma.check.count({
      where: {
        habitId: h.id,
        result: 'GOOD',
        date: { gte: dateUTC(weekStart), lte: dateUTC(weekEnd) },
      },
    });

    const missing = h.targetCount - goodCount;
    if (missing <= 0) continue;

    await prisma.check.createMany({
      data: Array.from({ length: missing }, () => ({
        habitId: h.id,
        date: dateUTC(weekEnd),
        result: 'BAD' as const,
        isAuto: true,
      })),
    });
    console.log(`[auto-bad-check] ${h.name}: added ${missing} BAD checks for week ${weekStart}–${weekEnd}`);
  }
}

async function processMonthlyClose(monthKey: string): Promise<void> {
  const habits = await prisma.habit.findMany({
    where: { type: 'BUILD', period: 'MONTH', archived: false },
  });

  const monthStart = `${monthKey}-01`;
  const monthEnd = lastDayOfMonth(monthKey);

  for (const h of habits) {
    const goodCount = await prisma.check.count({
      where: {
        habitId: h.id,
        result: 'GOOD',
        date: { gte: dateUTC(monthStart), lte: dateUTC(monthEnd) },
      },
    });

    const missing = h.targetCount - goodCount;
    if (missing <= 0) continue;

    await prisma.check.createMany({
      data: Array.from({ length: missing }, () => ({
        habitId: h.id,
        date: dateUTC(monthEnd),
        result: 'BAD' as const,
        isAuto: true,
      })),
    });
    console.log(`[auto-bad-check] ${h.name}: added ${missing} BAD checks for month ${monthKey}`);
  }
}
