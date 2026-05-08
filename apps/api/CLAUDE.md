# API conventions

- Express + TypeScript + Prisma.
- Routes live under `src/routes/`. One router per resource.
- Validate request bodies with zod schemas, defined alongside the route.
- Always use the singleton Prisma client from `src/lib/prisma.ts`.
- Stored times are UTC; conversion to `America/Los_Angeles` happens in calendar logic, not at the storage layer.
- Build/Break terminology: HabitType enum is BUILD/BREAK in the schema.
- Streaks are computed dynamically from Check records, never persisted.
- Auto-bad-checks apply only to BUILD habits at period close. BREAK habits' unlogged days are clean by default.
- Schedule edits apply forward only; never rescore historical days.
