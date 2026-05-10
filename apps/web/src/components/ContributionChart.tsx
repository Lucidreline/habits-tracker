import type { HabitType } from '../types';

interface Props {
  history: (number | null)[];
  type: HabitType;
  weeks?: number;
}

export function ContributionChart({ history, type, weeks = 52 }: Props) {
  const days = weeks * 7;
  const hist =
    history.length >= days
      ? history.slice(history.length - days)
      : [...Array(days - history.length).fill(null), ...history];

  const cols: (number | null)[][] = [];
  for (let w = 0; w < weeks; w++) {
    const col: (number | null)[] = [];
    for (let d = 0; d < 7; d++) col.push(hist[w * 7 + d]);
    cols.push(col);
  }

  const cellSize = 11;
  const gap = 3;

  function cellColor(v: number | null): React.CSSProperties {
    if (v === null || v === undefined) {
      return { background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.04)' };
    }
    if (type === 'BUILD') {
      const clamped = Math.max(0.18, Math.min(1, v));
      const style: React.CSSProperties = {
        background: `color-mix(in oklab, var(--good) ${Math.round(clamped * 100)}%, transparent)`,
        border: `1px solid color-mix(in oklab, var(--good) ${Math.round(clamped * 30)}%, transparent)`,
      };
      if (v > 1) {
        // over-completed: use accent + saturated background
        style.background = `color-mix(in oklab, var(--accent) 90%, var(--good))`;
        style.border = `1px solid color-mix(in oklab, var(--accent) 60%, transparent)`;
      }
      return style;
    } else {
      if (v === 1) return { background: 'color-mix(in oklab, var(--good) 75%, transparent)', border: '1px solid color-mix(in oklab, var(--good) 30%, transparent)' };
      if (v === -1) return { background: 'color-mix(in oklab, var(--bad) 70%, transparent)', border: '1px solid color-mix(in oklab, var(--bad) 30%, transparent)' };
      return { background: 'rgba(255,255,255,0.05)' };
    }
  }

  function cellOverlay(v: number | null): string | null {
    if (v !== null && v > 1 && type === 'BUILD') {
      return `${Math.round(v * 10) / 10}×`;
    }
    return null;
  }

  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const today = new Date();
  const monthLabels: { x: number; label: string }[] = [];
  let lastMonth = -1;
  for (let w = 0; w < weeks; w++) {
    const daysBack = (weeks - 1 - w) * 7;
    const d = new Date(today.getTime() - daysBack * 86400000);
    const m = d.getMonth();
    if (m !== lastMonth) {
      monthLabels.push({ x: w * (cellSize + gap), label: MONTHS[m] });
      lastMonth = m;
    }
  }

  return (
    <div style={{ overflowX: 'auto', overflowY: 'hidden', paddingBottom: 4 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 'max-content' }}>
        {/* month labels */}
        <div style={{ display: 'flex', gap, paddingLeft: 22, height: 14, position: 'relative' }}>
          {monthLabels.map((m, i) => (
            <div key={i} style={{
              position: 'absolute',
              left: 22 + m.x,
              fontSize: 10, color: 'var(--fg-3)',
            }}>{m.label}</div>
          ))}
        </div>
        <div style={{ display: 'flex', gap }}>
          {/* day-of-week labels */}
          <div style={{ display: 'flex', flexDirection: 'column', gap, width: 18, paddingTop: 2 }}>
            {['', 'M', '', 'W', '', 'F', ''].map((d, i) => (
              <div key={i} style={{ height: cellSize, fontSize: 9.5, color: 'var(--fg-3)', display: 'flex', alignItems: 'center' }}>{d}</div>
            ))}
          </div>
          {cols.map((col, ci) => (
            <div key={ci} style={{ display: 'flex', flexDirection: 'column', gap }}>
              {col.map((v, di) => {
                const overlay = cellOverlay(v);
                return (
                  <div key={di} style={{ width: cellSize, height: cellSize, borderRadius: 2, position: 'relative', ...cellColor(v) }}>
                    {overlay && (
                      <span style={{
                        position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 6, fontWeight: 700, color: 'rgba(0,0,0,0.7)', letterSpacing: -0.2,
                      }}>{overlay}</span>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
