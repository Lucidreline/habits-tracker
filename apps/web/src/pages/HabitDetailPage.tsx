import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getHabit, archiveHabit, deleteHabit, addReflection, updateReflection, deleteReflection, addCheck, deleteCheck } from '../lib/api';
import type { HabitDetail, Reflection } from '../types';
import { PageHeader } from '../components/PageHeader';
import { TypeBadge } from '../components/TypeBadge';
import { TagChip } from '../components/TagChip';
import { StreakPill } from '../components/StreakPill';
import { ContributionChart } from '../components/ContributionChart';
import { HabitModal } from '../components/HabitModal';
import { useTags } from '../hooks/useTags';
import {
  IconMore, IconEdit, IconArchive, IconTrash, IconSend, IconCheck, IconPlus, IconSlash,
} from '../components/Icons';

function todayLA() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' });
}

const LOOP_ITEMS = [
  { key: 'cue' as const, label: 'CUE', abbr: 'CU', color: 'oklch(0.72 0.13 235)' },
  { key: 'craving' as const, label: 'CRAVING', abbr: 'CR', color: 'oklch(0.72 0.13 295)' },
  { key: 'response' as const, label: 'RESPONSE', abbr: 'RE', color: 'oklch(0.72 0.13 155)' },
  { key: 'reward' as const, label: 'REWARD', abbr: 'RW', color: 'oklch(0.78 0.14 60)' },
];

