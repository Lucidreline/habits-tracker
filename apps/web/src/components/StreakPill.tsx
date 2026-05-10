import { IconFlame } from './Icons';

export function StreakPill({ count, muted }: { count: number; muted?: boolean }) {
  const color = muted ? 'var(--fg-3)' : 'oklch(0.78 0.14 60)';
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      color, fontSize: 13, fontWeight: 500, fontVariantNumeric: 'tabular-nums',
    }}>
      <IconFlame size={13} style={{ color }} />
      {count}
    </span>
  );
}
