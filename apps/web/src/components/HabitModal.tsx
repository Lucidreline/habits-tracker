import { useState } from 'react';
import type { Habit, Tag, HabitType, Period, Weekday, HabitFormData } from '../types';
import { createHabit, updateHabit, createTag } from '../lib/api';
import { IconClose, IconPlus } from './Icons';

const WEEKDAYS: Weekday[] = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
const WEEKDAY_LABELS: Record<Weekday, string> = { MON: 'M', TUE: 'T', WED: 'W', THU: 'T', FRI: 'F', SAT: 'S', SUN: 'S' };

const TEMPLATES: Array<Partial<HabitFormData> & { label: string }> = [
  { label: 'Exercise', name: 'Exercise', type: 'BUILD', period: 'DAY', targetCount: 1, description: 'Daily physical activity', cue: 'Put workout clothes out the night before', response: 'Do 30+ min of movement', reward: 'Smoothie or relaxing shower' },
  { label: 'Read', name: 'Read', type: 'BUILD', period: 'DAY', targetCount: 1, description: 'Read for at least 20 minutes', cue: 'Put your book next to your bed', response: 'Read before sleep', reward: 'A sense of calm' },
  { label: 'Meditate', name: 'Meditate', type: 'BUILD', period: 'DAY', targetCount: 1, description: 'Mindfulness practice', cue: 'Morning alarm', response: '10-min guided or silent session', reward: 'Clearer head for the day' },
  { label: 'Journal', name: 'Journal', type: 'BUILD', period: 'DAY', targetCount: 1, description: 'Daily journaling', cue: 'Morning coffee or evening wind-down', response: 'Write 3 bullet points or free-form' },
  { label: 'Drink Water', name: 'Drink Water', type: 'BUILD', period: 'DAY', targetCount: 8, description: '8 glasses of water per day' },
  { label: 'Walk', name: 'Walk', type: 'BUILD', period: 'DAY', targetCount: 1, description: 'Daily walk (10+ minutes outside)' },
  { label: 'No Alcohol', name: 'No Alcohol', type: 'BREAK', period: 'WEEK', targetCount: 2, description: 'Limit alcohol to ≤2 drinks per week' },
  { label: 'No Junk Food', name: 'No Junk Food', type: 'BREAK', period: 'DAY', targetCount: 0, description: 'Avoid processed / junk food' },
  { label: 'No Social Media', name: 'No Social Media', type: 'BREAK', period: 'DAY', targetCount: 1, description: 'Max 1 social media session per day' },
  { label: 'Quit Smoking', name: 'Quit Smoking', type: 'BREAK', period: 'DAY', targetCount: 0, description: 'Abstain from cigarettes', decayEnabled: true, decayWeeks: 8 },
];

const TAG_COLORS = [
  'tag-rose', 'tag-pink', 'tag-magenta', 'tag-violet', 'tag-indigo',
  'tag-blue', 'tag-sky', 'tag-cyan', 'tag-teal', 'tag-green', 'tag-lime', 'tag-olive',
];

interface Props {
  habit?: Habit;
  tags: Tag[];
  onClose: () => void;
  onSaved: (h: Habit) => void;
  onTagCreated: (t: Tag) => void;
}

function Seg({ value, onChange, options, fill }: {
  value: string; onChange: (v: string) => void;
  options: { value: string; label: string }[]; fill?: boolean;
}) {
  return (
    <div style={{
      display: 'inline-flex', padding: 3, borderRadius: 11,
      background: 'var(--card-2)', border: '1px solid var(--hairline)',
      width: fill ? '100%' : undefined,
    }}>
      {options.map(o => (
        <button key={o.value} onClick={() => onChange(o.value)} style={{
          flex: fill ? 1 : undefined, height: 32, padding: '0 12px', borderRadius: 8,
          background: value === o.value ? 'var(--raised)' : 'transparent',
          color: value === o.value ? 'var(--fg)' : 'var(--fg-3)',
          fontSize: 13, fontWeight: 500,
          boxShadow: value === o.value ? '0 1px 2px rgba(0,0,0,0.3)' : 'none',
        }}>{o.label}</button>
      ))}
    </div>
  );
}

