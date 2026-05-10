import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DndContext, closestCenter, PointerSensor, useSensor, useSensors,
} from '@dnd-kit/core';
import {
  SortableContext, verticalListSortingStrategy, arrayMove,
} from '@dnd-kit/sortable';
import type { DragEndEvent } from '@dnd-kit/core';

import { useHabits } from '../hooks/useHabits';
import { useTags } from '../hooks/useTags';
import { useNotifications } from '../hooks/useNotifications';
import { HabitCard } from '../components/HabitCard';
import { HabitModal } from '../components/HabitModal';
import { TagChip } from '../components/TagChip';
import { PageHeader } from '../components/PageHeader';
import { IconPlus, IconSearch, IconClose, IconArchive } from '../components/Icons';
import { reorderHabits } from '../lib/api';
import type { Habit, Tag } from '../types';

export default function TodayPage() {
  const { habits, setHabits, loading, refresh } = useHabits();
  const { tags, setTags } = useTags();
  const navigate = useNavigate();
  useNotifications(habits);

  const [search, setSearch] = useState('');
  const [activeTags, setActiveTags] = useState<string[]>([]);
  const [todayOnly, setTodayOnly] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [addOpen, setAddOpen] = useState(false);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  const visible = useMemo(() => {
    let list = habits.filter(h => showArchived || !h.archived);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(h => h.name.toLowerCase().includes(q));
    }
    if (activeTags.length) {
      list = list.filter(h => h.tags.some(t => activeTags.includes(t.id)));
    }
    if (todayOnly) {
      list = list.filter(h => h.type === 'BREAK' || h.todayTarget > 0);
    }
    return [...list].sort((a, b) => {
      if (a.favorite !== b.favorite) return b.favorite ? 1 : -1;
      return a.sortOrder - b.sortOrder;
    });
  }, [habits, search, activeTags, todayOnly, showArchived]);

  const scheduledToday = habits.filter(h => !h.archived && (h.type === 'BREAK' || h.todayTarget > 0));
  const doneToday = scheduledToday.filter(h =>
    h.type === 'BREAK' ? h.todayResult === 'GOOD' : h.todayProgress >= h.todayTarget
  ).length;
  const pct = scheduledToday.length ? Math.round((doneToday / scheduledToday.length) * 100) : 0;
  const bestStreak = habits.reduce((best, h) => h.currentStreak > best ? h.currentStreak : best, 0);
  const bestStreakHabit = habits.find(h => h.currentStreak === bestStreak && bestStreak > 0);

  const tagsInUse = tags.filter(t => habits.some(h => h.tags.some(ht => ht.id === t.id)));

  function toggleTag(id: string) {
    setActiveTags(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIdx = habits.findIndex(h => h.id === active.id);
    const newIdx = habits.findIndex(h => h.id === over.id);
    if (oldIdx === -1 || newIdx === -1) return;
    const reordered = arrayMove(habits, oldIdx, newIdx);
    setHabits(reordered);
    const updates = reordered.map((h, i) => ({ id: h.id, sortOrder: i }));
    await reorderHabits(updates).catch(() => refresh());
  }

  function handleSaved(h: Habit) {
    setHabits(prev => {
      const idx = prev.findIndex(x => x.id === h.id);
      return idx >= 0 ? prev.map(x => x.id === h.id ? h : x) : [h, ...prev];
    });
    refresh();
  }

  function handleTagCreated(t: Tag) {
    setTags(prev => [...prev, t]);
  }

  return (
    <div className="habits-app">
      <PageHeader
        title="Today"
        large
        actions={
          <button
            onClick={() => setAddOpen(true)}
            style={{
              height: 40, padding: '0 14px', borderRadius: 12,
              background: 'var(--accent)', color: '#0E1A24',
              fontSize: 14, fontWeight: 600,
              display: 'inline-flex', alignItems: 'center', gap: 6,
            }}
          >
            <IconPlus size={16} /> New
          </button>
        }
      />

      <div className="scroll">
        <div style={{ padding: '14px 16px 0', display: 'flex', flexDirection: 'column', gap: 14 }}>

          {/* Summary strip */}
          <div style={{ display: 'flex', gap: 10 }}>
            <SummaryTile label="Today" value={`${pct}%`} sub={`${doneToday}/${scheduledToday.length} done`} progress={pct / 100} />
            <SummaryTile label="Best streak" value={`${bestStreak}d`} sub={bestStreakHabit?.name ?? '—'} flame />
          </div>

          {/* Search */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8,
            background: 'var(--card-2)', borderRadius: 12,
            padding: '0 12px', height: 40,
            border: '1px solid var(--hairline)',
          }}>
            <IconSearch size={17} style={{ color: 'var(--fg-3)', flexShrink: 0 }} />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search habits"
              style={{ flex: 1, fontSize: 14.5, color: 'var(--fg)' }}
            />
            {search && (
              <button onClick={() => setSearch('')} style={{ color: 'var(--fg-3)' }}>
                <IconClose size={16} />
              </button>
            )}
          </div>

          {/* Tag filter */}
          {tagsInUse.length > 0 && (
            <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2, margin: '0 -16px', padding: '0 16px 2px' }}>
              {tagsInUse.map(t => (
                <TagChip key={t.id} tag={t} active={activeTags.includes(t.id)} onClick={() => toggleTag(t.id)} />
              ))}
            </div>
          )}

          {/* Toggles */}
          <div style={{ display: 'flex', gap: 8 }}>
            <TogglePill on={todayOnly} onClick={() => setTodayOnly(v => !v)}>Today only</TogglePill>
            <TogglePill on={showArchived} onClick={() => setShowArchived(v => !v)} icon={<IconArchive size={14} />}>Archived</TogglePill>
          </div>

          {/* Cards */}
          {loading ? (
            <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--fg-3)', fontSize: 14 }}>Loading…</div>
          ) : (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={visible.map(h => h.id)} strategy={verticalListSortingStrategy}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {visible.map(h => (
                    <HabitCard
                      key={h.id}
                      habit={h}
                      onOpen={() => navigate(`/habits/${h.id}`)}
                      onRefresh={refresh}
                      draggable={!search && !activeTags.length && !todayOnly}
                    />
                  ))}
                  {visible.length === 0 && (
                    <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--fg-3)', fontSize: 14 }}>
                      {habits.length === 0 ? 'No habits yet — add one!' : 'No habits match.'}
                    </div>
                  )}
                </div>
              </SortableContext>
            </DndContext>
          )}

          <div style={{ height: 12 }} />
        </div>
      </div>

      {addOpen && (
        <HabitModal
          tags={tags}
          onClose={() => setAddOpen(false)}
          onSaved={handleSaved}
          onTagCreated={handleTagCreated}
        />
      )}
    </div>
  );
}

