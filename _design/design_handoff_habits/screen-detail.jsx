// screen-detail.jsx — Habit detail page.

function HabitLoopRow({ icon, label, value, color }) {
  return (
    <div style={{
      display: 'flex', gap: 12, padding: '12px 14px',
      background: 'var(--card)', borderRadius: 14,
      border: '1px solid var(--hairline)',
    }}>
      <div style={{
        width: 28, height: 28, borderRadius: 8, flexShrink: 0,
        background: `color-mix(in oklab, ${color} 16%, transparent)`,
        color, fontSize: 11, fontWeight: 700, letterSpacing: 0.5,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>{icon}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 11, color: 'var(--fg-3)', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 500 }}>{label}</div>
        <div style={{ fontSize: 13.5, color: 'var(--fg)', lineHeight: 1.45, marginTop: 2 }}>{value || <span style={{ color: 'var(--fg-4)' }}>—</span>}</div>
      </div>
    </div>
  );
}

function StreakStat({ label, value, hint, color = 'var(--fg)' }) {
  return (
    <div style={{
      flex: 1, background: 'var(--card)', borderRadius: 14, padding: '14px 16px',
      border: '1px solid var(--hairline)',
    }}>
      <div style={{ fontSize: 11, color: 'var(--fg-3)', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 500 }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 700, color, letterSpacing: -0.5, marginTop: 2, fontVariantNumeric: 'tabular-nums' }}>{value}</div>
      {hint && <div style={{ fontSize: 12, color: 'var(--fg-3)', marginTop: 1 }}>{hint}</div>}
    </div>
  );
}

function ReflectionFeed({ items, onAdd }) {
  const [draft, setDraft] = React.useState('');
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {items.map(r => <ReflectionItem key={r.id} r={r}/>)}
        {!items.length && (
          <div style={{ padding: '20px 0', color: 'var(--fg-3)', fontSize: 13.5, textAlign: 'center' }}>
            No reflections yet. Add one below.
          </div>
        )}
      </div>
      <div style={{
        display: 'flex', alignItems: 'flex-end', gap: 8,
        background: 'var(--input)', borderRadius: 14, padding: '8px 8px 8px 14px',
        border: '1px solid var(--hairline)',
      }}>
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Note something — what worked, what tripped you up…"
          rows={1}
          style={{
            flex: 1, fontSize: 14, color: 'var(--fg)', resize: 'none',
            lineHeight: 1.4, paddingTop: 6, minHeight: 24, maxHeight: 100,
          }}/>
        <button
          disabled={!draft.trim()}
          onClick={() => { if (draft.trim()) { onAdd(draft); setDraft(''); } }}
          style={{
            width: 32, height: 32, borderRadius: 10,
            background: draft.trim() ? 'var(--accent)' : 'var(--card-2)',
            color: draft.trim() ? '#0E1A24' : 'var(--fg-4)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            transition: 'background .15s',
          }}>
          <IconSend size={16}/>
        </button>
      </div>
    </div>
  );
}

