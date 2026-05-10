import type { Tag } from '../types';

interface Props {
  tag: Tag;
  size?: 'sm' | 'md';
  active?: boolean;
  onClick?: () => void;
}

export function TagChip({ tag, size = 'md', active, onClick }: Props) {
  const color = `var(--${tag.color})`;
  const pad = size === 'sm' ? '3px 8px' : '5px 10px';
  const fs = size === 'sm' ? 11.5 : 12.5;
  return (
    <button
      onClick={onClick}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 5,
        padding: pad, borderRadius: 999,
        background: active
          ? `color-mix(in oklab, ${color} 22%, transparent)`
          : `color-mix(in oklab, ${color} 12%, transparent)`,
        border: `1px solid ${active ? `color-mix(in oklab, ${color} 50%, transparent)` : 'transparent'}`,
        color,
        fontSize: fs, fontWeight: 500, letterSpacing: -0.1,
        cursor: onClick ? 'pointer' : 'default',
        whiteSpace: 'nowrap',
      }}
    >
      <span style={{ width: 6, height: 6, borderRadius: 6, background: color, opacity: 0.9, flexShrink: 0 }} />
      {tag.name}
    </button>
  );
}
