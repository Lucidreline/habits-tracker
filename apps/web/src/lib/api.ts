import type { Habit, HabitDetail, Tag, Reflection, GlobalReflection, AppSettings, HabitFormData, CheckResult, AnalyticsData } from '../types';

const BASE = '/api';

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  if (!r.ok) {
    const err = await r.json().catch(() => ({ error: r.statusText }));
    throw new Error(err?.error ?? r.statusText);
  }
  return r.json() as Promise<T>;
}

// ─── Habits ──────────────────────────────────────────────────────────────────
export const getHabits = () => req<Habit[]>('/habits');
export const getHabit = (id: string) => req<HabitDetail>(`/habits/${id}`);
export const createHabit = (data: HabitFormData) =>
  req<Habit>('/habits', { method: 'POST', body: JSON.stringify(data) });
export const updateHabit = (id: string, data: Partial<HabitFormData>) =>
  req<Habit>(`/habits/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
export const deleteHabit = (id: string) =>
  req<{ id: string }>(`/habits/${id}`, { method: 'DELETE' });
export const archiveHabit = (id: string) =>
  req<Habit>(`/habits/${id}/archive`, { method: 'PATCH' });
export const favoriteHabit = (id: string) =>
  req<{ id: string; favorite: boolean }>(`/habits/${id}/favorite`, { method: 'PATCH' });
export const reorderHabits = (items: { id: string; sortOrder: number }[]) =>
  req<{ ok: boolean }>('/habits/reorder/batch', { method: 'PATCH', body: JSON.stringify(items) });

// ─── Checks ──────────────────────────────────────────────────────────────────
export const addCheck = (habitId: string, date: string, result: CheckResult) =>
  req('/habits/' + habitId + '/checks', {
    method: 'POST',
    body: JSON.stringify({ date, result }),
  });
export const deleteCheck = (checkId: string) =>
  req<{ id: string }>(`/checks/${checkId}`, { method: 'DELETE' });

// ─── Tags ────────────────────────────────────────────────────────────────────
export const getTags = () => req<Tag[]>('/tags');
export const createTag = (name: string, color: string) =>
  req<Tag>('/tags', { method: 'POST', body: JSON.stringify({ name, color }) });
export const updateTag = (id: string, data: { name?: string; color?: string }) =>
  req<Tag>(`/tags/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
export const deleteTag = (id: string) =>
  req<{ id: string }>(`/tags/${id}`, { method: 'DELETE' });

// ─── Reflections ─────────────────────────────────────────────────────────────
export const addReflection = (habitId: string, body: string) =>
  req<Reflection>(`/habits/${habitId}/reflections`, {
    method: 'POST',
    body: JSON.stringify({ body }),
  });
export const updateReflection = (id: string, body: string) =>
  req<Reflection>(`/reflections/${id}`, { method: 'PATCH', body: JSON.stringify({ body }) });
export const deleteReflection = (id: string) =>
  req<{ id: string }>(`/reflections/${id}`, { method: 'DELETE' });

// ─── Settings ────────────────────────────────────────────────────────────────
export const getSettings = () => req<AppSettings>('/settings');
export const updateSettings = (data: Partial<AppSettings>) =>
  req<AppSettings>('/settings', { method: 'PATCH', body: JSON.stringify(data) });

// ─── Analytics ───────────────────────────────────────────────────────────────
export const getAnalytics = (range: 7 | 30 | 90 | 365) =>
  req<AnalyticsData>(`/analytics?range=${range}`);

// ─── Global reflections ───────────────────────────────────────────────────────
export const getGlobalReflections = (params: {
  keyword?: string;
  tags?: string[];
  type?: 'BUILD' | 'BREAK' | '';
  includeArchived?: boolean;
}) => {
  const q = new URLSearchParams();
  if (params.keyword) q.set('keyword', params.keyword);
  if (params.tags?.length) params.tags.forEach(t => q.append('tags', t));
  if (params.type) q.set('type', params.type);
  if (params.includeArchived) q.set('includeArchived', 'true');
  return req<GlobalReflection[]>(`/reflections?${q.toString()}`);
};

// ─── Tag merge ───────────────────────────────────────────────────────────────
export const mergeTag = (id: string, into: string) =>
  req<Tag>(`/tags/${id}/merge`, { method: 'POST', body: JSON.stringify({ into }) });
