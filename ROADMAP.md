# Roadmap

This document tracks what's planned for each version. Check items off as they're completed. The overall vision lives in `SPEC.md`.

## v0 — Bootstrap (this scaffolding)

- [x] Monorepo skeleton: `apps/web` (React + Vite + TS), `apps/api` (Express + TS + Prisma)
- [x] Dev container: workspace + service compose
- [x] Workspace Dockerfile (Node, git, Claude Code CLI, Prisma CLI, psql)
- [x] `compose.yml` + `compose.dev.yml` for web, api, postgres
- [x] `.env.dev.example` committed; `.env.dev` gitignored
- [x] `README.md` with quickstart
- [x] `CLAUDE.md` files at root and in each app
- [x] Prisma schema with all models + initial migration
- [x] API health check endpoint with DB connectivity test
- [x] Web app stub with bottom-tab nav + placeholder pages + API status indicator
- [x] Design tokens copied from `_design/design.css` to `apps/web/src/styles/tokens.css`

## v1 — MVP (the daily loop)

**Goal:** ship the core experience. Open the app, see habits, check them off, see streaks, write reflections. Everything you need for the daily-use loop, and nothing else.

### Backend
- [x] CRUD endpoints for habits (including archive/unarchive)
- [x] CRUD endpoints for tags
- [x] CRUD endpoints for checks (including backfill, uncheck)
- [x] CRUD endpoints for reflections
- [x] AppSettings GET/PATCH endpoint
- [x] Streak computation logic (dynamic, derived from checks; covers all five rule cases in SPEC)
- [x] Auto-bad-check job for BUILD habits at period boundaries (daily / weekly / monthly cron)
- [x] Timezone-aware date handling (`America/Los_Angeles`, DST-safe)
- [x] Seed script with a few sample habits for dev

### Frontend
- [x] Today page: card grid (1-col phone, 2-col iPad), search bar, tag filter, today toggle, archive toggle, summary strip
- [x] Habit card component matching the design
- [x] Drag-reorder cards (with favorites pinned to top)
- [x] Quick-check button on cards
- [x] Habit detail page: full info, GitHub-style yearly chart, reflection feed, prev/next arrows, edit/archive/delete
- [x] Add/edit habit modal: name, type segmented, description, schedule builder, tags (autosuggest + inline create), CRR collapsible
- [x] Settings page: week start, timezone display, tag management (rename/recolor/delete), archived habits list
- [x] Backfill / uncheck UI for past days (calendar picker on detail page)
- [x] Bottom tab bar with proper routing

## v2 — Analytics & polish

- [x] Analytics page route + filter bar with persistence in DB
- [x] Chart: completion rate over time (line/area)
- [x] Chart: completion rate by tag (top 6 horizontal bars in tag colors)
- [x] Chart: build vs break daily pass rate (side-by-side stat cards)
- [x] Chart: day-of-week heatmap
- [x] Strongest / weakest habit ranking with BREAK habits weighted 3x
- [x] Aggregate yearly contribution chart (all habits combined)
- [x] Pinnable / reorderable graphs on analytics page
- [x] Global reflections feed with keyword search + filters (tag, habit type, archived)
- [x] "Extra" celebration: brighter color + `count/target` overlay on chart cells when over-completed
- [x] Tag merge functionality

## v3 — Break-habit refinement

- [x] Decaying slip targets / offboarding curves for BREAK habits (e.g. "max 3/wk reducing to 0 over 8 weeks")
- [x] Per-habit strict mode toggle (override default streak rules)

## v4 — Self-hosting deployment

- [x] Multi-stage Dockerfiles verified for `prod` target
- [x] `compose.staging.yml` + `compose.prod.yml`
- [ ] Migrate repo from GitHub to self-hosted Gitea
- [ ] Gitea Actions runner on the VM for build + deploy
- [x] Nginx reverse proxy for friendly hostnames behind Tailscale
- [x] Postgres backup script + retention policy

## v5+ — Future

- [x] PWA / offline support
- [x] Notifications / reminders
- [x] Data export (JSON, CSV)
- [x] Habit templates / sharing presets
- [ ] Habit groups / parent-child habits
