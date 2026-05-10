import { addDays, getWeekdayStr, weekStartMon, prevMonth, nextMonth, daysInMonthKey, todayLA, dateLA } from '../lib/date.js';

interface HabitLike {
  type: string;
  period: string;
  targetCount: number;
  lockedDays: string[];
  createdAt: Date;
  strictMode: boolean;
  decayEnabled: boolean;
  decayEndTarget: number;
  decayWeeks: number | null;
}
interface CheckLike {
  result: string;
  date: Date;
}

export interface StreakResult {
  current: number;
  best: number;
}

// Compute the effective slip target for a BREAK habit on a given date, accounting for decay.
// For BUILD habits this is unused.
export function effectiveTarget(habit: HabitLike, dateStr: string): number {
  if (!habit.decayEnabled || !habit.decayWeeks || habit.targetCount === 0) {
    return habit.targetCount;
  }
  const created = dateLA(habit.createdAt);
  const daysSince = Math.floor(
    (new Date(dateStr + 'T00:00:00Z').getTime() - new Date(created + 'T00:00:00Z').getTime()) / 86400000,
  );
  const weeksSince = Math.floor(daysSince / 7);
  const progress = Math.min(1, weeksSince / habit.decayWeeks);
  const raw = habit.targetCount + progress * (habit.decayEndTarget - habit.targetCount);
  return Math.max(habit.decayEndTarget, Math.round(raw));
}

export function computeStreak(habit: HabitLike, checks: CheckLike[]): StreakResult {
  if (habit.type === 'BUILD') return buildStreak(habit, checks);
  return breakStreak(habit, checks);
}

// ─── BUILD ────────────────────────────────────────────────────────────────────

function buildStreak(habit: HabitLike, checks: CheckLike[]): StreakResult {
  const today = todayLA();
  const created = dateLA(habit.createdAt);

  if (habit.period === 'DAY') return buildDayStreak(habit, checks, today, created);
  if (habit.period === 'WEEK') return buildWeekStreak(habit, checks, today, created);
  return buildMonthStreak(habit, checks, today, created);
}

function buildDayStreak(habit: HabitLike, checks: CheckLike[], today: string, created: string): StreakResult {
  const goodByDate = new Map<string, number>();
  for (const c of checks) {
    if (c.result === 'GOOD') {
      const d = c.date.toISOString().slice(0, 10);
      goodByDate.set(d, (goodByDate.get(d) ?? 0) + 1);
    }
  }

  const locked = habit.lockedDays as string[];
  const isScheduled = (d: string) => locked.length === 0 || locked.includes(getWeekdayStr(d));
  const isMet = (d: string) => (goodByDate.get(d) ?? 0) >= habit.targetCount;

  // current: walk backwards from today
  // In strict mode today must already be met; otherwise today in-progress is skipped without breaking
  let current = 0;
  let d = today;
  let pastToday = false;
  while (d >= created) {
    if (isScheduled(d)) {
      if (isMet(d)) {
        current++;
      } else if (!pastToday && !habit.strictMode) {
        // today in-progress: skip without breaking streak
      } else {
        break;
      }
    }
    pastToday = true;
    d = addDays(d, -1);
  }

  // best: scan creation → today
  let best = 0;
  let run = 0;
  d = created;
  while (d <= today) {
    if (isScheduled(d)) {
      if (d === today && !isMet(d) && !habit.strictMode) {
        best = Math.max(best, run);
        break;
      }
      if (isMet(d)) { run++; best = Math.max(best, run); }
      else { run = 0; }
    }
    d = addDays(d, 1);
  }

  return { current, best: Math.max(best, current) };
}

function buildWeekStreak(habit: HabitLike, checks: CheckLike[], today: string, created: string): StreakResult {
  const goodByWeek = new Map<string, number>();
  for (const c of checks) {
    if (c.result === 'GOOD') {
      const ws = weekStartMon(c.date.toISOString().slice(0, 10));
      goodByWeek.set(ws, (goodByWeek.get(ws) ?? 0) + 1);
    }
  }
  const isWeekMet = (ws: string) => (goodByWeek.get(ws) ?? 0) >= habit.targetCount;

  const createdWS = weekStartMon(created);
  const currentWS = weekStartMon(today);
  const lastWS = addDays(currentWS, -7);

  let current = 0;
  let ws = lastWS;
  while (ws >= createdWS) {
    if (isWeekMet(ws)) current += 7; else break;
    ws = addDays(ws, -7);
  }

  let best = 0; let run = 0;
  ws = createdWS;
  while (ws <= lastWS) {
    if (isWeekMet(ws)) { run += 7; best = Math.max(best, run); } else { run = 0; }
    ws = addDays(ws, 7);
  }

  return { current, best: Math.max(best, current) };
}