function ReflectionItem({ r }) {
  const date = new Date(r.ts.replace(' ', 'T'));
  const fmt = date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const time = date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  return (
    <div style={{
      background: 'var(--card)', borderRadius: 14, padding: '11px 14px',
      border: '1px solid var(--hairline)',
    }}>
      <div style={{ fontSize: 11.5, color: 'var(--fg-3)', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
        <IconClock size={11}/> {fmt} · {time}
      </div>
      <div style={{ fontSize: 14, color: 'var(--fg)', lineHeight: 1.45 }}>{r.body}</div>
    </div>
  );
}

function ScreenDetail({ state, dispatch, habitId }) {
  const { habits, tags, reflections } = state;
  const visibleList = habits.filter(h => !h.archived);
  const idx = visibleList.findIndex(h => h.id === habitId);
  const habit = visibleList[idx] || habits.find(h => h.id === habitId);
  const [menuOpen, setMenuOpen] = React.useState(false);

  if (!habit) return null;
  const habitTags = habit.tags.map(t => tags.find(x => x.id === t)).filter(Boolean);
  const habitReflections = reflections.filter(r => r.habitId === habit.id);

  const isGood = habit.type === 'good';
  const flameColor = isGood ? 'var(--good)' : 'var(--good)';

  const navHabit = (delta) => {
    const next = visibleList[(idx + delta + visibleList.length) % visibleList.length];
    if (next) dispatch({ type: 'open-detail', id: next.id });
  };

  return (
    <div className="habits-app">
      {/* header with back + prev/next + menu */}
      <PageHeader
        title=""
        back={() => dispatch({ type: 'close-detail' })}
        actions={
          <>
            <button onClick={() => navHabit(-1)} style={{ width: 36, height: 36, borderRadius: 10, color: 'var(--fg-2)', background: 'var(--card-2)', border: '1px solid var(--hairline)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <IconChevronL size={17}/>
            </button>
            <button onClick={() => navHabit(1)} style={{ width: 36, height: 36, borderRadius: 10, color: 'var(--fg-2)', background: 'var(--card-2)', border: '1px solid var(--hairline)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <IconChevronR size={17}/>
            </button>
            <div style={{ position: 'relative' }}>
              <button onClick={() => setMenuOpen(o => !o)}
                style={{ width: 36, height: 36, borderRadius: 10, color: 'var(--fg-2)', background: 'var(--card-2)', border: '1px solid var(--hairline)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <IconMore size={17}/>
              </button>
              {menuOpen && (
                <div style={{
                  position: 'absolute', top: '100%', right: 0, marginTop: 4,
                  background: 'var(--raised)', borderRadius: 12, minWidth: 180,
                  boxShadow: '0 12px 32px rgba(0,0,0,0.5), 0 0 0 1px var(--hairline-2)',
                  zIndex: 50, overflow: 'hidden', padding: 4,
                }}>
                  <MenuItem icon={<IconEdit size={15}/>} onClick={() => { setMenuOpen(false); dispatch({ type: 'open-edit', id: habit.id }); }}>Edit habit</MenuItem>
                  <MenuItem icon={<IconArchive size={15}/>} onClick={() => { setMenuOpen(false); dispatch({ type: 'toggle-archive', id: habit.id }); }}>{habit.archived ? 'Unarchive' : 'Archive'}</MenuItem>
                  <div style={{ height: 1, background: 'var(--hairline)', margin: '4px 0' }}/>
                  <MenuItem icon={<IconTrash size={15}/>} danger onClick={() => setMenuOpen(false)}>Delete</MenuItem>
                </div>
              )}
            </div>
          </>
        }/>

      <div className="scroll">
        <div style={{ padding: '6px 20px 20px', display: 'flex', flexDirection: 'column', gap: 18 }}>

          {/* title block */}
          <div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6 }}>
              <TypeBadge type={habit.type} label/>
              <span style={{ fontSize: 12, color: 'var(--fg-3)' }}>
                {habit.schedule.period === 'day' ? `Daily · ${habit.schedule.target}×`
                 : habit.schedule.period === 'week' ? `Weekly · ${habit.schedule.target}×${habit.schedule.weekdays ? ' · ' + habit.schedule.weekdays.join(' ') : ''}`
                 : `Monthly · ${habit.schedule.target}×`}
              </span>
            </div>
            <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: -0.6, lineHeight: 1.15, textWrap: 'pretty' }}>{habit.name}</div>
            {habit.description && (
              <div style={{ fontSize: 14, color: 'var(--fg-2)', marginTop: 6, lineHeight: 1.5 }}>{habit.description}</div>
            )}
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 10 }}>
              {habitTags.map(t => <TagChip key={t.id} tag={t} size="sm"/>)}
            </div>
          </div>

          {/* streaks */}
          <div style={{ display: 'flex', gap: 10 }}>
            <StreakStat
              label="Current"
              value={<span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span>{habit.streak}</span>
                <span style={{ fontSize: 14, color: 'var(--fg-3)', fontWeight: 500 }}>days</span>
              </span>}
              hint={habit.streak > 0 ? 'Keep going.' : 'Start fresh tomorrow.'}
              color={habit.streak > 0 ? 'oklch(0.78 0.14 60)' : 'var(--fg-2)'}/>
            <StreakStat
              label="Best"
              value={<span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span>{habit.bestStreak}</span>
                <span style={{ fontSize: 14, color: 'var(--fg-3)', fontWeight: 500 }}>days</span>
              </span>}
              hint="All-time."/>
          </div>

          {/* contribution chart */}
          <div style={{
            background: 'var(--card)', borderRadius: 18, padding: '14px 16px',
            border: '1px solid var(--hairline)',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div style={{ fontSize: 13, fontWeight: 600 }}>This year</div>
              <div style={{ fontSize: 12, color: 'var(--fg-3)' }}>
                {isGood ? 'Color = % target met' : 'Avoided · Slipped · Unlogged'}
              </div>
            </div>
            <ContributionChart history={habit._hist} type={habit.type}
              baseHue={isGood ? 'var(--good)' : 'var(--good)'} cellSize={10} gap={3}/>
          </div>

          {/* habit loop */}
          <div>
            <div style={{ fontSize: 12, color: 'var(--fg-3)', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 500, marginBottom: 8, paddingLeft: 2 }}>Habit loop</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <HabitLoopRow icon="CU" label="Cue"      value={habit.cue}      color="var(--tag-sky)"/>
              <HabitLoopRow icon="CR" label="Craving"  value={habit.craving}  color="var(--tag-violet)"/>
              <HabitLoopRow icon="RE" label="Response" value={habit.response} color="var(--tag-teal)"/>
              <HabitLoopRow icon="RW" label="Reward"   value={habit.reward}   color="var(--tag-green)"/>
            </div>
          </div>

          {/* reflections */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, paddingLeft: 2 }}>
              <div style={{ fontSize: 12, color: 'var(--fg-3)', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 500 }}>
                Reflections · {habitReflections.length}
              </div>
            </div>
            <ReflectionFeed items={habitReflections}
              onAdd={(body) => dispatch({ type: 'add-reflection', habitId: habit.id, body })}/>
          </div>

          <div style={{ height: 8 }}/>
        </div>
      </div>
    </div>
  );
}

function MenuItem({ icon, children, onClick, danger }) {
  return (
    <button onClick={onClick} style={{
      width: '100%', padding: '8px 10px', borderRadius: 8,
      display: 'flex', alignItems: 'center', gap: 10,
      fontSize: 13.5, color: danger ? 'var(--bad)' : 'var(--fg)',
      textAlign: 'left',
    }}>
      <span style={{ width: 18, display: 'flex' }}>{icon}</span>
      {children}
    </button>
  );
}

window.ScreenDetail = ScreenDetail;
