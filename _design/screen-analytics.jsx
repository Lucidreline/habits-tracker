// screen-analytics.jsx — Charts and global reflection feed.

function ChartCard({ title, hint, children, action }) {
  return (
    <div style={{
      background: 'var(--card)', borderRadius: 18, padding: '14px 16px',
      border: '1px solid var(--hairline)',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14, gap: 8 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 13.5, fontWeight: 600, letterSpacing: -0.1 }}>{title}</div>
          {hint && <div style={{ fontSize: 11.5, color: 'var(--fg-3)', marginTop: 2 }}>{hint}</div>}
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

// Line chart — completion rate over time
function LineChart({ data, w = 320, h = 110 }) {
  const max = 1, min = 0;
  const dx = w / (data.length - 1);
  const pts = data.map((v, i) => [i * dx, h - 6 - (v - min) / (max - min) * (h - 12)]);
  const path = pts.map((p, i) => (i === 0 ? `M ${p[0]} ${p[1]}` : `L ${p[0]} ${p[1]}`)).join(' ');
  const areaPath = path + ` L ${w} ${h} L 0 ${h} Z`;
  return (
    <svg width="100%" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" style={{ display: 'block' }}>
      <defs>
        <linearGradient id="g-line" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="oklch(0.72 0.13 235)" stopOpacity="0.30"/>
          <stop offset="100%" stopColor="oklch(0.72 0.13 235)" stopOpacity="0"/>
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75].map(y => (
        <line key={y} x1="0" x2={w} y1={h * (1 - y)} y2={h * (1 - y)} stroke="rgba(255,255,255,0.05)"/>
      ))}
      <path d={areaPath} fill="url(#g-line)"/>
      <path d={path} stroke="oklch(0.72 0.13 235)" strokeWidth="2" fill="none" strokeLinejoin="round" strokeLinecap="round"/>
      {pts.filter((_, i) => i === pts.length - 1).map((p, i) => (
        <circle key={i} cx={p[0]} cy={p[1]} r="3.5" fill="oklch(0.72 0.13 235)" stroke="var(--card)" strokeWidth="2"/>
      ))}
    </svg>
  );
}

function BarRow({ label, color, value, max }) {
  const pct = Math.max(0, Math.min(1, value / max));
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, height: 22 }}>
      <div style={{ width: 80, fontSize: 12, color: 'var(--fg-2)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</div>
      <div style={{ flex: 1, height: 8, background: 'var(--card-2)', borderRadius: 4, overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${pct * 100}%`, background: color, borderRadius: 4 }}/>
      </div>
      <div style={{ width: 36, textAlign: 'right', fontSize: 11.5, color: 'var(--fg-3)', fontVariantNumeric: 'tabular-nums' }}>
        {Math.round(value * 100)}%
      </div>
    </div>
  );
}

function HeatRow({ values, max, label }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <div style={{ width: 22, fontSize: 11, color: 'var(--fg-3)', textTransform: 'uppercase' }}>{label}</div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${values.length}, 1fr)`, gap: 4, flex: 1 }}>
        {values.map((v, i) => {
          const lvl = max ? v / max : 0;
          return (
            <div key={i} style={{
              aspectRatio: '1.6 / 1', borderRadius: 4,
              background: lvl < 0.05 ? 'rgba(255,255,255,0.05)' : `color-mix(in oklab, var(--accent) ${Math.round(20 + lvl * 70)}%, transparent)`,
            }}/>
          );
        })}
      </div>
    </div>
  );
}