function buildMonthStreak(habit: HabitLike, checks: CheckLike[], today: string, created: string): StreakResult {
  const goodByMonth = new Map<string, number>();
  for (const c of checks) {
    if (c.result === 'GOOD') {
      const mk = c.date.toISOString().slice(0, 7);
      goodByMonth.set(mk, (goodByMonth.get(mk) ?? 0) + 1);
    }
  }
  const isMonthMet = (mk: string) => (goodByMonth.get(mk) ?? 0) >= habit.targetCount;

  const createdMK = created.slice(0, 7);
  const currentMK = today.slice(0, 7);
  const lastMK = prevMonth(currentMK);

  let current = 0;
  let mk = lastMK;
  while (mk >= createdMK) {
    if (isMonthMet(mk)) current += daysInMonthKey(mk); else break;
    mk = prevMonth(mk);
  }

  let best = 0; let run = 0;
  mk = createdMK;
  while (mk <= lastMK) {
    if (isMonthMet(mk)) { run += daysInMonthKey(mk); best = Math.max(best, run); } else { run = 0; }
    mk = nextMonth(mk);
  }

  return { current, best: Math.max(best, current) };
}

// ─── BREAK ────────────────────────────────────────────────────────────────────

function breakStreak(habit: HabitLike, checks: CheckLike[]): StreakResult {
  const today = todayLA();
  const created = dateLA(habit.createdAt);

  // Strict mode on BREAK: treat as full abstinence regardless of targetCount
  const effectivelyAbstinent = habit.targetCount === 0 || habit.strictMode;
  if (effectivelyAbstinent) return breakAbstinenceStreak(checks, today, created);
  return breakToleranceStreak(habit, checks, today, created);
}

function breakAbstinenceStreak(checks: CheckLike[], today: string, created: string): StreakResult {
  const badDates = new Set<string>();
  for (const c of checks) {
    if (c.result === 'BAD') badDates.add(c.date.toISOString().slice(0, 10));
  }

  let current = 0;
  let d = today;
  while (d >= created) {
    if (badDates.has(d)) break;
    current++;
    d = addDays(d, -1);
  }

  let best = 0; let run = 0;
  d = created;
  while (d <= today) {
    if (badDates.has(d)) { run = 0; } else { run++; best = Math.max(best, run); }
    d = addDays(d, 1);
  }

  return { current, best: Math.max(best, current) };
}

function breakToleranceStreak(habit: HabitLike, checks: CheckLike[], today: string, created: string): StreakResult {
  if (habit.period === 'DAY') {
    const badByDate = new Map<string, number>();
    for (const c of checks) {
      if (c.result === 'BAD') {
        const d = c.date.toISOString().slice(0, 10);
        badByDate.set(d, (badByDate.get(d) ?? 0) + 1);
      }
    }
    const isOk = (d: string) => (badByDate.get(d) ?? 0) <= effectiveTarget(habit, d);

    let current = 0;
    let d = today;
    while (d >= created) { if (!isOk(d)) break; current++; d = addDays(d, -1); }

    let best = 0; let run = 0;
    d = created;
    while (d <= today) { if (isOk(d)) { run++; best = Math.max(best, run); } else { run = 0; } d = addDays(d, 1); }

    return { current, best: Math.max(best, current) };
  }

  if (habit.period === 'WEEK') {
    const badByWeek = new Map<string, number>();
    for (const c of checks) {
      if (c.result === 'BAD') {
        const ws = weekStartMon(c.date.toISOString().slice(0, 10));
        badByWeek.set(ws, (badByWeek.get(ws) ?? 0) + 1);
      }
    }
    const isOk = (ws: string) => (badByWeek.get(ws) ?? 0) <= effectiveTarget(habit, ws);

    const createdWS = weekStartMon(created);
    const currentWS = weekStartMon(today);

    let current = 0;
    let ws = currentWS;
    while (ws >= createdWS) { if (!isOk(ws)) break; current += 7; ws = addDays(ws, -7); }

    let best = 0; let run = 0;
    ws = createdWS;
    while (ws <= currentWS) { if (isOk(ws)) { run += 7; best = Math.max(best, run); } else { run = 0; } ws = addDays(ws, 7); }

    return { current, best: Math.max(best, current) };
  }

  // MONTH
  const badByMonth = new Map<string, number>();
  for (const c of checks) {
    if (c.result === 'BAD') {
      const mk = c.date.toISOString().slice(0, 7);
      badByMonth.set(mk, (badByMonth.get(mk) ?? 0) + 1);
    }
  }
  const isOk = (mk: string) => (badByMonth.get(mk) ?? 0) <= effectiveTarget(habit, mk + '-01');

  const createdMK = created.slice(0, 7);
  const currentMK = today.slice(0, 7);

  let current = 0;
  let mk = currentMK;
  while (mk >= createdMK) { if (!isOk(mk)) break; current += daysInMonthKey(mk); mk = prevMonth(mk); }

  let best = 0; let run = 0;
  mk = createdMK;
  while (mk <= currentMK) { if (isOk(mk)) { run += daysInMonthKey(mk); best = Math.max(best, run); } else { run = 0; } mk = nextMonth(mk); }

  return { current, best: Math.max(best, current) };
}
