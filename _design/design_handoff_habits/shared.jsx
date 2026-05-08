// shared.jsx — UI primitives reused across screens.

// Tag chip with its assigned color (subtle bg + colored text).
function TagChip({ tag, size = 'md', onClick, active }) {
  const pad = size === 'sm' ? '3px 8px' : '5px 10px';
  const fs  = size === 'sm' ? 11.5 : 12.5;
  return (
    <button onClick={onClick} style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: pad, borderRadius: 999,
      background: active ? `color-mix(in oklab, ${tag.color} 22%, transparent)` : `color-mix(in oklab, ${tag.color} 12%, transparent)`,
      border: `1px solid ${active ? `color-mix(in oklab, ${tag.color} 50%, transparent)` : 'transparent'}`,
      color: tag.color,
      fontSize: fs, fontWeight: 500, letterSpacing: -0.1,
      cursor: onClick ? 'pointer' : 'default',
      whiteSpace: 'nowrap',
    }}>
      <span style={{ width: 6, height: 6, borderRadius: 6, background: tag.color, opacity: 0.9 }} />
      {tag.name}
    </button>
  );
}

// Type indicator — tiny "+/–" pill or icon-only mark for habit type.
function TypeBadge({ type, label = false }) {
  const isGood = type === 'good';
  const c = isGood ? 'var(--good)' : 'var(--bad)';
  const bg = isGood ? 'var(--good-soft)' : 'var(--bad-soft)';
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      height: 18, padding: '0 7px',
      borderRadius: 6, background: bg, color: c,
      fontSize: 10.5, fontWeight: 600, letterSpacing: 0.4, textTransform: 'uppercase',
    }}>
      <span style={{ fontSize: 14, lineHeight: 1, marginTop: -1 }}>{isGood ? '+' : '−'}</span>
      {label && (isGood ? 'build' : 'break')}
    </span>
  );
}

// Streak pill with flame.
function StreakPill({ count, kind = 'current', muted = false }) {
  const c = muted ? 'var(--fg-3)' : (kind === 'best' ? 'var(--fg-2)' : 'oklch(0.78 0.14 60)');
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      color: c, fontSize: 13, fontWeight: 500, fontVariantNumeric: 'tabular-nums',
    }}>
      <svg width="13" height="14" viewBox="0 0 14 16" fill={c}>
        <path d="M7 0c0 2.5 1.5 3.2 1.5 5.4 0 1-.6 1.7-1.4 1.9.5-.7.4-1.5-.2-2.1C5.7 4 4.5 4.7 5 6.4c-.7-.2-1.3-.9-1.3-1.9C3.7 2.7 5.5 2.2 7 0zM2 9.6c0-1.5 1-2.7 2.3-2.7-.4.7-.7 1.5-.1 2.3.6.7 1.5.4 1.9-.4.5 1.5 2 1.6 2.8.7.4.7.4 1.6 0 2.4-.6 1.4-2 2.5-4 2.5-2.4 0-3-1.7-2.9-2.9z"/>
      </svg>
      {count}
    </span>
  );
}

// Header pill button (40px tall, used in mobile nav).
function PillBtn({ children, onClick, primary, style }) {
  return (
    <button onClick={onClick} style={{
      height: 40, padding: '0 14px', borderRadius: 12,
      background: primary ? 'var(--accent)' : 'var(--card-2)',
      color: primary ? '#0E1A24' : 'var(--fg)',
      fontSize: 14, fontWeight: 600, letterSpacing: -0.1,
      display: 'inline-flex', alignItems: 'center', gap: 6,
      border: primary ? 'none' : '1px solid var(--hairline)',
      transition: 'background .15s, transform .1s',
      ...style,
    }} onPointerDown={(e) => e.currentTarget.style.transform = 'scale(0.97)'}
       onPointerUp={(e) => e.currentTarget.style.transform = ''}
       onPointerLeave={(e) => e.currentTarget.style.transform = ''}>
      {children}
    </button>
  );
}

// Toggle pill (segmented look — single value, on/off).
function TogglePill({ on, onClick, children, icon }) {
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
      {icon}
      {children}
    </button>
  );
}

// Segmented control (radio-style tabs).
function Segmented({ value, onChange, options, fill = false }) {
  return (
    <div style={{
      display: 'inline-flex', padding: 3, borderRadius: 11,
      background: 'var(--card-2)', border: '1px solid var(--hairline)',
      width: fill ? '100%' : undefined,
    }}>
      {options.map(o => (
        <button key={o.value} onClick={() => onChange(o.value)}
          style={{
            flex: fill ? 1 : undefined, height: 32, padding: '0 12px', borderRadius: 8,
            background: value === o.value ? 'var(--raised)' : 'transparent',
            color: value === o.value ? 'var(--fg)' : 'var(--fg-3)',
            fontSize: 13, fontWeight: 500,
            boxShadow: value === o.value ? '0 1px 2px rgba(0,0,0,0.3)' : 'none',
          }}>{o.label}</button>
      ))}
    </div>
  );
}

// Page header — sticky top bar with title + slot for actions.
function PageHeader({ title, back, actions, subtitle, large }) {
  return (
    <div style={{
      position: 'sticky', top: 0, zIndex: 30,
      background: 'color-mix(in oklab, var(--bg) 92%, transparent)',
      backdropFilter: 'blur(18px) saturate(140%)',
      WebkitBackdropFilter: 'blur(18px) saturate(140%)',
      borderBottom: '1px solid var(--hairline)',
    }}>
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8,
        padding: '8px 16px', minHeight: 44,
      }}>
        {back && (
          <button onClick={back} style={{
            width: 36, height: 36, borderRadius: 10, marginLeft: -8,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: 'var(--fg-2)',
          }}><IconChevronL size={20}/></button>
        )}
        {!large && <div style={{ fontSize: 17, fontWeight: 600, letterSpacing: -0.2, flex: 1 }}>{title}</div>}
        {large && <div style={{ flex: 1 }}/>}
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>{actions}</div>
      </div>
      {large && (
        <div style={{ padding: '0 20px 14px' }}>
          <div style={{ fontSize: 28, fontWeight: 700, letterSpacing: -0.6 }}>{title}</div>
          {subtitle && <div style={{ marginTop: 2, color: 'var(--fg-3)', fontSize: 14 }}>{subtitle}</div>}
        </div>
      )}
    </div>
  );
}

// Bottom tab bar.
function TabBar({ value, onChange }) {
  const tabs = [
    { id: 'today',     label: 'Today',     icon: <IconHome size={22}/> },
    { id: 'analytics', label: 'Analytics', icon: <IconChart size={22}/> },
    { id: 'settings',  label: 'Settings',  icon: <IconCog size={22}/> },
  ];
  return (
    <div style={{
      flexShrink: 0,
      borderTop: '1px solid var(--hairline)',
      background: 'color-mix(in oklab, var(--bg) 94%, transparent)',
      backdropFilter: 'blur(18px) saturate(140%)',
      paddingBottom: 8,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-around', padding: '8px 8px 4px' }}>
        {tabs.map(t => {
          const on = value === t.id;
          return (
            <button key={t.id} onClick={() => onChange(t.id)} style={{
              flex: 1, padding: '6px 0', borderRadius: 10,
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2,
              color: on ? 'var(--accent)' : 'var(--fg-3)',
            }}>
              {t.icon}
              <span style={{ fontSize: 11, fontWeight: 500 }}>{t.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

Object.assign(window, { TagChip, TypeBadge, StreakPill, PillBtn, TogglePill, Segmented, PageHeader, TabBar });
