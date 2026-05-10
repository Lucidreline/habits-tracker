import { useState, useEffect, useCallback } from 'react';
import type { AppSettings } from '../types';
import { getSettings } from '../lib/api';

export function useSettings() {
  const [settings, setSettings] = useState<AppSettings | null>(null);

  const refresh = useCallback(async () => {
    try {
      const data = await getSettings();
      setSettings(data);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  return { settings, setSettings, refresh };
}
