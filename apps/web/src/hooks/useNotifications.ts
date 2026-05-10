import { useEffect, useRef } from 'react';
import type { Habit } from '../types';

export function useNotifications(habits: Habit[]) {
  const fired = useRef(new Set<string>());

  useEffect(() => {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;

    const check = () => {
      const now = new Date();
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

      for (const habit of habits) {
        if (!habit.reminderTime || habit.archived) continue;
        if (habit.reminderTime !== timeStr) continue;

        const key = `${habit.id}-${timeStr}-${now.toDateString()}`;
        if (fired.current.has(key)) continue;

        // Already completed today
        const done =
          habit.type === 'BUILD'
            ? habit.todayTarget > 0 && habit.todayProgress >= habit.todayTarget
            : habit.todayResult === 'GOOD';
        if (done) continue;

        fired.current.add(key);
        new Notification(`Reminder: ${habit.name}`, {
          body: habit.description || (habit.type === 'BUILD' ? "Time to build your habit!" : "Stay on track!"),
          icon: '/icon.svg',
          tag: habit.id,
        });
      }
    };

    check();
    const id = setInterval(check, 60_000);
    return () => clearInterval(id);
  }, [habits]);
}

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!('Notification' in window)) return 'denied';
  if (Notification.permission === 'granted') return 'granted';
  return Notification.requestPermission();
}
