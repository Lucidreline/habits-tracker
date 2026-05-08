// screen-main.jsx — Today list with habit cards.

function HabitCard({ habit, tags, onOpen, onToggleFavorite, onCheck, draggable, dragHandlers }) {
  const tagObjs = habit.tags.map(t => tags.find(x => x.id === t)).filter(Boolean);
  const isGood = habit.type === 'good';

  // Today summary string
  let todayLabel, todayDone;
  if (isGood) {
    if (habit.todayTarget === 0) {
      todayLabel = 'Not scheduled today';
      todayDone = null;
    } else {
      todayLabel = `${habit.todayProgress}/${habit.todayTarget} today`;
      todayDone = habit.todayProgress >= habit.todayTarget;
    }
  } else {
    if (habit.todayResult === 1) { todayLabel = 'Avoided'; todayDone = true; }
    else if (habit.todayResult === -1) { todayLabel = 'Slipped'; todayDone = false; }
    else { todayLabel = 'Pending'; todayDone = null; }
  }

  return (
    <div data-habit-id={habit.id} {...dragHandlers}
      style={{
        background: 'var(--card)', borderRadius: 18, padding: '14px 14px 12px',
        border: '1px solid var(--hairline)',
        display: 'flex', flexDirection: 'column', gap: 10,
        cursor: 'pointer',
        position: 'relative',
        userSelect: 'none',
      }}
      onClick={onOpen}>
      {/* row 1: drag grip + name + favorite */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, minWidth: 0 }}>
          <TypeBadge type={habit.type}/>
          <div style={{
            fontSize: 16, fontWeight: 600, letterSpacing: -0.2, color: 'var(--fg)',
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0,
          }}>{habit.name}</div>
        </div>
        <button onClick={(e) => { e.stopPropagation(); onToggleFavorite(); }}
          style={{ color: habit.favorite ? 'oklch(0.82 0.13 80)' : 'var(--fg-4)', padding: 4, marginRight: -4, marginTop: -4 }}>
          <IconStar size={18} filled={habit.favorite}/>
        </button>
      </div>

      {/* row 2: today status + streak */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{
            fontSize: 13.5, color: todayDone === false ? 'var(--bad)' : todayDone ? 'var(--good)' : 'var(--fg-2)',
            fontWeight: todayDone !== null ? 600 : 500,
            display: 'inline-flex', alignItems: 'center', gap: 5,
          }}>
            {todayDone === true && <IconCheck size={14}/>}
            {todayDone === false && <IconSlash size={14}/>}
            {todayLabel}
          </span>
          {habit.streak > 0 && <StreakPill count={habit.streak}/>}
        </div>
      </div>

      {/* progress bar for multi-target good habits */}
      {isGood && habit.todayTarget > 1 && (
        <div style={{ height: 6, borderRadius: 3, background: 'var(--card-2)', overflow: 'hidden' }}>
          <div style={{
            height: '100%', width: `${Math.min(100, (habit.todayProgress / habit.todayTarget) * 100)}%`,
            background: 'var(--accent)', borderRadius: 3, transition: 'width .25s',
          }}/>
        </div>
      )}

      {/* row 3: tags + check button */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <div style={{ display: 'flex', gap: 5, flex: 1, flexWrap: 'wrap', minWidth: 0 }}>
          {tagObjs.map(t => <TagChip key={t.id} tag={t} size="sm"/>)}
        </div>
        <CheckButton habit={habit} todayDone={todayDone} onCheck={(e) => { e.stopPropagation(); onCheck(); }}/>
      </div>
    </div>
  );
}

function CheckButton({ habit, todayDone, onCheck }) {
  const isGood = habit.type === 'good';
  const done = todayDone === true;
  if (isGood && habit.todayTarget === 0) {
    return <div style={{ width: 38 }}/>;
  }
  return (
    <button onClick={onCheck} aria-label="Log today" style={{
      width: 38, height: 38, borderRadius: 12, flexShrink: 0,
      background: done ? (isGood ? 'var(--good-soft)' : 'var(--good-soft)') : 'var(--card-2)',
      border: `1px solid ${done ? 'color-mix(in oklab, var(--good) 40%, transparent)' : 'var(--hairline-2)'}`,
      color: done ? 'var(--good)' : 'var(--fg-2)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      transition: 'background .15s, transform .1s',
    }}
    onPointerDown={(e) => e.currentTarget.style.transform = 'scale(0.92)'}
    onPointerUp={(e) => e.currentTarget.style.transform = ''}
    onPointerLeave={(e) => e.currentTarget.style.transform = ''}>
      {done ? <IconCheck size={18}/> : isGood ? <IconPlus size={18}/> : <IconSlash size={17}/>}
    </button>
  );
}

