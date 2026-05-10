# Session Progress

Quick reference for picking up where we left off. Check `ROADMAP.md` for the canonical task list.

## Status

| Version | Status |
|---------|--------|
| v0 Bootstrap | Complete |
| v1 MVP | Complete |
| v2 Analytics & Polish | Complete |
| v3 Break-habit refinement | Complete |
| v4 Self-hosting deployment | **Partially complete** (Gitea items remain) |
| v5+ Future | **Mostly complete** (habit groups skipped) |

## v5 — What's done

- **PWA**: `public/manifest.json` + `public/icon.svg` + `public/sw.js` (cache-first assets, network-first navigation, offline shell fallback). Registered in `main.tsx`, linked in `index.html`.
- **Notifications**: `reminderTime String?` on Habit (schema pushed). Time picker in HabitModal. `useNotifications` hook fires browser notifications at the reminder time if habit is unfinished. Settings page shows permission state + Enable button.
- **Data export**: `GET /api/export?format=json` (full nested JSON) and `?format=csv` (flat check log). Download buttons in Settings under "Export data".
- **Templates**: 10 built-in templates in HabitModal (horizontal scroll, add-mode only). Clicking populates form fields.

## v5 — What remains

- Habit groups / parent-child habits (skipped — no spec detail, complex schema change)

## v4 — What remains (infrastructure, done on the VM)

- Migrate repo from GitHub to self-hosted Gitea
- Gitea Actions runner on the VM for build + deploy

## Key fixes made earlier (v1 debugging)

- **Streak showing 0**: seed was setting `createdAt: now()`. Fixed with `createdAt: dateBack(90)` in seed.
- **Vite EACCES**: `node_modules/.vite` owned by root. Fixed with `cacheDir: '/tmp/vite-cache'` in `vite.config.ts`.
- **Duplicate history values**: seed run twice. Fixed with `deleteMany` before inserting.
- **`prisma migrate dev` fails**: migrations dir root-owned. Use `prisma db push` for schema changes in dev.

## How to start prod locally (to test Docker builds)

```bash
# From /workspace
cp .env.dev.example .env.prod   # then fill in real values
docker compose -f compose.prod.yml --env-file .env.prod up --build
```

## Schema change note

`reminderTime` was added to Habit via `prisma db push`. If the API container is rebuilt from scratch, the migration will be missing from the migrations directory. For production, manually add a migration:

```sql
ALTER TABLE "Habit" ADD COLUMN "reminderTime" TEXT;
```
