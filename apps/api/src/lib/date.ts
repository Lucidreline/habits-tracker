const TZ = 'America/Los_Angeles';

export function todayLA(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: TZ });
}

// Convert any timestamp to a YYYY-MM-DD string in LA time.
// Use this for createdAt/updatedAt — never .toISOString().slice(0,10) on those.
export function dateLA(d: Date): string {
  return d.toLocaleDateString('en-CA', { timeZone: TZ });
}

export function parseDateUTC(dateStr: string): Date {
  return new Date(dateStr + 'T00:00:00.000Z');
}

export function addDays(dateStr: string, n: number): string {
  const d = parseDateUTC(dateStr);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function getWeekdayStr(dateStr: string): 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT' | 'SUN' {
  const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] as const;
  return DAYS[parseDateUTC(dateStr).getUTCDay()];
}

// Monday-anchored week start date string
export function weekStartMon(dateStr: string): string {
  const d = parseDateUTC(dateStr);
  const dow = d.getUTCDay(); // 0=Sun
  const offset = dow === 0 ? -6 : 1 - dow;
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}

export function prevMonth(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`;
}

export function nextMonth(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
}

export function daysInMonthKey(monthKey: string): number {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function lastDayOfMonth(monthKey: string): string {
  return `${monthKey}-${String(daysInMonthKey(monthKey)).padStart(2, '0')}`;
}

// Date object at midnight UTC for a given YYYY-MM-DD string
export function dateUTC(dateStr: string): Date {
  return parseDateUTC(dateStr);
}
