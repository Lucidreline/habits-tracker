import { useState, useEffect, useCallback } from 'react';
import type { Tag } from '../types';
import { getTags } from '../lib/api';

export function useTags() {
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const data = await getTags();
      setTags(data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  return { tags, setTags, loading, refresh };
}
