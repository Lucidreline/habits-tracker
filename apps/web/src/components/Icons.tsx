import type { CSSProperties } from 'react';

interface IconProps {
  size?: number;
  style?: CSSProperties;
  className?: string;
}

const Icon = ({ d, size = 20, fill = 'none', sw = 1.8, children, style, className }: {
  d?: string; size?: number; fill?: string; sw?: number;
  children?: React.ReactNode; style?: CSSProperties; className?: string;
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill}
    stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"
    style={style} className={className}>
    {d ? <path d={d} /> : children}
  </svg>
);

export const IconSearch = (p: IconProps) => (
  <Icon {...p}><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></Icon>
);
export const IconPlus = (p: IconProps) => <Icon {...p} d="M12 5v14M5 12h14" />;
export const IconStar = ({ filled, ...p }: IconProps & { filled?: boolean }) => (
  <Icon {...p} fill={filled ? 'currentColor' : 'none'}>
    <path d="M12 3l2.7 5.7 6.3.9-4.6 4.4 1.1 6.3L12 17.5 6.5 20.3l1.1-6.3L3 9.6l6.3-.9L12 3z" />
  </Icon>
);
export const IconFlame = (p: IconProps) => (
  <svg width={p.size ?? 14} height={p.size ?? 16} viewBox="0 0 14 16" fill="currentColor" style={p.style}>
    <path d="M7 0c0 2.5 1.5 3.2 1.5 5.4 0 1-.6 1.7-1.4 1.9.5-.7.4-1.5-.2-2.1C5.7 4 4.5 4.7 5 6.4c-.7-.2-1.3-.9-1.3-1.9C3.7 2.7 5.5 2.2 7 0zM2 9.6c0-1.5 1-2.7 2.3-2.7-.4.7-.7 1.5-.1 2.3.6.7 1.5.4 1.9-.4.5 1.5 2 1.6 2.8.7.4.7.4 1.6 0 2.4-.6 1.4-2 2.5-4 2.5-2.4 0-3-1.7-2.9-2.9z" />
  </svg>
);
export const IconChevronL = (p: IconProps) => <Icon {...p} d="M15 6l-6 6 6 6" />;
export const IconChevronR = (p: IconProps) => <Icon {...p} d="M9 6l6 6-6 6" />;
export const IconChevronD = (p: IconProps) => <Icon {...p} d="M6 9l6 6 6-6" />;
export const IconCheck = (p: IconProps) => <Icon {...p} d="M5 12.5l4 4L19 7" />;
export const IconClose = (p: IconProps) => <Icon {...p} d="M6 6l12 12M18 6L6 18" />;
export const IconMore = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="5" cy="12" r="1.4" fill="currentColor" />
    <circle cx="12" cy="12" r="1.4" fill="currentColor" />
    <circle cx="19" cy="12" r="1.4" fill="currentColor" />
  </Icon>
);
export const IconHome = (p: IconProps) => (
  <Icon {...p} d="M4 11l8-7 8 7v9a1 1 0 01-1 1h-4v-7h-6v7H5a1 1 0 01-1-1v-9z" />
);
export const IconChart = (p: IconProps) => (
  <Icon {...p}><path d="M4 20h16M7 16V10M12 16V6M17 16v-4" /></Icon>
);
export const IconCog = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z" />
  </Icon>
);
export const IconArchive = (p: IconProps) => (
  <Icon {...p}><path d="M3 6h18v3H3zM5 9v11a1 1 0 001 1h12a1 1 0 001-1V9M10 13h4" /></Icon>
);
export const IconTrash = (p: IconProps) => (
  <Icon {...p}><path d="M4 7h16M9 7V4h6v3M6 7l1 13a1 1 0 001 1h8a1 1 0 001-1l1-13" /></Icon>
);
export const IconEdit = (p: IconProps) => <Icon {...p} d="M14 4l6 6L9 21H3v-6L14 4z" />;
export const IconSlash = (p: IconProps) => (
  <Icon {...p}><circle cx="12" cy="12" r="9" /><path d="M5.6 5.6l12.8 12.8" /></Icon>
);
export const IconGrip = (p: IconProps) => (
  <Icon {...p} fill="currentColor" sw={0}>
    <circle cx="9" cy="6" r="1.3" /><circle cx="15" cy="6" r="1.3" />
    <circle cx="9" cy="12" r="1.3" /><circle cx="15" cy="12" r="1.3" />
    <circle cx="9" cy="18" r="1.3" /><circle cx="15" cy="18" r="1.3" />
  </Icon>
);
export const IconSend = (p: IconProps) => <Icon {...p} d="M4 12l16-8-5 18-3-7-8-3z" />;
