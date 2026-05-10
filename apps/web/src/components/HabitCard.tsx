import type { Habit } from '../types';
import { TypeBadge } from './TypeBadge';
import { TagChip } from './TagChip';
import { StreakPill } from './StreakPill';
import { IconStar, IconCheck, IconPlus, IconSlash } from './Icons';
import { addCheck, deleteCheck, favoriteHabit } from '../lib/api';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

function todayLA(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' });
}

interface Props {
  habit: Habit;
  onOpen: () => void;
  onRefresh: () => void;
  draggable?: boolean;
}

export function HabitCard({ habit, onOpen, onRefresh, draggable }: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: habit.id, disabled: !draggable });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const isBuild = habit.type === 'BUILD';
  const today = todayLA();

  // Determine today's state
  let todayLabel: string;
  let todayDone: boolean | null;

  if (isBuild) {
    if (habit.todayTarget === 0) {
      todayLabel = 'Not scheduled';
      todayDone = null;
    } else {
      todayLabel = `${habit.todayProgress}/${habit.todayTarget} today`;
      todayDone = habit.todayProgress >= habit.todayTarget;
    }
  } else {
    if (habit.todayResult === 'GOOD') { todayLabel = 'Avoided'; todayDone = true; }
    else if (habit.todayResult === 'BAD') { todayLabel = 'Slipped'; todayDone = false; }
    else { todayLabel = 'Pending'; todayDone = null; }
  }

  async function handleCheck(e: React.MouseEvent) {
    e.stopPropagation();
    try {
      if (isBuild) {
        if (habit.todayProgress >= habit.todayTarget && habit.todayTarget > 0) {
          // Un-check: remove the most recent good check
          const lastGood = [...habit.todayChecks].reverse().find(c => c.result === 'GOOD');
          if (lastGood) await deleteCheck(lastGood.id);
        } else {
          await addCheck(habit.id, today, 'GOOD');
        }
      } else {
        // BREAK: toggle avoided
        const goodCheck = habit.todayChecks.find(c => c.result === 'GOOD');
        if (goodCheck) {
          await deleteCheck(goodCheck.id);
        } else {
          await addCheck(habit.id, today, 'GOOD');
        }
      }
      onRefresh();
    } catch {
      // ignore
    }
  }

  async function handleFavorite(e: React.MouseEvent) {
    e.stopPropagation();
    try {
      await favoriteHabit(habit.id);
      onRefresh();
    } catch {
      // ignore
    }
  }

  const checkBtnDone = isBuild ? habit.todayProgress >= habit.todayTarget && habit.todayTarget > 0 : habit.todayResult === 'GOOD';

  return (
    <div ref={setNodeRef} style={style} {...attributes}>
      <div
        onClick={onOpen}
        style={{
          background: 'var(--card)', borderRadius: 18, padding: '14px 14px 12px',
          border: '1px solid var(--hairline)',
          display: 'flex', flexDirection: 'column', gap: 10,
          cursor: 'pointer', position: 'relative', userSelect: 'none',
          opacity: habit.archived ? 0.5 : 1,
        }}
      >
        {/* Row 1: type badge + name + drag + favorite */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
          {draggable && (
            <div {...listeners} style={{ color: 'var(--fg-4)', paddingTop: 1, cursor: 'grab', touchAction: 'none' }}>
              <svg width="14" height="16" viewBox="0 0 14 16" fill="currentColor">
                <circle cx="4" cy="3" r="1.3" /><circle cx="10" cy="3" r="1.3" />
                <circle cx="4" cy="8" r="1.3" /><circle cx="10" cy="8" r="1.3" />
                <circle cx="4" cy="13" r="1.3" /><circle cx="10" cy="13" r="1.3" />
              </svg>
            </div>
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, minWidth: 0 }}>
            <TypeBadge type={habit.type} />
            <div style={{
              fontSize: 16, fontWeight: 600, letterSpacing: -0.2, color: 'var(--fg)',
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0,
            }}>{habit.name}</div>
          </div>
          <button onClick={handleFavorite} style={{
            color: habit.favorite ? 'oklch(0.82 0.13 80)' : 'var(--fg-4)',
            padding: 4, marginRight: -4, marginTop: -4,
          }}>
            <IconStar size={18} filled={habit.favorite} />
          </button>
        </div>

        {/* Row 2: today status + streak */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{
              fontSize: 13.5,
              color: todayDone === false ? 'var(--bad)' : todayDone ? 'var(--good)' : 'var(--fg-2)',
              fontWeight: todayDone !== null ? 600 : 500,
              display: 'inline-flex', alignItems: 'center', gap: 5,
            }}>
              {todayDone === true && <IconCheck size={14} />}
              {todayDone === false && <IconSlash size={14} />}
              {todayLabel}
            </span>
            {habit.currentStreak > 0 && <StreakPill count={habit.currentStreak} />}
          </div>
        </div>

        {/* Progress bar for multi-target BUILD */}
        {isBuild && habit.todayTarget > 1 && (
          <div style={{ height: 6, borderRadius: 3, background: 'var(--card-2)', overflow: 'hidden' }}>
            <div style={{
              height: '100%',
              width: `${Math.min(100, (habit.todayProgress / habit.todayTarget) * 100)}%`,
              background: 'var(--accent)', borderRadius: 3, transition: 'width .25s',
            }} />
          </div>
        )}

        {/* Row 3: tags + check button */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div style={{ display: 'flex', gap: 5, flex: 1, flexWrap: 'wrap', minWidth: 0 }}>
            {habit.tags.map(t => <TagChip key={t.id} tag={t} size="sm" />)}
          </div>
          {/* Quick-check button */}
          {!(isBuild && habit.todayTarget === 0) && (
            <button
              onClick={handleCheck}
              aria-label="Log today"
              style={{
                width: 38, height: 38, borderRadius: 12, flexShrink: 0,
                background: checkBtnDone ? 'var(--good-soft)' : 'var(--card-2)',
                border: `1px solid ${checkBtnDone ? 'color-mix(in oklab, var(--good) 40%, transparent)' : 'var(--hairline-2)'}`,
                color: checkBtnDone ? 'var(--good)' : 'var(--fg-2)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'background .15s, transform .1s',
              }}
              onPointerDown={e => (e.currentTarget.style.transform = 'scale(0.92)')}
              onPointerUp={e => (e.currentTarget.style.transform = '')}
              onPointerLeave={e => (e.currentTarget.style.transform = '')}
            >
              {checkBtnDone
                ? <IconCheck size={18} />
                : isBuild
                  ? <IconPlus size={18} />
                  : <IconSlash size={17} />}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
