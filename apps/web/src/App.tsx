import { Routes, Route, NavLink } from 'react-router-dom';
import { useEffect, useState } from 'react';
import TodayPage from './pages/TodayPage';
import AnalyticsPage from './pages/AnalyticsPage';
import SettingsPage from './pages/SettingsPage';

export default function App() {
  const [apiStatus, setApiStatus] = useState<'checking' | 'ok' | 'error'>('checking');

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d) => setApiStatus(d.status === 'ok' ? 'ok' : 'error'))
      .catch(() => setApiStatus('error'));
  }, []);

  return (
    <div className="habits-app">
      <main className="scroll" style={{ padding: '24px 16px' }}>
        <div style={{ marginBottom: 16, fontSize: 13, color: 'var(--fg-3)' }}>
          API: <span style={{ color: apiStatus === 'ok' ? 'var(--good)' : 'var(--bad)' }}>{apiStatus}</span>
        </div>
        <Routes>
          <Route path="/" element={<TodayPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Routes>
      </main>
      <nav style={{ display: 'flex', borderTop: '1px solid var(--hairline)', padding: '8px 0' }}>
        <NavLink to="/" style={tabStyle} end>Today</NavLink>
        <NavLink to="/analytics" style={tabStyle}>Analytics</NavLink>
        <NavLink to="/settings" style={tabStyle}>Settings</NavLink>
      </nav>
    </div>
  );
}

const tabStyle = ({ isActive }: { isActive: boolean }) => ({
  flex: 1,
  textAlign: 'center' as const,
  padding: '8px',
  color: isActive ? 'var(--accent)' : 'var(--fg-3)',
  textDecoration: 'none',
  fontSize: 13,
  fontWeight: 500,
});
