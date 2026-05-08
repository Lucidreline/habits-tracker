// contribution.jsx — GitHub-style yearly chart for habits.
// good habit: opacity scales with daily target % (0..1)
// bad habit:  green (avoided) / red (slipped) / neutral (unlogged)

function ContributionChart({ history, type, weeks = 52, cellSize = 11, gap = 3, baseHue = 'var(--good)', onCellHover }) {
  const days = weeks * 7;
  // Take last `days` from history (pad start with nulls if shorter).
  const hist = history.length >= days ? history.slice(history.length - days) : [...new Array(days - history.length).fill(null), ...history];
  const cols = [];
  for (let w = 0; w < weeks; w++) {
    const col = [];
    for (let d = 0; d < 7; d++) col.push(hist[w * 7 + d]);
    cols.push(col);
  }

  function cellStyle(v) {
    if (v === null || v === undefined) {
      return { background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.04)' };
    }
    if (type === 'good') {
      // intensity from 0..1; use accent or supplied baseHue
      const lvl = Math.max(0.18, v);
      return {
        background: `color-mix(in oklab, ${baseHue} ${Math.round(lvl * 100)}%, transparent)`,
        border: `1px solid color-mix(in oklab, ${baseHue} ${Math.round(lvl * 30)}%, transparent)`,
      };
    } else {
      if (v === 1) return { background: 'color-mix(in oklab, var(--good) 75%, transparent)', border: '1px solid color-mix(in oklab, var(--good) 30%, transparent)' };
      if (v === -1) return { background: 'color-mix(in oklab, var(--bad) 70%, transparent)', border: '1px solid color-mix(in oklab, var(--bad) 30%, transparent)' };
      return { background: 'rgba(255,255,255,0.05)' };
    }
  }

  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  // Approximate month labels — a real chart would use real dates; this is a stylistic mock.
  const monthLabels = [];
  for (let i = 0; i < weeks; i += 4) {
    const m = months[Math.floor(((i / weeks) * 12 + 5) % 12)];
    monthLabels.push({ x: i * (cellSize + gap), label: m });
  }

  return (
    <div style={{ overflowX: 'auto', overflowY: 'hidden', paddingBottom: 4 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 'max-content' }}>
        <div style={{ display: 'flex', gap, paddingLeft: 22, height: 12 }}>
          {monthLabels.map((m, i) => (
            <div key={i} style={{ position: 'absolute', transform: `translateX(${m.x}px)`, fontSize: 10, color: 'var(--fg-3)' }}>{m.label}</div>
          ))}
        </div>
        <div style={{ display: 'flex', gap }}>
          {/* day labels (M, W, F) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap, width: 18, paddingTop: 2 }}>
            {['','M','','W','','F',''].map((d, i) => (
              <div key={i} style={{ height: cellSize, fontSize: 9.5, color: 'var(--fg-3)', display: 'flex', alignItems: 'center' }}>{d}</div>
            ))}
          </div>
          {cols.map((col, ci) => (
            <div key={ci} style={{ display: 'flex', flexDirection: 'column', gap }}>
              {col.map((v, di) => (
                <div key={di} title={`${ci * 7 + di}d ago`}
                  style={{ width: cellSize, height: cellSize, borderRadius: 2, ...cellStyle(v) }}/>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

window.ContributionChart = ContributionChart;
