export type HabitType = 'BUILD' | 'BREAK';
export type Period = 'DAY' | 'WEEK' | 'MONTH';
export type Weekday = 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT' | 'SUN';
export type CheckResult = 'GOOD' | 'BAD';

export interface Tag {
  id: string;
  name: string;
  color: string; // e.g. "tag-sky" — use as var(--tag-sky)
  usageCount?: number;
  createdAt?: string;
}

export interface TodayCheck {
  id: string;
  date: string;
  result: CheckResult;
  isAuto: boolean;
}

export interface Habit {
  id: string;
  name: string;
  type: HabitType;
  description: string | null;
  period: Period;
  targetCount: number;
  lockedDays: Weekday[];
  cue: string | null;
  craving: string | null;
  response: string | null;
  reward: string | null;
  archived: boolean;
  favorite: boolean;
  sortOrder: number;
  strictMode: boolean;
  decayEnabled: boolean;
  decayEndTarget: number;
  decayWeeks: number | null;
  reminderTime: string | null;
  createdAt: string;
  updatedAt: string;
  tags: Tag[];
  todayChecks: TodayCheck[];
  todayProgress: number;
  todayTarget: number;
  todayResult: CheckResult | null;
  currentStreak: number;
  bestStreak: number;
}

export interface HabitDetail extends Habit {
  history: (number | null)[];
  reflections: Reflection[];
}

export interface Reflection {
  id: string;
  habitId: string;
  body: string;
  createdAt: string;
}

export interface AppSettings {
  id: number;
  weekStartsOn: Weekday;
  timezone: string;
  cardSortMode: string;
  analyticsFilters: unknown;
  pinnedGraphs: string[];
  updatedAt: string;
}

export interface AnalyticsData {
  range: number;
  rangeStart: string;
  completionOverTime: { date: string; rate: number; total: number; done: number }[];
  byTag: { tag: Tag; rate: number; habitCount: number }[];
  buildVsBreak: {
    build: { rate: number; habitDays: number };
    break: { rate: number; habitDays: number };
  };
  byDayOfWeek: { day: string; rate: number; count: number }[];
  ranking: { id: string; name: string; type: HabitType; rate: number; score: number }[];
  aggregateHistory: (number | null)[];
}

export interface GlobalReflection extends Reflection {
  habit: {
    id: string;
    name: string;
    type: HabitType;
    archived: boolean;
    tags: Tag[];
  };
}

export interface HabitFormData {
  name: string;
  type: HabitType;
  description: string;
  period: Period;
  targetCount: number;
  lockedDays: Weekday[];
  cue: string;
  craving: string;
  response: string;
  reward: string;
  tagIds: string[];
  strictMode: boolean;
  decayEnabled: boolean;
  decayEndTarget: number;
  decayWeeks: number | null;
  reminderTime: string | null;
}