export function HabitModal({ habit, tags, onClose, onSaved, onTagCreated }: Props) {
  const editing = !!habit;

  const [form, setForm] = useState<HabitFormData>({
    name: habit?.name ?? '',
    type: habit?.type ?? 'BUILD',
    description: habit?.description ?? '',
    period: habit?.period ?? 'DAY',
    targetCount: habit?.targetCount ?? 1,
    lockedDays: (habit?.lockedDays ?? []) as Weekday[],
    cue: habit?.cue ?? '',
    craving: habit?.craving ?? '',
    response: habit?.response ?? '',
    reward: habit?.reward ?? '',
    tagIds: habit?.tags.map(t => t.id) ?? [],
    strictMode: habit?.strictMode ?? false,
    decayEnabled: habit?.decayEnabled ?? false,
    decayEndTarget: habit?.decayEndTarget ?? 0,
    decayWeeks: habit?.decayWeeks ?? null,
    reminderTime: habit?.reminderTime ?? null,
  });

  const [loopOpen, setLoopOpen] = useState(
    !!(habit?.cue || habit?.craving || habit?.response || habit?.reward)
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [tagSearch, setTagSearch] = useState('');
  const [newTagColor, setNewTagColor] = useState('tag-sky');
  const [showColorPicker, setShowColorPicker] = useState(false);

  const set = <K extends keyof HabitFormData>(k: K, v: HabitFormData[K]) =>
    setForm(f => ({ ...f, [k]: v }));

  function toggleLockedDay(d: Weekday) {
    setForm(f => ({
      ...f,
      lockedDays: f.lockedDays.includes(d)
        ? f.lockedDays.filter(x => x !== d)
        : [...f.lockedDays, d],
    }));
  }

  function toggleTag(id: string) {
    setForm(f => ({
      ...f,
      tagIds: f.tagIds.includes(id) ? f.tagIds.filter(x => x !== id) : [...f.tagIds, id],
    }));
  }

  async function createNewTag() {
    const name = tagSearch.trim();
    if (!name) return;
    try {
      const tag = await createTag(name, newTagColor);
      onTagCreated(tag);
      setForm(f => ({ ...f, tagIds: [...f.tagIds, tag.id] }));
      setTagSearch('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create tag');
    }
  }

  async function save() {
    if (!form.name.trim()) { setError('Name is required'); return; }
    setSaving(true);
    setError('');
    try {
      const data: HabitFormData = {
        ...form,
        targetCount: form.type === 'BREAK' && form.targetCount < 0 ? 0 : form.targetCount,
      };
      const saved = editing
        ? await updateHabit(habit.id, data)
        : await createHabit(data);
      onSaved(saved);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  }

  const filteredTags = tags.filter(t =>
    !tagSearch || t.name.toLowerCase().includes(tagSearch.toLowerCase())
  );
  const canCreateTag = tagSearch.trim() && !tags.find(t => t.name.toLowerCase() === tagSearch.trim().toLowerCase());

  // Stepper label
  const stepperLabel = form.type === 'BUILD'
    ? `${form.targetCount}× per ${form.period.toLowerCase()}`
    : form.targetCount === 0
      ? 'Full abstinence'
      : `≤${form.targetCount} slip${form.targetCount !== 1 ? 's' : ''} per ${form.period.toLowerCase()}`;

  return (
    <>
      {/* Backdrop */}
      <div onClick={onClose} style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 40,
        animation: 'fade-in 0.15s ease',
      }} />

      {/* Sheet */}
      <div style={{
        position: 'fixed', left: 0, right: 0, bottom: 0,
        background: 'var(--card)', borderRadius: '20px 20px 0 0',
        zIndex: 41, display: 'flex', flexDirection: 'column',
        maxHeight: '92dvh', animation: 'sheet-up 0.22s ease',
      }}>
        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', padding: '16px 16px 12px',
          borderBottom: '1px solid var(--hairline)', gap: 12, flexShrink: 0,
        }}>
          <button onClick={onClose} style={{ color: 'var(--fg-3)' }}><IconClose size={20} /></button>
          <div style={{ flex: 1, fontSize: 17, fontWeight: 600, letterSpacing: -0.2 }}>
            {editing ? 'Edit habit' : 'New habit'}
          </div>
          <button onClick={save} disabled={saving} style={{
            height: 36, padding: '0 16px', borderRadius: 10,
            background: 'var(--accent)', color: '#0E1A24',
            fontSize: 14, fontWeight: 600,
            opacity: saving ? 0.6 : 1,
          }}>{saving ? 'Saving…' : 'Save'}</button>
        </div>

        {/* Body */}
        <div style={{ overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          {error && (
            <div style={{ color: 'var(--bad)', fontSize: 13, padding: '8px 12px', background: 'var(--bad-soft)', borderRadius: 8 }}>
              {error}
            </div>
          )}

          {/* Templates (add-only) */}
          {!editing && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: 12, color: 'var(--fg-3)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: 0.5 }}>Start from template</label>
              <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
                {TEMPLATES.map(tpl => (
                  <button key={tpl.label} onClick={() => setForm(f => ({
                    ...f,
                    name: tpl.name ?? f.name,
                    type: tpl.type ?? f.type,
                    period: tpl.period ?? f.period,
                    targetCount: tpl.targetCount ?? f.targetCount,
                    description: tpl.description ?? f.description,
                    cue: tpl.cue ?? f.cue,
                    craving: tpl.craving ?? f.craving,
                    response: tpl.response ?? f.response,
                    reward: tpl.reward ?? f.reward,
                    decayEnabled: tpl.decayEnabled ?? f.decayEnabled,
                    decayWeeks: tpl.decayWeeks ?? f.decayWeeks,
                  }))} style={{
                    flexShrink: 0, height: 30, padding: '0 12px', borderRadius: 8,
                    background: 'var(--card-2)', border: '1px solid var(--hairline)',
                    color: 'var(--fg-2)', fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap',
                  }}>{tpl.label}</button>
                ))}
              </div>
            </div>
          )}

          {/* Name */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label style={{ fontSize: 12, color: 'var(--fg-3)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: 0.5 }}>Name</label>
            <input
              autoFocus
              value={form.name}
              onChange={e => set('name', e.target.value)}
              placeholder="Habit name"
              style={{
                background: 'var(--input)', borderRadius: 10, padding: '10px 12px',
                fontSize: 15, border: '1px solid var(--hairline)',
                color: 'var(--fg)',
              }}
            />
          </div>

          {/* Type */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label style={{ fontSize: 12, color: 'var(--fg-3)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: 0.5 }}>Type</label>
            <Seg value={form.type} onChange={v => set('type', v as HabitType)} fill
              options={[{ value: 'BUILD', label: '+ Build' }, { value: 'BREAK', label: '− Break' }]} />
          </div>

          {/* Description */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label style={{ fontSize: 12, color: 'var(--fg-3)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: 0.5 }}>Description</label>
            <textarea
              value={form.description}
              onChange={e => set('description', e.target.value)}
              placeholder="Optional"
              rows={2}
              style={{
                background: 'var(--input)', borderRadius: 10, padding: '10px 12px',
                fontSize: 14, border: '1px solid var(--hairline)', resize: 'none',
                color: 'var(--fg)',
              }}
            />
          </div>

          {/* Schedule */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <label style={{ fontSize: 12, color: 'var(--fg-3)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: 0.5 }}>Schedule</label>
            <Seg value={form.period} onChange={v => set('period', v as Period)} fill
              options={[{ value: 'DAY', label: 'Daily' }, { value: 'WEEK', label: 'Weekly' }, { value: 'MONTH', label: 'Monthly' }]} />

            {/* Target stepper */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, justifyContent: 'space-between' }}>
              <span style={{ fontSize: 14, color: 'var(--fg-2)' }}>{stepperLabel}</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button onClick={() => set('targetCount', Math.max(form.type === 'BREAK' ? 0 : 1, form.targetCount - 1))} style={{
                  width: 32, height: 32, borderRadius: 8, background: 'var(--card-2)',
                  border: '1px solid var(--hairline)', fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>−</button>
                <span style={{ fontSize: 16, fontWeight: 600, minWidth: 24, textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>
                  {form.targetCount}
                </span>
                <button onClick={() => set('targetCount', form.targetCount + 1)} style={{
                  width: 32, height: 32, borderRadius: 8, background: 'var(--card-2)',
                  border: '1px solid var(--hairline)', fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>+</button>
              </div>
            </div>

            {/* Locked weekdays (only for daily BUILD) */}
            {form.period === 'DAY' && form.type === 'BUILD' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ fontSize: 12, color: 'var(--fg-3)' }}>Lock to specific days (optional)</div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {WEEKDAYS.map(d => {
                    const on = form.lockedDays.includes(d);
                    return (
                      <button key={d} onClick={() => toggleLockedDay(d)} style={{
                        flex: 1, height: 34, borderRadius: 8,
                        background: on ? 'var(--accent-soft)' : 'var(--card-2)',
                        border: `1px solid ${on ? 'var(--accent-line)' : 'var(--hairline)'}`,
                        color: on ? 'var(--accent)' : 'var(--fg-3)',
                        fontSize: 12, fontWeight: 600,
                      }}>{WEEKDAY_LABELS[d]}</button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Reminder time */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', background: 'var(--card-2)', borderRadius: 10, border: '1px solid var(--hairline)' }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 500 }}>Daily reminder</div>
              <div style={{ fontSize: 12, color: 'var(--fg-3)', marginTop: 2 }}>Notify at this time if habit is unfinished</div>
            </div>
            <input
              type="time"
              value={form.reminderTime ?? ''}
              onChange={e => set('reminderTime', e.target.value || null)}
              style={{
                background: 'var(--input)', borderRadius: 8, padding: '6px 10px',
                fontSize: 14, border: '1px solid var(--hairline)', color: 'var(--fg)',
                colorScheme: 'dark',
              }}
            />
          </div>

          {/* v3: Strict mode */}
          <ToggleRow
            label="Strict mode"
            description={form.type === 'BUILD'
              ? 'Streak counts today only when target is already met'
              : 'Any slip breaks the streak, regardless of tolerance'}
            on={form.strictMode}
            onChange={v => set('strictMode', v)}
          />

          {/* v3: Decay (BREAK with tolerance only) */}
          {form.type === 'BREAK' && form.targetCount > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <ToggleRow
                label="Decay to abstinence"
                description="Gradually reduce the slip target to 0 over a set number of weeks"
                on={form.decayEnabled}
                onChange={v => {
                  set('decayEnabled', v);
                  if (v && !form.decayWeeks) set('decayWeeks', 8);
                }}
              />
              {form.decayEnabled && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '10px 12px', background: 'var(--card-2)', borderRadius: 10, border: '1px solid var(--hairline)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: 13, color: 'var(--fg-2)' }}>
                      Reach 0 slips after {form.decayWeeks ?? 8} weeks
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <button onClick={() => set('decayWeeks', Math.max(2, (form.decayWeeks ?? 8) - 1))} style={{
                        width: 28, height: 28, borderRadius: 7, background: 'var(--input)',
                        border: '1px solid var(--hairline)', fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}>−</button>
                      <span style={{ fontSize: 15, fontWeight: 600, minWidth: 20, textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>
                        {form.decayWeeks ?? 8}
                      </span>
                      <button onClick={() => set('decayWeeks', Math.min(52, (form.decayWeeks ?? 8) + 1))} style={{
                        width: 28, height: 28, borderRadius: 7, background: 'var(--input)',
                        border: '1px solid var(--hairline)', fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}>+</button>
                    </div>
                  </div>
                  <DecayPreview start={form.targetCount} end={form.decayEndTarget} weeks={form.decayWeeks ?? 8} />
                </div>
              )}
            </div>
          )}

          {/* Tags */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <label style={{ fontSize: 12, color: 'var(--fg-3)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: 0.5 }}>Tags</label>

            {/* Selected tags */}
            {form.tagIds.length > 0 && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {form.tagIds.map(id => {
                  const tag = tags.find(t => t.id === id);
                  if (!tag) return null;
                  const color = `var(--${tag.color})`;
                  return (
                    <button key={id} onClick={() => toggleTag(id)} style={{
                      display: 'inline-flex', alignItems: 'center', gap: 5,
                      padding: '3px 8px', borderRadius: 999,
                      background: `color-mix(in oklab, ${color} 22%, transparent)`,
                      border: `1px solid color-mix(in oklab, ${color} 50%, transparent)`,
                      color, fontSize: 12, fontWeight: 500,
                    }}>
                      {tag.name} <IconClose size={12} />
                    </button>
                  );
                })}
              </div>
            )}

            {/* Search/create */}
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <div style={{
                flex: 1, display: 'flex', alignItems: 'center',
                background: 'var(--input)', borderRadius: 10, padding: '0 10px',
                border: '1px solid var(--hairline)', height: 38,
              }}>
                <input
                  value={tagSearch}
                  onChange={e => setTagSearch(e.target.value)}
                  placeholder="Search or create tag…"
                  style={{ flex: 1, fontSize: 14, color: 'var(--fg)' }}
                  onKeyDown={e => e.key === 'Enter' && canCreateTag && createNewTag()}
                />
              </div>
              {canCreateTag && (
                <button onClick={() => setShowColorPicker(v => !v)} style={{
                  width: 32, height: 32, borderRadius: 8,
                  background: `var(--${newTagColor})`,
                  flexShrink: 0, border: '2px solid rgba(255,255,255,0.2)',
                }} />
              )}
              {canCreateTag && (
                <button onClick={createNewTag} style={{
                  height: 38, padding: '0 14px', borderRadius: 10,
                  background: 'var(--accent)', color: '#0E1A24',
                  fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0,
                }}><IconPlus size={14} /> Create</button>
              )}
            </div>

            {/* Color picker */}
            {showColorPicker && canCreateTag && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', padding: '8px 0' }}>
                {TAG_COLORS.map(c => (
                  <button key={c} onClick={() => { setNewTagColor(c); setShowColorPicker(false); }} style={{
                    width: 28, height: 28, borderRadius: 8,
                    background: `var(--${c})`,
                    border: newTagColor === c ? '2px solid rgba(255,255,255,0.7)' : '2px solid transparent',
                  }} />
                ))}
              </div>
            )}

            {/* Suggestions */}
            {filteredTags.length > 0 && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {filteredTags.filter(t => !form.tagIds.includes(t.id)).map(tag => {
                  const color = `var(--${tag.color})`;
                  return (
                    <button key={tag.id} onClick={() => toggleTag(tag.id)} style={{
                      display: 'inline-flex', alignItems: 'center', gap: 5,
                      padding: '3px 8px', borderRadius: 999,
                      background: `color-mix(in oklab, ${color} 12%, transparent)`,
                      border: '1px solid transparent', color, fontSize: 12, fontWeight: 500,
                    }}>{tag.name}</button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Habit loop (collapsible) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <button onClick={() => setLoopOpen(v => !v)} style={{
              display: 'flex', alignItems: 'center', gap: 6,
              fontSize: 12, color: 'var(--fg-3)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: 0.5,
            }}>
              <span style={{
                display: 'inline-flex', width: 18, height: 18, borderRadius: 5,
                background: 'var(--card-2)', alignItems: 'center', justifyContent: 'center',
                fontSize: 14, color: 'var(--fg-2)', transform: loopOpen ? 'rotate(90deg)' : undefined, transition: 'transform 0.15s',
              }}>›</span>
              Habit loop
            </button>
            {loopOpen && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {([
                  { key: 'cue' as const, label: 'Cue', placeholder: 'What triggers this habit?' },
                  { key: 'craving' as const, label: 'Craving', placeholder: 'What do you want from it?' },
                  { key: 'response' as const, label: 'Response', placeholder: 'The actual habit action' },
                  { key: 'reward' as const, label: 'Reward', placeholder: 'What do you get from doing it?' },
                ] as const).map(({ key, label, placeholder }) => (
                  <div key={key} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <label style={{ fontSize: 11.5, color: 'var(--fg-3)', fontWeight: 500 }}>{label}</label>
                    <input
                      value={form[key]}
                      onChange={e => set(key, e.target.value)}
                      placeholder={placeholder}
                      style={{
                        background: 'var(--input)', borderRadius: 8, padding: '8px 10px',
                        fontSize: 13.5, border: '1px solid var(--hairline)', color: 'var(--fg)',
                      }}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Bottom padding */}
          <div style={{ height: 16 }} />
        </div>
      </div>
    </>
  );
}

function ToggleRow({ label, description, on, onChange }: {
  label: string;
  description: string;
  on: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px',
      background: 'var(--card-2)', borderRadius: 10, border: '1px solid var(--hairline)',
    }}>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 14, fontWeight: 500 }}>{label}</div>
        <div style={{ fontSize: 12, color: 'var(--fg-3)', marginTop: 2 }}>{description}</div>
      </div>
      <button
        onClick={() => onChange(!on)}
        style={{
          width: 44, height: 26, borderRadius: 13, flexShrink: 0,
          background: on ? 'var(--accent)' : 'var(--hairline-2)',
          position: 'relative', transition: 'background .15s',
        }}
      >
        <span style={{
          position: 'absolute', top: 3, left: on ? 21 : 3,
          width: 20, height: 20, borderRadius: 10,
          background: on ? '#0E1A24' : 'var(--fg-2)',
          transition: 'left .15s',
        }} />
      </button>
    </div>
  );
}

function DecayPreview({ start, end, weeks }: { start: number; end: number; weeks: number }) {
  const steps = Math.min(weeks, 8);
  const targets = Array.from({ length: steps }, (_, i) => {
    const progress = Math.min(1, i / weeks);
    return Math.max(end, Math.round(start + progress * (end - start)));
  });

  return (
    <div>
      <div style={{ fontSize: 11, color: 'var(--fg-4)', marginBottom: 6 }}>Preview (first {steps} weeks)</div>
      <div style={{ display: 'flex', gap: 4, alignItems: 'flex-end', height: 32 }}>
        {targets.map((t, i) => {
          const h = start > 0 ? Math.max(4, (t / start) * 28) : 4;
          return (
            <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
              <div style={{
                width: '100%', height: h, borderRadius: 3,
                background: t === 0 ? 'var(--good)' : 'var(--accent)',
              }} />
              <span style={{ fontSize: 9, color: 'var(--fg-4)', fontVariantNumeric: 'tabular-nums' }}>{t}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