function ScreenAnalytics({ state, dispatch }) {
  const { habits, tags, reflections } = state;
  const [range, setRange] = React.useState('30');
  const [reflTagFilter, setReflTagFilter] = React.useState(null);
  const [reflTypeFilter, setReflTypeFilter] = React.useState('all');
  const [reflSearch, setReflSearch] = React.useState('');
  const [reflArchived, setReflArchived] = React.useState(false);

  // Data derivations from histories
  const lineData = React.useMemo(() => {
    const days = parseInt(range, 10);
    const out = [];
    for (let d = days - 1; d >= 0; d--) {
      let total = 0, count = 0;
      habits.forEach(h => {
        if (h.archived) return;
        const v = h._hist[h._hist.length - 1 - d];
        if (v === null || v === undefined) return;
        const score = h.type === 'good' ? Math.min(1, v) : (v === 1 ? 1 : 0);
        total += score; count++;
      });
      out.push(count ? total / count : 0);
    }
    return out;
  }, [habits, range]);

  const tagRates = React.useMemo(() => {
    return tags.map(t => {
      const hs = habits.filter(h => !h.archived && h.tags.includes(t.id));
      if (!hs.length) return null;
      let total = 0, count = 0;
      hs.forEach(h => {
        h._hist.slice(-parseInt(range, 10)).forEach(v => {
          if (v === null) return;
          total += h.type === 'good' ? Math.min(1, v) : (v === 1 ? 1 : 0);
          count++;
        });
      });
      return { tag: t, rate: count ? total / count : 0, count };
    }).filter(Boolean).sort((a, b) => b.rate - a.rate).slice(0, 6);
  }, [habits, tags, range]);

  const dowHeat = React.useMemo(() => {
    const m = new Array(7).fill(0); const c = new Array(7).fill(0);
    habits.forEach(h => {
      if (h.archived) return;
      h._hist.slice(-parseInt(range, 10) * 1).forEach((v, i) => {
        if (v === null) return;
        const dow = (i + 4) % 7;
        m[dow] += h.type === 'good' ? Math.min(1, v) : (v === 1 ? 1 : 0);
        c[dow]++;
      });
    });
    const rates = m.map((x, i) => c[i] ? x / c[i] : 0);
    const max = Math.max(...rates);
    return { rates, max };
  }, [habits, range]);

  const goodVsBad = React.useMemo(() => {
    const calc = (t) => {
      let total = 0, count = 0;
      habits.filter(h => !h.archived && h.type === t).forEach(h => {
        h._hist.slice(-parseInt(range, 10)).forEach(v => {
          if (v === null) return;
          total += t === 'good' ? Math.min(1, v) : (v === 1 ? 1 : 0);
          count++;
        });
      });
      return count ? total / count : 0;
    };
    return { good: calc('good'), bad: calc('bad') };
  }, [habits, range]);

  const ranking = React.useMemo(() => {
    return habits.filter(h => !h.archived).map(h => {
      let total = 0, count = 0;
      h._hist.slice(-parseInt(range, 10)).forEach(v => {
        if (v === null) return;
        total += h.type === 'good' ? Math.min(1, v) : (v === 1 ? 1 : 0);
        count++;
      });
      return { h, rate: count ? total / count : 0 };
    }).sort((a, b) => b.rate - a.rate);
  }, [habits, range]);

  const dayLabels = ['M','T','W','T','F','S','S'];

  // Aggregate yearly chart — average of all good habits + all bad habits per day
  const aggregateHistory = React.useMemo(() => {
    const days = 365;
    const out = new Array(days).fill(null);
    for (let i = 0; i < days; i++) {
      let total = 0, count = 0;
      habits.forEach(h => {
        if (h.archived) return;
        const v = h._hist[i];
        if (v === null) return;
        total += h.type === 'good' ? Math.min(1, v) : (v === 1 ? 1 : 0);
        count++;
      });
      out[i] = count ? total / count : null;
    }
    return out;
  }, [habits]);

  // Reflections filter
  const filteredReflections = reflections.filter(r => {
    const habit = habits.find(h => h.id === r.habitId);
    if (!habit) return false;
    if (!reflArchived && habit.archived) return false;
    if (reflTypeFilter !== 'all' && habit.type !== reflTypeFilter) return false;
    if (reflTagFilter && !habit.tags.includes(reflTagFilter)) return false;
    if (reflSearch.trim() && !r.body.toLowerCase().includes(reflSearch.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="habits-app">
      <PageHeader title="Analytics" large/>
      <div className="scroll">
        <div style={{ padding: '12px 16px 8px', display: 'flex', flexDirection: 'column', gap: 14 }}>

          {/* range filter bar */}
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <Segmented value={range} onChange={setRange}
              options={[
                { value: '7',  label: '7d' },
                { value: '30', label: '30d' },
                { value: '90', label: '90d' },
                { value: '365',label: 'Year' },
              ]}/>
            <div style={{ flex: 1 }}/>
            <span style={{ fontSize: 11.5, color: 'var(--fg-3)' }}>Last {range} days</span>
          </div>

          {/* completion rate over time */}
          <ChartCard title="Completion rate" hint={`Avg this period · ${Math.round(lineData.reduce((a,b)=>a+b,0)/lineData.length*100)}%`}>
            <LineChart data={lineData}/>
          </ChartCard>

          {/* good vs bad pass rate */}
          <ChartCard title="Build vs break" hint="Daily pass rate by habit type">
            <div style={{ display: 'flex', gap: 12 }}>
              <PassTile label="+ Build" color="var(--good)" value={goodVsBad.good}/>
              <PassTile label="− Break" color="var(--bad)"  value={goodVsBad.bad}/>
            </div>
          </ChartCard>

          {/* by tag */}
          <ChartCard title="By tag" hint="Completion rate, top 6">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {tagRates.map(({ tag, rate }) => (
                <BarRow key={tag.id} label={tag.name} color={tag.color} value={rate} max={1}/>
              ))}
            </div>
          </ChartCard>

          {/* day-of-week heatmap */}
          <ChartCard title="By day of week" hint="Where the wins land">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 22 }}/>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, flex: 1 }}>
                  {dayLabels.map((d, i) => (
                    <div key={i} style={{ fontSize: 10.5, color: 'var(--fg-3)', textAlign: 'center' }}>{d}</div>
                  ))}
                </div>
              </div>
              <HeatRow values={dowHeat.rates} max={dowHeat.max || 1} label="Avg"/>
            </div>
          </ChartCard>

          {/* ranking */}
          <ChartCard title="Strongest & weakest" hint="By rate this period">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {ranking.slice(0, 3).map(({ h, rate }, i) => (
                <RankRow key={h.id} habit={h} rate={rate} rank={i + 1} kind="strong"/>
              ))}
              <div style={{ height: 1, background: 'var(--hairline)', margin: '4px 0' }}/>
              {ranking.slice(-2).reverse().map(({ h, rate }, i) => (
                <RankRow key={h.id} habit={h} rate={rate} rank={ranking.length - i} kind="weak"/>
              ))}
            </div>
          </ChartCard>

          {/* aggregate yearly chart */}
          <ChartCard title="Year, all habits" hint="Average completion across all active habits">
            <ContributionChart history={aggregateHistory} type="good" cellSize={9} gap={2.5}/>
          </ChartCard>

          {/* global reflections */}
          <div style={{ marginTop: 8 }}>
            <div style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 10, paddingLeft: 2 }}>Reflections</div>

            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              background: 'var(--card-2)', borderRadius: 12, padding: '0 12px', height: 38,
              border: '1px solid var(--hairline)', marginBottom: 10,
            }}>
              <IconSearch size={15} style={{ color: 'var(--fg-3)' }}/>
              <input value={reflSearch} onChange={(e) => setReflSearch(e.target.value)}
                placeholder="Search reflections" style={{ flex: 1, fontSize: 13.5 }}/>
            </div>

            <div style={{ display: 'flex', gap: 6, overflowX: 'auto', marginBottom: 10, paddingBottom: 2 }}>
              <Segmented value={reflTypeFilter} onChange={setReflTypeFilter}
                options={[
                  { value: 'all', label: 'All' },
                  { value: 'good', label: '+ Build' },
                  { value: 'bad', label: '− Break' },
                ]}/>
              <TogglePill on={reflArchived} onClick={() => setReflArchived(o => !o)}
                icon={<IconArchive size={13}/>}>Archived</TogglePill>
            </div>

            <div style={{ display: 'flex', gap: 5, overflowX: 'auto', marginBottom: 12, paddingBottom: 2, marginLeft: -16, paddingLeft: 16, marginRight: -16, paddingRight: 16 }}>
              <button onClick={() => setReflTagFilter(null)} style={{
                padding: '5px 10px', borderRadius: 999, fontSize: 12, fontWeight: 500,
                background: !reflTagFilter ? 'var(--accent-soft)' : 'var(--card-2)',
                color: !reflTagFilter ? 'var(--accent)' : 'var(--fg-3)',
                border: !reflTagFilter ? '1px solid var(--accent-line)' : '1px solid var(--hairline)',
                whiteSpace: 'nowrap',
              }}>Any tag</button>
              {tags.filter(t => habits.some(h => h.tags.includes(t.id))).map(t => (
                <TagChip key={t.id} tag={t} active={reflTagFilter === t.id}
                  onClick={() => setReflTagFilter(reflTagFilter === t.id ? null : t.id)}/>
              ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {filteredReflections.map(r => {
                const habit = habits.find(h => h.id === r.habitId);
                return <GlobalReflectionItem key={r.id} r={r} habit={habit} tags={tags}
                  onClick={() => dispatch({ type: 'open-detail', id: habit.id })}/>;
              })}
              {!filteredReflections.length && (
                <div style={{ color: 'var(--fg-3)', fontSize: 13, textAlign: 'center', padding: '20px 0' }}>
                  No reflections match.
                </div>
              )}
            </div>
          </div>

          <div style={{ height: 8 }}/>
        </div>
      </div>
    </div>
  );
}

function PassTile({ label, color, value }) {
  return (
    <div style={{
      flex: 1, background: 'var(--card-2)', borderRadius: 12, padding: '10px 12px',
      border: '1px solid var(--hairline)',
    }}>
      <div style={{ fontSize: 11, color, fontWeight: 600, letterSpacing: 0.4, textTransform: 'uppercase', marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 700, fontVariantNumeric: 'tabular-nums', letterSpacing: -0.5 }}>{Math.round(value * 100)}%</div>
      <div style={{ height: 4, background: 'var(--card)', borderRadius: 2, marginTop: 6, overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${value * 100}%`, background: color }}/>
      </div>
    </div>
  );
}

function RankRow({ habit, rate, rank, kind }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <div style={{
        width: 22, height: 22, borderRadius: 6, fontSize: 11, fontWeight: 600,
        background: 'var(--card-2)', color: 'var(--fg-3)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>{rank}</div>
      <TypeBadge type={habit.type}/>
      <div style={{ flex: 1, fontSize: 13, color: 'var(--fg)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{habit.name}</div>
      <div style={{
        fontSize: 12.5, fontWeight: 600, fontVariantNumeric: 'tabular-nums',
        color: kind === 'strong' ? 'var(--good)' : 'var(--bad)',
      }}>{Math.round(rate * 100)}%</div>
    </div>
  );
}

function GlobalReflectionItem({ r, habit, tags, onClick }) {
  if (!habit) return null;
  const date = new Date(r.ts.replace(' ', 'T'));
  const fmt = date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  return (
    <button onClick={onClick} style={{
      background: 'var(--card)', borderRadius: 14, padding: '11px 14px',
      border: '1px solid var(--hairline)', textAlign: 'left',
      display: 'flex', flexDirection: 'column', gap: 6,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11.5, color: 'var(--fg-3)' }}>
        <TypeBadge type={habit.type}/>
        <span style={{ color: 'var(--fg-2)', fontWeight: 500 }}>{habit.name}</span>
        <span style={{ marginLeft: 'auto' }}>{fmt}</span>
      </div>
      <div style={{ fontSize: 13.5, color: 'var(--fg)', lineHeight: 1.45 }}>{r.body}</div>
    </button>
  );
}

window.ScreenAnalytics = ScreenAnalytics;
