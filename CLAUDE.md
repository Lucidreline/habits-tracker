# Habits Tracker — Claude Code orientation

You are working in a personal habit tracker app. Read these docs at the start of every session:

- `SPEC.md` — full product spec; the source of truth for behavior
- `ROADMAP.md` — versioned task list; check off items as completed
- `_design/design.css` — design tokens (already copied into `apps/web/src/styles/tokens.css`)
- `_design/*.jsx` — reference component patterns from the design handoff (read for inspiration; do not import)

## Hard rules

- **Build/Break terminology.** "Build habit" = positive (formerly good). "Break habit" = avoidance (formerly bad). DB enum is `HabitType { BUILD BREAK }`.
- **Streaks are derived, never stored.** Compute from `Check` records on read.
- **Schedule edits apply forward only.** Never retroactively rescore historical days.
- **Auto-bad-checks** only run for BUILD habits at period close (midnight `America/Los_Angeles`, Mon for week, 1st for month). BREAK habits' unlogged days are clean by default.
- **Times stored UTC, displayed `America/Los_Angeles`.** DST handled automatically via Intl APIs or a date library (suggest `date-fns-tz`).
- **All preferences in DB**, in the single `AppSettings` row. Never localStorage.
- **Mobile-first.** Phone is primary; iPad is the wider variant.
- **Dark mode only.** No light mode toggle.

## Workflow

1. Pick the next unchecked item from `ROADMAP.md` (or whatever the user requests).
2. Update the corresponding section of `SPEC.md` if the user's request reveals a missing detail.
3. Implement.
4. Verify locally (run dev server, hit endpoints, eyeball UI).
5. Update `ROADMAP.md` checkbox.
6. Commit.

## Where things live

- Frontend pages: `apps/web/src/pages/`
- Frontend components: `apps/web/src/components/`
- Frontend hooks: `apps/web/src/hooks/`
- API routes: `apps/api/src/routes/`
- API services / business logic: `apps/api/src/services/`
- Prisma schema: `apps/api/prisma/schema.prisma`
- Design tokens: `apps/web/src/styles/tokens.css`

## When in doubt

Ask before adding new dependencies. Ask before changing the design tokens. Otherwise, follow the spec and the design references.
