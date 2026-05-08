// icons.jsx — Minimal stroke icons. 24×24 viewBox, currentColor.
const Icon = ({ d, size = 20, fill = 'none', sw = 1.8, children, style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke="currentColor"
    strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" style={style}>
    {d ? <path d={d} /> : children}
  </svg>
);

const IconSearch   = (p) => <Icon {...p}><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></Icon>;
const IconPlus     = (p) => <Icon {...p}><path d="M12 5v14M5 12h14"/></Icon>;
const IconStar     = ({ filled, ...p }) => (
  <Icon {...p} fill={filled ? 'currentColor' : 'none'}>
    <path d="M12 3l2.7 5.7 6.3.9-4.6 4.4 1.1 6.3L12 17.5 6.5 20.3l1.1-6.3L3 9.6l6.3-.9L12 3z"/>
  </Icon>
);
const IconFlame    = (p) => (
  <Icon {...p} fill="currentColor" sw={0}>
    <path d="M12 2c.5 3 3 4 3 7 0 1.4-.6 2.5-1.5 3 .5-1 .5-2-.2-2.8C12.5 8.5 11 9 11 11c-1 0-2-1-2-2.5C8 6 10 5 11 2c.4 1 .6 1.6.5 2-.1.6 0 1.3.5-2zM6 14c0-2 1.5-3.5 3-3.5-.5 1-1 2 0 3 .8.8 2 .5 2.5-.5.5 2 2.5 2 3.5 1 .5 1 .5 2 0 3-.6 1.5-2.5 3-5 3-3 0-4-2-4-3.5z"/>
  </Icon>
);
const IconChevronL = (p) => <Icon {...p} d="M15 6l-6 6 6 6"/>;
const IconChevronR = (p) => <Icon {...p} d="M9 6l6 6-6 6"/>;
const IconChevronD = (p) => <Icon {...p} d="M6 9l6 6 6-6"/>;
const IconCheck    = (p) => <Icon {...p} d="M5 12.5l4 4L19 7"/>;
const IconClose    = (p) => <Icon {...p} d="M6 6l12 12M18 6L6 18"/>;
const IconMore     = (p) => <Icon {...p}><circle cx="5" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="19" cy="12" r="1.4" fill="currentColor"/></Icon>;
const IconHome     = (p) => <Icon {...p} d="M4 11l8-7 8 7v9a1 1 0 01-1 1h-4v-7h-6v7H5a1 1 0 01-1-1v-9z"/>;
const IconChart    = (p) => <Icon {...p}><path d="M4 20h16M7 16V10M12 16V6M17 16v-4"/></Icon>;
const IconCog      = (p) => <Icon {...p}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/></Icon>;
const IconArchive  = (p) => <Icon {...p}><path d="M3 6h18v3H3zM5 9v11a1 1 0 001 1h12a1 1 0 001-1V9M10 13h4"/></Icon>;
const IconTrash    = (p) => <Icon {...p}><path d="M4 7h16M9 7V4h6v3M6 7l1 13a1 1 0 001 1h8a1 1 0 001-1l1-13"/></Icon>;
const IconEdit     = (p) => <Icon {...p}><path d="M14 4l6 6L9 21H3v-6L14 4z"/></Icon>;
const IconFilter   = (p) => <Icon {...p} d="M3 5h18M6 12h12M10 19h4"/>;
const IconSlash    = (p) => <Icon {...p}><circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/></Icon>;
const IconGrip     = (p) => (
  <Icon {...p} fill="currentColor" sw={0}>
    <circle cx="9" cy="6" r="1.3"/><circle cx="15" cy="6" r="1.3"/>
    <circle cx="9" cy="12" r="1.3"/><circle cx="15" cy="12" r="1.3"/>
    <circle cx="9" cy="18" r="1.3"/><circle cx="15" cy="18" r="1.3"/>
  </Icon>
);
const IconSend     = (p) => <Icon {...p}><path d="M4 12l16-8-5 18-3-7-8-3z"/></Icon>;
const IconClock    = (p) => <Icon {...p}><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></Icon>;

Object.assign(window, {
  IconSearch, IconPlus, IconStar, IconFlame, IconChevronL, IconChevronR, IconChevronD,
  IconCheck, IconClose, IconMore, IconHome, IconChart, IconCog, IconArchive, IconTrash,
  IconEdit, IconFilter, IconSlash, IconGrip, IconSend, IconClock,
});
