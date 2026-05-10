import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function dateBack(daysAgo: number): Date {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - daysAgo);
  return d;
}

async function main() {
  console.log('Seeding…');

  // Upsert AppSettings
  await prisma.appSettings.upsert({ where: { id: 1 }, create: {}, update: {} });

  // Tags
  const [health, focus, mind, creative, relationships] = await Promise.all([
    prisma.tag.upsert({ where: { name: 'health' }, create: { name: 'health', color: 'tag-green' }, update: {} }),
    prisma.tag.upsert({ where: { name: 'focus' }, create: { name: 'focus', color: 'tag-indigo' }, update: {} }),
    prisma.tag.upsert({ where: { name: 'mindfulness' }, create: { name: 'mindfulness', color: 'tag-violet' }, update: {} }),
    prisma.tag.upsert({ where: { name: 'creative' }, create: { name: 'creative', color: 'tag-magenta' }, update: {} }),
    prisma.tag.upsert({ where: { name: 'relationships' }, create: { name: 'relationships', color: 'tag-rose' }, update: {} }),
  ]);

  // ─── Habits ───────────────────────────────────────────────────────────────

  const habitCreatedAt = dateBack(90);

  const readHabit = await prisma.habit.upsert({
    where: { id: 'seed-read' },
    create: {
      id: 'seed-read',
      name: 'Read 30 minutes',
      type: 'BUILD',
      description: 'Books, long-form articles. No skimming. Phone in another room.',
      period: 'DAY',
      targetCount: 1,
      favorite: true,
      sortOrder: 1,
      createdAt: habitCreatedAt,
      cue: 'After dinner, when the kitchen is clean.',
      craving: 'Quiet brain. A different world for half an hour.',
      response: 'Pick up the book on the nightstand and read until the timer ends.',
      reward: 'Mark the page. Tea. Calm before bed.',
      tags: { create: [{ tagId: focus.id }] },
    },
    update: { createdAt: habitCreatedAt },
  });

  const workoutHabit = await prisma.habit.upsert({
    where: { id: 'seed-workout' },
    create: {
      id: 'seed-workout',
      name: 'Strength training',
      type: 'BUILD',
      description: 'Compound lifts, 45 min. Track in notebook.',
      period: 'WEEK',
      targetCount: 3,
      favorite: true,
      sortOrder: 2,
      createdAt: habitCreatedAt,
      cue: '7am alarm, gym bag already by the door.',
      craving: 'Energy. Strength. Time alone with music.',
      response: 'Drive to gym, run program, log the sets.',
      reward: 'Endorphins. Visible progression in the notebook.',
      tags: { create: [{ tagId: health.id }] },
    },
    update: { createdAt: habitCreatedAt },
  });

  const socialHabit = await prisma.habit.upsert({
    where: { id: 'seed-social' },
    create: {
      id: 'seed-social',
      name: 'No social media before noon',
      type: 'BREAK',
      description: 'Mornings are for me, not for the feed.',
      period: 'DAY',
      targetCount: 0,
      favorite: false,
      sortOrder: 3,
      createdAt: habitCreatedAt,
      cue: 'Reaching for the phone in bed.',
      craving: 'Novelty hit. Quick dopamine.',
      response: 'Open a book or stretch instead. Phone stays face-down.',
      reward: 'Calmer mood through lunch. Fewer rabbit holes.',
      tags: { create: [{ tagId: focus.id }, { tagId: mind.id }] },
    },
    update: { createdAt: habitCreatedAt },
  });

  const journalHabit = await prisma.habit.upsert({
    where: { id: 'seed-journal' },
    create: {
      id: 'seed-journal',
      name: 'Evening journal',
      type: 'BUILD',
      description: 'Three lines: what happened, how I felt, what I noticed.',
      period: 'DAY',
      targetCount: 1,
      favorite: false,
      sortOrder: 4,
      createdAt: habitCreatedAt,
      cue: 'Closing the laptop for the night.',
      craving: 'Closure on the day. Quieter mind.',
      response: 'Open journal app, three lines, close.',
      reward: 'Better sleep. Pattern recognition over weeks.',
      tags: { create: [{ tagId: mind.id }] },
    },
    update: { createdAt: habitCreatedAt },
  });

  const callHabit = await prisma.habit.upsert({
    where: { id: 'seed-call' },
    create: {
      id: 'seed-call',
      name: 'Call mom or dad',
      type: 'BUILD',
      description: 'A real call, not a text. At least 10 minutes.',
      period: 'WEEK',
      targetCount: 1,
      favorite: false,
      sortOrder: 5,
      createdAt: habitCreatedAt,
      cue: 'Sunday morning coffee.',
      craving: 'Connection. Hearing their voices.',
      response: 'Dial. Walk around the block while we talk.',
      reward: 'Lighter chest all week.',
      tags: { create: [{ tagId: relationships.id }] },
    },
    update: { createdAt: habitCreatedAt },
  });

  // Clear existing seed data to keep re-runs idempotent
  const seedHabitIds = [readHabit.id, workoutHabit.id, socialHabit.id, journalHabit.id, callHabit.id];
  await prisma.check.deleteMany({ where: { habitId: { in: seedHabitIds } } });
  await prisma.reflection.deleteMany({ where: { habitId: { in: seedHabitIds } } });

  // ─── Checks (past 60 days of realistic data) ──────────────────────────────

  const checks: Parameters<typeof prisma.check.createMany>[0]['data'] = [];

  // Read habit: ~80% success rate, daily
  for (let i = 60; i >= 1; i--) {
    if (Math.random() < 0.82) {
      checks.push({ habitId: readHabit.id, date: dateBack(i), result: 'GOOD' });
    }
  }
  // Ensure last 8 days are good (nice streak)
  for (let i = 8; i >= 1; i--) {
    checks.push({ habitId: readHabit.id, date: dateBack(i), result: 'GOOD' });
  }

  // Workout: 3x/week, intermittent
  for (let i = 56; i >= 1; i--) {
    const dow = dateBack(i).getUTCDay();
    if ([1, 3, 6].includes(dow) && Math.random() < 0.78) {
      checks.push({ habitId: workoutHabit.id, date: dateBack(i), result: 'GOOD' });
    }
  }

  // Social media: mostly avoided, occasional slip
  for (let i = 60; i >= 1; i--) {
    const rng = Math.random();
    if (rng < 0.80) {
      checks.push({ habitId: socialHabit.id, date: dateBack(i), result: 'GOOD' });
    } else if (rng < 0.92) {
      checks.push({ habitId: socialHabit.id, date: dateBack(i), result: 'BAD' });
    }
  }
  // Last 5 days: clean
  for (let i = 5; i >= 1; i--) {
    checks.push({ habitId: socialHabit.id, date: dateBack(i), result: 'GOOD' });
  }

  // Journal: 65% completion
  for (let i = 60; i >= 1; i--) {
    if (Math.random() < 0.65) {
      checks.push({ habitId: journalHabit.id, date: dateBack(i), result: 'GOOD' });
    }
  }

  // Call parents: roughly weekly
  for (let i = 56; i >= 1; i--) {
    const dow = dateBack(i).getUTCDay();
    if (dow === 0 && Math.random() < 0.75) {
      checks.push({ habitId: callHabit.id, date: dateBack(i), result: 'GOOD' });
    }
  }

  // Remove duplicates (same habitId + date) and insert
  const seen = new Set<string>();
  const deduped = checks.filter((c) => {
    const key = `${c.habitId}:${(c.date as Date).toISOString().slice(0, 10)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  await prisma.check.createMany({ data: deduped, skipDuplicates: true });

  // ─── Reflections ──────────────────────────────────────────────────────────

  const reflections = [
    { habitId: readHabit.id, body: 'Finished the Le Guin. Easier when phone stays downstairs — that\'s the lever.' },
    { habitId: readHabit.id, body: 'Two weeks straight. The cue (kitchen clean → couch) is doing all the work now.' },
    { habitId: workoutHabit.id, body: 'Squat PR — 100kg x 5. Feels sustainable, not maxing.' },
    { habitId: workoutHabit.id, body: 'Rough sleep but showed up. Half-effort session counts more than zero.' },
    { habitId: socialHabit.id, body: 'Made it past noon again. Mornings feel longer in a good way.' },
    { habitId: socialHabit.id, body: 'Slipped on Wednesday. The trigger was an email I didn\'t want to answer.' },
    { habitId: journalHabit.id, body: 'Three lines. Smaller than I think it should be, which is why it works.' },
  ];

  for (const r of reflections) {
    await prisma.reflection.create({ data: r });
  }

  console.log('Seed complete.');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