export default function HabitDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { tags, setTags } = useTags();

  const [habit, setHabit] = useState<HabitDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [reflectionDraft, setReflectionDraft] = useState('');
  const [editingReflection, setEditingReflection] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');

  // backfill date picker
  const [backfillDate, setBackfillDate] = useState('');
  const [backfillResult, setBackfillResult] = useState<'GOOD' | 'BAD'>('GOOD');

  const load = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      const h = await getHabit(id);
      setHabit(h);
    } catch {
      navigate('/');
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => { load(); }, [load]);

  if (loading || !habit) {
    return (
      <div className="habits-app">
        <PageHeader title="" back={() => navigate('/')} />
        <div className="scroll" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 40, color: 'var(--fg-3)' }}>
          Loading…
        </div>
      </div>
    );
  }

  // After the loading guard above, habit is guaranteed non-null
  // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
  const h = habit!;
  const isBuild = h.type === 'BUILD';
  const today = todayLA();

  // Today's checks
  const todayChecks = (h.todayChecks ?? []);
  const todayGood = todayChecks.filter(c => c.result === 'GOOD');

  async function handleQuickCheck() {
    if (isBuild) {
      if (h.todayProgress >= h.todayTarget && h.todayTarget > 0) {
        const lastGood = [...todayGood].reverse()[0];
        if (lastGood) { await deleteCheck(lastGood.id); }
      } else {
        await addCheck(h.id, today, 'GOOD');
      }
    } else {
      const goodCheck = todayGood[0];
      if (goodCheck) { await deleteCheck(goodCheck.id); }
      else { await addCheck(h.id, today, 'GOOD'); }
    }
    load();
  }

  async function handleBackfill() {
    if (!backfillDate) return;
    await addCheck(h.id, backfillDate, backfillResult);
    setBackfillDate('');
    load();
  }

  async function handleArchive() {
    await archiveHabit(h.id);
    navigate('/');
  }

  async function handleDelete() {
    if (!confirm(`Delete "${h.name}"? This cannot be undone.`)) return;
    await deleteHabit(h.id);
    navigate('/');
  }

  async function handleAddReflection() {
    if (!reflectionDraft.trim()) return;
    await addReflection(h.id, reflectionDraft.trim());
    setReflectionDraft('');
    load();
  }

  async function handleSaveReflection(id: string) {
    if (!editDraft.trim()) return;
    await updateReflection(id, editDraft.trim());
    setEditingReflection(null);
    load();
  }

  async function handleDeleteReflection(id: string) {
    await deleteReflection(id);
    load();
  }

  const periodLabel = `${h.period.charAt(0) + h.period.slice(1).toLowerCase()} · ${h.targetCount}×`;

  return (
    <div className="habits-app">
      <PageHeader
        title=""
        back={() => navigate('/')}
        actions={
          <div style={{ position: 'relative' }}>
            <button
              onClick={() => setMenuOpen(v => !v)}
              style={{ width: 36, height: 36, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--fg-2)' }}
            >
              <IconMore size={20} />
            </button>
            {menuOpen && (
              <>
                <div onClick={() => setMenuOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 10 }} />
                <div style={{
                  position: 'absolute', right: 0, top: 40, zIndex: 20,
                  background: 'var(--card-2)', borderRadius: 12, border: '1px solid var(--hairline)',
                  padding: 4, minWidth: 160, boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
                }}>
                  {[
                    { label: 'Edit', icon: <IconEdit size={15} />, action: () => { setEditOpen(true); setMenuOpen(false); } },
                    { label: h.archived ? 'Unarchive' : 'Archive', icon: <IconArchive size={15} />, action: handleArchive },
                    { label: 'Delete', icon: <IconTrash size={15} />, action: handleDelete, danger: true },
                  ].map(item => (
                    <button key={item.label} onClick={item.action} style={{
                      display: 'flex', alignItems: 'center', gap: 10, width: '100%',
                      padding: '10px 12px', borderRadius: 8,
                      color: item.danger ? 'var(--bad)' : 'var(--fg)',
                      fontSize: 14, fontWeight: 500,
                    }}>
                      {item.icon}{item.label}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        }
      />

      <div className="scroll">
        <div style={{ padding: '0 16px 24px', display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* Hero */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <TypeBadge type={h.type} />
              <span style={{ fontSize: 12, color: 'var(--fg-3)', fontWeight: 500 }}>{periodLabel}</span>
            </div>
            <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: -0.5, margin: 0 }}>{h.name}</h1>
            {h.description && <p style={{ fontSize: 14, color: 'var(--fg-2)', margin: 0, lineHeight: 1.5 }}>{h.description}</p>}
            {h.tags.length > 0 && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {h.tags.map(t => <TagChip key={t.id} tag={t} size="sm" />)}
              </div>
            )}
          </div>

          {/* Today quick-check */}
          <div style={{
            background: 'var(--card)', borderRadius: 16, padding: '14px 16px',
            border: '1px solid var(--hairline)', display: 'flex', alignItems: 'center', gap: 12,
          }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12, color: 'var(--fg-3)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: 0.5 }}>Today</div>
              <div style={{ fontSize: 16, fontWeight: 600, marginTop: 2 }}>
                {isBuild
                  ? h.todayTarget === 0
                    ? 'Not scheduled'
                    : `${h.todayProgress} / ${h.todayTarget}`
                  : h.todayResult === 'GOOD'
                    ? 'Avoided ✓'
                    : h.todayResult === 'BAD'
                      ? 'Slipped'
                      : 'Pending'}
              </div>
            </div>
            {!(isBuild && h.todayTarget === 0) && (
              <button onClick={handleQuickCheck} style={{
                width: 44, height: 44, borderRadius: 12, flexShrink: 0,
                background: (isBuild ? h.todayProgress >= h.todayTarget : h.todayResult === 'GOOD')
                  ? 'var(--good-soft)' : 'var(--card-2)',
                border: '1px solid var(--hairline-2)',
                color: (isBuild ? h.todayProgress >= h.todayTarget : h.todayResult === 'GOOD')
                  ? 'var(--good)' : 'var(--fg-2)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                {(isBuild ? h.todayProgress >= h.todayTarget && h.todayTarget > 0 : h.todayResult === 'GOOD')
                  ? <IconCheck size={20} />
                  : isBuild ? <IconPlus size={20} /> : <IconSlash size={19} />}
              </button>
            )}
          </div>

          {/* Streak cards */}
          <div style={{ display: 'flex', gap: 10 }}>
            <div style={{
              flex: 1, background: 'var(--card)', borderRadius: 14, padding: '14px 16px',
              border: '1px solid var(--hairline)',
            }}>
              <div style={{ fontSize: 11, color: 'var(--fg-3)', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 500 }}>Current</div>
              <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: -0.5, marginTop: 2, fontVariantNumeric: 'tabular-nums', display: 'flex', alignItems: 'center', gap: 8 }}>
                <StreakPill count={h.currentStreak} />
                <span>days</span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--fg-3)', marginTop: 1 }}>
                {h.currentStreak > 0 ? 'Keep going!' : 'Start today'}
              </div>
            </div>
            <div style={{
              flex: 1, background: 'var(--card)', borderRadius: 14, padding: '14px 16px',
              border: '1px solid var(--hairline)',
            }}>
              <div style={{ fontSize: 11, color: 'var(--fg-3)', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 500 }}>Best</div>
              <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: -0.5, marginTop: 2, fontVariantNumeric: 'tabular-nums' }}>
                {h.bestStreak}d
              </div>
              <div style={{ fontSize: 12, color: 'var(--fg-3)', marginTop: 1 }}>All-time</div>
            </div>
          </div>

          {/* Decay progress (BREAK with decay enabled) */}
          {h.type === 'BREAK' && h.decayEnabled && h.decayWeeks && (
            <DecayProgress habit={h} />
          )}

          {/* Contribution chart */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 12, color: 'var(--fg-3)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: 0.5 }}>Year</div>
            <div style={{ background: 'var(--card)', borderRadius: 14, padding: '14px', border: '1px solid var(--hairline)' }}>
              <ContributionChart history={h.history} type={h.type} />
            </div>
          </div>

          {/* Habit loop */}
          {LOOP_ITEMS.some(({ key }) => h[key]) && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: 12, color: 'var(--fg-3)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: 0.5 }}>Habit loop</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {LOOP_ITEMS.filter(({ key }) => h[key]).map(({ key, label, abbr, color }) => (
                  <div key={key} style={{
                    display: 'flex', gap: 12, padding: '12px 14px',
                    background: 'var(--card)', borderRadius: 14,
                    border: '1px solid var(--hairline)',
                  }}>
                    <div style={{
                      width: 28, height: 28, borderRadius: 8, flexShrink: 0,
                      background: `color-mix(in oklab, ${color} 16%, transparent)`,
                      color, fontSize: 11, fontWeight: 700, letterSpacing: 0.5,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>{abbr}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 11, color: 'var(--fg-3)', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 500 }}>{label}</div>
                      <div style={{ fontSize: 13.5, color: 'var(--fg)', lineHeight: 1.45, marginTop: 2 }}>{h[key]}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Backfill */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 12, color: 'var(--fg-3)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: 0.5 }}>Log past day</div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input
                type="date"
                value={backfillDate}
                max={today}
                onChange={e => setBackfillDate(e.target.value)}
                style={{
                  flex: 1, background: 'var(--input)', borderRadius: 10, padding: '8px 10px',
                  fontSize: 14, border: '1px solid var(--hairline)', color: 'var(--fg)',
                }}
              />
              {!isBuild && (
                <select
                  value={backfillResult}
                  onChange={e => setBackfillResult(e.target.value as 'GOOD' | 'BAD')}
                  style={{
                    background: 'var(--input)', borderRadius: 10, padding: '8px 10px',
                    fontSize: 14, border: '1px solid var(--hairline)', color: 'var(--fg)',
                  }}
                >
                  <option value="GOOD">Avoided</option>
                  <option value="BAD">Slipped</option>
                </select>
              )}
              <button onClick={handleBackfill} disabled={!backfillDate} style={{
                height: 38, padding: '0 14px', borderRadius: 10,
                background: backfillDate ? 'var(--accent)' : 'var(--card-2)',
                color: backfillDate ? '#0E1A24' : 'var(--fg-3)',
                fontSize: 13, fontWeight: 600,
              }}>Log</button>
            </div>
          </div>

          {/* Reflections */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 12, color: 'var(--fg-3)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: 0.5 }}>Reflections</div>

            {/* Input */}
            <div style={{
              display: 'flex', gap: 8, alignItems: 'flex-end',
              background: 'var(--card)', borderRadius: 14, padding: '10px 12px',
              border: '1px solid var(--hairline)',
            }}>
              <textarea
                value={reflectionDraft}
                onChange={e => setReflectionDraft(e.target.value)}
                placeholder="Add a reflection…"
                rows={2}
                style={{
                  flex: 1, fontSize: 14, color: 'var(--fg)', resize: 'none',
                  lineHeight: 1.5,
                }}
                onKeyDown={e => {
                  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleAddReflection();
                }}
              />
              <button onClick={handleAddReflection} disabled={!reflectionDraft.trim()} style={{
                color: reflectionDraft.trim() ? 'var(--accent)' : 'var(--fg-4)',
                padding: 4,
              }}>
                <IconSend size={18} />
              </button>
            </div>

            {/* Feed */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {h.reflections.map(r => (
                <ReflectionItem
                  key={r.id}
                  reflection={r}
                  editing={editingReflection === r.id}
                  draft={editDraft}
                  onEdit={() => { setEditingReflection(r.id); setEditDraft(r.body); }}
                  onDraftChange={setEditDraft}
                  onSave={() => handleSaveReflection(r.id)}
                  onCancel={() => setEditingReflection(null)}
                  onDelete={() => handleDeleteReflection(r.id)}
                />
              ))}
              {h.reflections.length === 0 && (
                <div style={{ color: 'var(--fg-4)', fontSize: 13, textAlign: 'center', padding: '16px 0' }}>
                  No reflections yet
                </div>
              )}
            </div>
          </div>

        </div>
      </div>

      {editOpen && (
        <HabitModal
          habit={h}
          tags={tags}
          onClose={() => setEditOpen(false)}
          onSaved={saved => { setHabit({ ...h, ...saved }); load(); }}
          onTagCreated={t => setTags(prev => [...prev, t])}
        />
      )}
    </div>
  );
}

function DecayProgress({ habit }: { habit: { createdAt: string; targetCount: number; decayEndTarget: number; decayWeeks: number | null } }) {
  const weeks = habit.decayWeeks ?? 8;
  const msPerWeek = 7 * 24 * 60 * 60 * 1000;
  const weeksSince = Math.floor((Date.now() - new Date(habit.createdAt).getTime()) / msPerWeek);
  const progress = Math.min(1, weeksSince / weeks);
  const current = Math.max(habit.decayEndTarget, Math.round(habit.targetCount + progress * (habit.decayEndTarget - habit.targetCount)));
  const pct = Math.round(progress * 100);
  const done = current <= habit.decayEndTarget;

  return (
    <div style={{ background: 'var(--card)', borderRadius: 14, padding: '14px 16px', border: '1px solid var(--hairline)', display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ fontSize: 11, color: 'var(--fg-3)', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 500 }}>Decay progress</div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
        <span style={{ fontSize: 22, fontWeight: 700, letterSpacing: -0.5, color: done ? 'var(--good)' : 'var(--fg)', fontVariantNumeric: 'tabular-nums' }}>
          {current}
        </span>
        <span style={{ fontSize: 13, color: 'var(--fg-3)' }}>
          {done ? 'reached abstinence ✓' : `slip${current !== 1 ? 's' : ''} allowed · week ${Math.min(weeksSince, weeks)} of ${weeks}`}
        </span>
      </div>
      <div style={{ height: 6, borderRadius: 3, background: 'var(--card-2)', overflow: 'hidden' }}>
        <div style={{
          height: '100%',
          width: `${pct}%`,
          background: done ? 'var(--good)' : 'var(--accent)',
          borderRadius: 3, transition: 'width .4s',
        }} />
      </div>
      <div style={{ fontSize: 11, color: 'var(--fg-4)' }}>
        {done ? 'Full abstinence achieved' : `${100 - pct}% remaining — started at ${habit.targetCount} slips`}
      </div>
    </div>
  );
}

function ReflectionItem({ reflection, editing, draft, onEdit, onDraftChange, onSave, onCancel, onDelete }: {
  reflection: Reflection;
  editing: boolean;
  draft: string;
  onEdit: () => void;
  onDraftChange: (v: string) => void;
  onSave: () => void;
  onCancel: () => void;
  onDelete: () => void;
}) {
  const date = new Date(reflection.createdAt).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/Los_Angeles',
  });

  return (
    <div style={{
      background: 'var(--card)', borderRadius: 14, padding: '12px 14px',
      border: '1px solid var(--hairline)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
        <span style={{ fontSize: 11.5, color: 'var(--fg-3)', flex: 1 }}>{date}</span>
        {!editing && (
          <>
            <button onClick={onEdit} style={{ color: 'var(--fg-3)', padding: 2 }}>
              <IconEdit size={14} />
            </button>
            <button onClick={onDelete} style={{ color: 'var(--fg-3)', padding: 2 }}>
              <IconTrash size={14} />
            </button>
          </>
        )}
      </div>
      {editing ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <textarea
            value={draft}
            onChange={e => onDraftChange(e.target.value)}
            rows={3}
            autoFocus
            style={{
              width: '100%', background: 'var(--input)', borderRadius: 8, padding: '8px 10px',
              fontSize: 14, border: '1px solid var(--hairline)', color: 'var(--fg)', resize: 'none',
            }}
          />
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button onClick={onCancel} style={{ fontSize: 13, color: 'var(--fg-3)', padding: '4px 10px' }}>Cancel</button>
            <button onClick={onSave} style={{
              fontSize: 13, fontWeight: 600, color: 'var(--accent)',
              padding: '4px 10px', background: 'var(--accent-soft)', borderRadius: 6,
            }}>Save</button>
          </div>
        </div>
      ) : (
        <p style={{ fontSize: 13.5, color: 'var(--fg)', lineHeight: 1.5, margin: 0 }}>{reflection.body}</p>
      )}
    </div>
  );
}
