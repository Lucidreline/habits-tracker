// data.js — Sample data for the habit tracker prototype.
// Generates realistic mock contribution histories deterministically (seeded
// PRNG) so re-renders are stable and the streak math agrees with the chart.

(function () {
  // mulberry32 — tiny seeded PRNG
  const seed = (s) => () => {
    s |= 0; s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const TAGS = [
    { id: 'reading',       name: 'reading',       color: 'var(--tag-sky)' },
    { id: 'focus',         name: 'focus',         color: 'var(--tag-indigo)' },
    { id: 'mindfulness',   name: 'mindfulness',   color: 'var(--tag-violet)' },
    { id: 'health',        name: 'health',        color: 'var(--tag-green)' },
    { id: 'energy',        name: 'energy',        color: 'var(--tag-lime)' },
    { id: 'reflection',    name: 'reflection',    color: 'var(--tag-teal)' },
    { id: 'relationships', name: 'relationships', color: 'var(--tag-rose)' },
    { id: 'creative',      name: 'creative',      color: 'var(--tag-magenta)' },
  ];

  const PALETTE = [
    { id: 'rose',    color: 'var(--tag-rose)' },
    { id: 'pink',    color: 'var(--tag-pink)' },
    { id: 'magenta', color: 'var(--tag-magenta)' },
    { id: 'violet',  color: 'var(--tag-violet)' },
    { id: 'indigo',  color: 'var(--tag-indigo)' },
    { id: 'blue',    color: 'var(--tag-blue)' },
    { id: 'sky',     color: 'var(--tag-sky)' },
    { id: 'cyan',    color: 'var(--tag-cyan)' },
    { id: 'teal',    color: 'var(--tag-teal)' },
    { id: 'green',   color: 'var(--tag-green)' },
    { id: 'lime',    color: 'var(--tag-lime)' },
    { id: 'olive',   color: 'var(--tag-olive)' },
  ];

  // 365 days of history. value semantics:
  //   good habit: 0..1 fraction of target met that day; null = unlogged
  //   bad habit: 1 = avoided, -1 = slipped, null = unlogged
  function genHistory(seedNum, type, opts = {}) {
    const rng = seed(seedNum);
    const days = 365;
    const arr = new Array(days);
    const baseRate = opts.baseRate ?? 0.78; // probability of logging
    const successRate = opts.successRate ?? 0.72;
    let momentum = 0.5;
    for (let i = 0; i < days; i++) {
      // weekend-ish dips for some habits
      const dow = (i + 4) % 7; // arbitrary day-of-week
      const dipsWeekend = opts.dipsWeekend && (dow === 5 || dow === 6);
      const logged = rng() < (baseRate - (dipsWeekend ? 0.18 : 0));
      if (!logged) { arr[i] = null; continue; }
      momentum = momentum * 0.85 + (rng() < successRate ? 1 : 0) * 0.15;
      if (type === 'good') {
        const r = rng();
        if (r < 0.10) arr[i] = 0;
        else if (r < 0.35) arr[i] = 0.5;
        else if (r < 0.75) arr[i] = 1;
        else arr[i] = Math.min(1, 0.5 + rng() * 0.6);
      } else {
        arr[i] = rng() < successRate ? 1 : -1;
      }
    }
    return arr;
  }

  // Walk back from today and count consecutive successes (>0 for good, ===1 for bad).
  function calcStreak(history, type) {
    let s = 0;
    for (let i = history.length - 1; i >= 0; i--) {
      const v = history[i];
      if (v === null) { if (i === history.length - 1) continue; break; }
      if (type === 'good' ? v >= 1 : v === 1) s++;
      else break;
    }
    return s;
  }

  function calcBest(history, type) {
    let best = 0, run = 0;
    for (const v of history) {
      if (v === null) continue;
      if (type === 'good' ? v >= 1 : v === 1) { run++; if (run > best) best = run; }
      else run = 0;
    }
    return best;
  }

  // Force-set today/yesterday for narrative coherence with the cards we want to show.
  function setRecent(arr, recent /* [today, yesterday, ...] oldest-last */) {
    for (let k = 0; k < recent.length; k++) {
      arr[arr.length - 1 - k] = recent[k];
    }
  }

  const HABITS = [
    {
      id: 'h-read', name: 'Read 30 minutes', type: 'good', favorite: true, archived: false,
      description: 'Books, long-form articles. No skimming. Phone in another room.',
      schedule: { period: 'day', target: 1, weekdays: null },
      tags: ['reading', 'focus'],
      cue: 'After dinner, when the kitchen is clean.',
      craving: 'Quiet brain. A different world for half an hour.',
      response: 'Pick up the book on the nightstand and read until the timer ends.',
      reward: 'Mark the page. Tea. Calm before bed.',
      todayProgress: 1, todayTarget: 1,
      _hist: null,
    },
    {
      id: 'h-social', name: 'No social media before noon', type: 'bad', favorite: true, archived: false,
      description: 'Mornings are for me, not for the feed.',
      schedule: { period: 'day', target: 1, weekdays: null },
      tags: ['focus', 'mindfulness'],
      cue: 'Reaching for the phone in bed.',
      craving: 'Novelty hit. Quick dopamine.',
      response: 'Open a book or stretch instead. Phone stays face-down.',
      reward: 'Calmer mood through lunch. Fewer rabbit holes.',
      todayResult: 1, // avoided so far today
      _hist: null,
    },
    {
      id: 'h-water', name: 'Drink 8 glasses of water', type: 'good', favorite: false, archived: false,
      description: 'A pint glass on the desk. Refilled before each meeting.',
      schedule: { period: 'day', target: 8, weekdays: null },
      tags: ['health', 'energy'],
      cue: 'Empty glass at the edge of the desk.',
      craving: 'Less afternoon sluggishness.',
      response: 'Walk to kitchen, refill, take three sips immediately.',
      reward: 'Clearer head at 4pm. Better sleep that night.',
      todayProgress: 5, todayTarget: 8,
      _hist: null,
    },
    {
      id: 'h-workout', name: 'Strength training', type: 'good', favorite: true, archived: false,
      description: 'Compound lifts, 45 min. Track in notebook.',
      schedule: { period: 'week', target: 4, weekdays: ['Mon', 'Wed', 'Fri', 'Sat'] },
      tags: ['health', 'energy'],
      cue: '7am alarm, gym bag already by the door.',
      craving: 'Energy. Strength. Time alone with music.',
      response: 'Drive to gym, run program, log the sets.',
      reward: 'Endorphins. Visible progression in the notebook.',
      todayProgress: 1, todayTarget: 1,
      _hist: null,
    },
    {
      id: 'h-snack', name: 'No snacks after 9pm', type: 'bad', favorite: false, archived: false,
      description: 'Boredom eating, not hunger eating.',
      schedule: { period: 'day', target: 1, weekdays: null },
      tags: ['health'],
      cue: 'Couch + show. Hand drifts toward the kitchen.',
      craving: 'Salty crunch. Something to do.',
      response: 'Brush teeth early. Herbal tea instead.',
      reward: 'Less heartburn. Lighter mornings.',
      todayResult: -1, // slipped today
      _hist: null,
    },
    {
      id: 'h-journal', name: 'Evening journal', type: 'good', favorite: false, archived: false,
      description: 'Three lines: what happened, how I felt, what I noticed.',
      schedule: { period: 'day', target: 1, weekdays: null },
      tags: ['reflection', 'mindfulness'],
      cue: 'Closing the laptop for the night.',
      craving: 'Closure on the day. Quieter mind.',
      response: 'Open journal app, three lines, close.',
      reward: 'Better sleep. Pattern recognition over weeks.',
      todayProgress: 0, todayTarget: 1,
      _hist: null,
    },
    {
      id: 'h-call', name: 'Call mom or dad', type: 'good', favorite: false, archived: false,
      description: 'A real call, not a text. At least 10 minutes.',
      schedule: { period: 'week', target: 1, weekdays: null },
      tags: ['relationships'],
      cue: 'Sunday morning coffee.',
      craving: 'Connection. Hearing their voices.',
      response: 'Dial. Walk around the block while we talk.',
      reward: 'Lighter chest all week.',
      todayProgress: 0, todayTarget: 0, // not scheduled today
      _hist: null,
    },
    {
      id: 'h-french', name: 'Duolingo French', type: 'good', favorite: false, archived: true,
      description: 'Paused while traveling.',
      schedule: { period: 'day', target: 1, weekdays: null },
      tags: ['creative', 'focus'],
      cue: '', craving: '', response: '', reward: '',
      todayProgress: 0, todayTarget: 1,
      _hist: null,
    },
  ];

  // Generate histories + streaks.
  HABITS.forEach((h, i) => {
    const opts = h.id === 'h-read' ? { baseRate: 0.85, successRate: 0.78, dipsWeekend: true }
              : h.id === 'h-social' ? { baseRate: 0.95, successRate: 0.85 }
              : h.id === 'h-water' ? { baseRate: 0.9, successRate: 0.66 }
              : h.id === 'h-workout' ? { baseRate: 0.7, successRate: 0.82 }
              : h.id === 'h-snack' ? { baseRate: 0.92, successRate: 0.55 }
              : h.id === 'h-journal' ? { baseRate: 0.7, successRate: 0.6 }
              : h.id === 'h-call' ? { baseRate: 0.4, successRate: 0.7 }
              : { baseRate: 0.3, successRate: 0.5 };
    h._hist = genHistory(7 + i * 13, h.type, opts);

    // Tweak today/recent so card states match the streaks people expect.
    if (h.id === 'h-read')    setRecent(h._hist, [1,1,1,1,1,1,1,1,1,1,1,1,0.5,1]);   // 12+ streak
    if (h.id === 'h-social')  setRecent(h._hist, [1,1,1,1,1,-1,1,1]);                 // 5 streak
    if (h.id === 'h-water')   setRecent(h._hist, [0.62,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]); // ongoing 21
    if (h.id === 'h-workout') setRecent(h._hist, [1,null,null,1,null,1]);             // 3 weekly
    if (h.id === 'h-snack')   setRecent(h._hist, [-1,1,1,1,-1]);                       // 0 (slipped today)
    if (h.id === 'h-journal') setRecent(h._hist, [0,1,1,1,1,1,1,1]);                  // 7 (today not done yet)
    if (h.id === 'h-call')    setRecent(h._hist, [null,null,null,1,null,null,null,null,null,null,1]);

    h.streak = calcStreak(h._hist, h.type);
    h.bestStreak = calcBest(h._hist, h.type);
  });

  // Reflections — per-habit + global timeline.
  const REFLECTIONS = [
    { id: 'r1',  habitId: 'h-read',    ts: '2026-05-06T22:14', body: 'Finished the Le Guin. Easier when phone stays downstairs — that\'s the lever.' },
    { id: 'r2',  habitId: 'h-read',    ts: '2026-05-04T22:30', body: 'Skipped tonight. Tired. Not catastrophizing — just noting.' },
    { id: 'r3',  habitId: 'h-read',    ts: '2026-04-29T21:55', body: 'Two weeks straight. The cue (kitchen clean → couch) is doing all the work now.' },
    { id: 'r4',  habitId: 'h-social',  ts: '2026-05-06T12:30', body: 'Made it past noon again. Mornings feel longer in a good way.' },
    { id: 'r5',  habitId: 'h-social',  ts: '2026-05-01T13:10', body: 'Slipped on Wednesday. The trigger was an email I didn\'t want to answer.' },
    { id: 'r6',  habitId: 'h-water',   ts: '2026-05-05T17:00', body: 'Big glass on the desk is the whole trick. Out of sight = out of mind.' },
    { id: 'r7',  habitId: 'h-workout', ts: '2026-05-06T08:20', body: 'Squat PR — 100kg x 5. Feels sustainable, not maxing.' },
    { id: 'r8',  habitId: 'h-workout', ts: '2026-04-27T08:00', body: 'Rough sleep but showed up. Half-effort session counts more than zero.' },
    { id: 'r9',  habitId: 'h-snack',   ts: '2026-05-06T23:40', body: 'Slipped. Bowl of chips during the show. Boredom, not hunger.' },
    { id: 'r10', habitId: 'h-snack',   ts: '2026-05-02T22:45', body: 'Tea worked. Brushed teeth at 9 — that\'s the cue I want to keep.' },
    { id: 'r11', habitId: 'h-journal', ts: '2026-05-05T23:00', body: 'Three lines. Smaller than I think it should be, which is why it works.' },
    { id: 'r12', habitId: 'h-call',    ts: '2026-05-04T10:30', body: 'Talked to dad about the garden for 40 min. He sounded happy.' },
  ].sort((a, b) => b.ts.localeCompare(a.ts));

  window.HABITS_DATA = {
    HABITS, TAGS, PALETTE, REFLECTIONS,
    // helpers
    seed, calcStreak, calcBest,
  };
})();