function SummaryTile({ label, value, sub, progress, flame }: {
  label: string; value: string; sub: string; progress?: number; flame?: boolean;
}) {
  return (
    <div style={{
      flex: 1, background: 'var(--card)', borderRadius: 16, padding: '12px 14px',
      border: '1px solid var(--hairline)', display: 'flex', flexDirection: 'column', gap: 4,
      position: 'relative', overflow: 'hidden',
    }}>
      <div style={{ fontSize: 11.5, color: 'var(--fg-3)', textTransform: 'uppercase', letterSpacing: 0.4, fontWeight: 500, display: 'flex', alignItems: 'center', gap: 5 }}>
        {flame && (
          <svg width="12" height="14" viewBox="0 0 14 16" fill="oklch(0.78 0.14 60)">
            <path d="M7 0c0 2.5 1.5 3.2 1.5 5.4 0 1-.6 1.7-1.4 1.9.5-.7.4-1.5-.2-2.1C5.7 4 4.5 4.7 5 6.4c-.7-.2-1.3-.9-1.3-1.9C3.7 2.7 5.5 2.2 7 0zM2 9.6c0-1.5 1-2.7 2.3-2.7-.4.7-.7 1.5-.1 2.3.6.7 1.5.4 1.9-.4.5 1.5 2 1.6 2.8.7.4.7.4 1.6 0 2.4-.6 1.4-2 2.5-4 2.5-2.4 0-3-1.7-2.9-2.9z" />
          </svg>
        )}
        {label}
      </div>
      <div style={{ fontSize: 24, fontWeight: 700, letterSpacing: -0.6, fontVariantNumeric: 'tabular-nums' }}>{value}</div>
      <div style={{ fontSize: 12, color: 'var(--fg-3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{sub}</div>
      {progress !== undefined && (
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, background: 'var(--card-2)' }}>
          <div style={{ height: '100%', width: `${Math.min(100, progress * 100)}%`, background: 'var(--accent)', transition: 'width .3s' }} />
        </div>
      )}
    </div>
  );
}

function TogglePill({ on, onClick, children, icon }: {
  on: boolean; onClick: () => void; children: React.ReactNode; icon?: React.ReactNode;
}) {
  return (
    <button onClick={onClick} style={{
      height: 36, padding: '0 12px', borderRadius: 10,
      background: on ? 'var(--accent-soft)' : 'var(--card-2)',
      color: on ? 'var(--accent)' : 'var(--fg-2)',
      border: on ? '1px solid var(--accent-line)' : '1px solid var(--hairline)',
      fontSize: 13, fontWeight: 500,
      display: 'inline-flex', alignItems: 'center', gap: 6,
      whiteSpace: 'nowrap',
    }}>
      {icon}{children}
    </button>
  );
}