function ScreenMain({ state, dispatch }) {
  const { habits, tags, search, activeTags, todayOnly, showArchived } = state;

  // filter
  let visible = habits.filter(h => showArchived ? true : !h.archived);
  if (search.trim()) {
    const q = search.toLowerCase();
    visible = visible.filter(h => h.name.toLowerCase().includes(q));
  }
  if (activeTags.length) {
    visible = visible.filter(h => h.tags.some(t => activeTags.includes(t)));
  }
  if (todayOnly) {
    visible = visible.filter(h => h.type === 'bad' || h.todayTarget > 0);
  }
  // Favorites float to top, then existing order.
  visible = [...visible].sort((a, b) => (b.favorite ? 1 : 0) - (a.favorite ? 1 : 0));

  // today summary
  const scheduledToday = habits.filter(h => !h.archived && (h.type === 'bad' || h.todayTarget > 0));
  const doneToday = scheduledToday.filter(h => h.type === 'bad' ? h.todayResult === 1 : h.todayProgress >= h.todayTarget).length;
  const pct = scheduledToday.length ? Math.round((doneToday / scheduledToday.length) * 100) : 0;
  const bestStreak = habits.reduce((m, h) => h.streak > m.s ? { s: h.streak, h } : m, { s: 0, h: null });

  const tagsInUse = tags.filter(t => habits.some(h => h.tags.includes(t.id)));

  return (
    <div className="habits-app">
      <PageHeader title="Today" large
        actions={
          <PillBtn primary onClick={() => dispatch({ type: 'open-add' })}>
            <IconPlus size={16}/> New
          </PillBtn>
        }/>
      <div className="scroll">
        <div style={{ padding: '14px 16px 0', display: 'flex', flexDirection: 'column', gap: 14 }}>

          {/* summary strip */}
          <div style={{ display: 'flex', gap: 10 }}>
            <SummaryTile
              label="Today"
              value={`${pct}%`}
              sub={`${doneToday}/${scheduledToday.length} done`}
              progress={pct / 100}/>
            <SummaryTile
              label="Best streak"
              value={`${bestStreak.s}d`}
              sub={bestStreak.h ? bestStreak.h.name : '—'}
              icon={<svg width="16" height="18" viewBox="0 0 14 16" fill="oklch(0.78 0.14 60)"><path d="M7 0c0 2.5 1.5 3.2 1.5 5.4 0 1-.6 1.7-1.4 1.9.5-.7.4-1.5-.2-2.1C5.7 4 4.5 4.7 5 6.4c-.7-.2-1.3-.9-1.3-1.9C3.7 2.7 5.5 2.2 7 0zM2 9.6c0-1.5 1-2.7 2.3-2.7-.4.7-.7 1.5-.1 2.3.6.7 1.5.4 1.9-.4.5 1.5 2 1.6 2.8.7.4.7.4 1.6 0 2.4-.6 1.4-2 2.5-4 2.5-2.4 0-3-1.7-2.9-2.9z"/></svg>}/>
          </div>

          {/* search */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8,
            background: 'var(--card-2)', borderRadius: 12,
            padding: '0 12px', height: 40,
            border: '1px solid var(--hairline)',
          }}>
            <IconSearch size={17} style={{ color: 'var(--fg-3)' }}/>
            <input
              value={search}
              onChange={(e) => dispatch({ type: 'set-search', v: e.target.value })}
              placeholder="Search habits"
              style={{ flex: 1, fontSize: 14.5, color: 'var(--fg)' }}/>
            {search && <button onClick={() => dispatch({ type: 'set-search', v: '' })}
              style={{ color: 'var(--fg-3)' }}><IconClose size={16}/></button>}
          </div>

          {/* tag filter chips */}
          <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2, margin: '0 -16px', padding: '0 16px 2px' }}>
            {tagsInUse.map(t => (
              <TagChip key={t.id} tag={t} active={activeTags.includes(t.id)}
                onClick={() => dispatch({ type: 'toggle-tag', id: t.id })}/>
            ))}
          </div>

          {/* toggles row */}
          <div style={{ display: 'flex', gap: 8 }}>
            <TogglePill on={todayOnly} onClick={() => dispatch({ type: 'toggle-today-only' })}>
              Today only
            </TogglePill>
            <TogglePill on={showArchived} onClick={() => dispatch({ type: 'toggle-archived' })}
              icon={<IconArchive size={14}/>}>
              Archived
            </TogglePill>
          </div>

          {/* cards */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 4 }}>
            {visible.map((h, idx) => (
              <HabitCard key={h.id} habit={h} tags={tags}
                onOpen={() => dispatch({ type: 'open-detail', id: h.id })}
                onToggleFavorite={() => dispatch({ type: 'toggle-favorite', id: h.id })}
                onCheck={() => dispatch({ type: 'check', id: h.id })}/>
            ))}
            {!visible.length && (
              <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--fg-3)', fontSize: 14 }}>
                No habits match.
              </div>
            )}
          </div>

          <div style={{ height: 12 }}/>
        </div>
      </div>
    </div>
  );
}

function SummaryTile({ label, value, sub, progress, icon }) {
  return (
    <div style={{
      flex: 1, background: 'var(--card)', borderRadius: 16, padding: '12px 14px',
      border: '1px solid var(--hairline)', display: 'flex', flexDirection: 'column', gap: 4,
      position: 'relative', overflow: 'hidden',
    }}>
      <div style={{ fontSize: 11.5, color: 'var(--fg-3)', textTransform: 'uppercase', letterSpacing: 0.4, fontWeight: 500, display: 'flex', alignItems: 'center', gap: 5 }}>
        {icon}{label}
      </div>
      <div style={{ fontSize: 24, fontWeight: 700, letterSpacing: -0.6, fontVariantNumeric: 'tabular-nums' }}>{value}</div>
      <div style={{ fontSize: 12, color: 'var(--fg-3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{sub}</div>
      {progress !== undefined && (
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, background: 'var(--card-2)' }}>
          <div style={{ height: '100%', width: `${Math.min(100, progress * 100)}%`, background: 'var(--accent)', transition: 'width .3s' }}/>
        </div>
      )}
    </div>
  );
}

window.ScreenMain = ScreenMain;
