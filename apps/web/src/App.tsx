import { Routes, Route, NavLink, useLocation } from 'react-router-dom';
import TodayPage from './pages/TodayPage';
import AnalyticsPage from './pages/AnalyticsPage';
import SettingsPage from './pages/SettingsPage';
import HabitDetailPage from './pages/HabitDetailPage';
import { IconHome, IconChart, IconCog } from './components/Icons';

const TABS = [
  { to: '/', label: 'Today', icon: IconHome },
  { to: '/analytics', label: 'Analytics', icon: IconChart },
  { to: '/settings', label: 'Settings', icon: IconCog },
];

export default function App() {
  const location = useLocation();
  const onDetailPage = location.pathname.startsWith('/habits/');

  return (
    <div className="habits-app">
      <div className="scroll" style={{ display: 'flex', flexDirection: 'column' }}>
        <Routes>
          <Route path="/" element={<TodayPage />} />
          <Route path="/habits/:id" element={<HabitDetailPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Routes>
      </div>

      {!onDetailPage && (
        <nav style={{
          flexShrink: 0, borderTop: '1px solid var(--hairline)',
          background: 'color-mix(in oklab, var(--bg) 94%, transparent)',
          backdropFilter: 'blur(18px) saturate(140%)',
          paddingBottom: 'calc(8px + env(safe-area-inset-bottom))',
          paddingLeft: 'env(safe-area-inset-left)',
          paddingRight: 'env(safe-area-inset-right)',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-around', padding: '8px 8px 4px' }}>
            {TABS.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} end={to === '/'} style={{ flex: 1, textDecoration: 'none' }}>
                {({ isActive }) => (
                  <div style={{
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2,
                    padding: '6px 0', borderRadius: 10,
                    color: isActive ? 'var(--accent)' : 'var(--fg-3)',
                  }}>
                    <Icon size={22} />
                    <span style={{ fontSize: 11, fontWeight: 500 }}>{label}</span>
                  </div>
                )}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}
