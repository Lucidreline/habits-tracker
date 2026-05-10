import type { HabitType } from '../types';

export function TypeBadge({ type }: { type: HabitType }) {
  const isBuild = type === 'BUILD';
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      height: 18, padding: '0 7px', borderRadius: 6,
      background: isBuild ? 'var(--good-soft)' : 'var(--bad-soft)',
      color: isBuild ? 'var(--good)' : 'var(--bad)',
      fontSize: 10.5, fontWeight: 600, letterSpacing: 0.4, textTransform: 'uppercase',
    }}>
      <span style={{ fontSize: 14, lineHeight: 1, marginTop: -1 }}>{isBuild ? '+' : '−'}</span>
      {isBuild ? 'build' : 'break'}
    </span>
  );
}
