# Habit Tracker — Spec

## Overview

A personal habit tracker built for self-hosting on a private VM behind Tailscale. Single-user, no auth, mobile-first (phone + iPad). Tracks both Build habits (develop) and Break habits (avoid), with flexible scheduling, streaks, reflections, and analytics.

## Stack

- **Frontend:** React + Vite + TypeScript, mobile-first, dark mode only
- **Backend:** Express + TypeScript + Prisma
- **Database:** Postgres
- **Containers:** Docker (Compose for both dev and prod)
- **Dev environment:** Workspace dev container + service containers (web, api, postgres) on a shared network

## Terminology

- **Build habit** — a habit to develop (formerly "good"). Logging a check = "I did this."
- **Break habit** — a habit to avoid (formerly "bad"). Logging a "good" check = "I successfully avoided this." Logging a "bad" check = "I slipped."

The database stores this as `HabitType { BUILD, BREAK }`.

## Core Concepts

### Habit

A habit has:

- **Name** (required)
- **Type** — `BUILD` or `BREAK` (required)
- **Description** (optional)
- **Tags** — zero or more, references to Tag entities
- **Schedule** (required):
  - **Period** — `DAY`, `WEEK`, or `MONTH`
  - **Target count** — integer ≥ 1 for BUILD; integer ≥ 0 for BREAK (0 = full abstinence)
  - **Locked weekdays** (optional, mutually exclusive with floating-count) — set of weekdays the habit is required on (e.g. Mon/Wed/Fri)
- **Cue / Craving / Response / Reward** — four optional free-text fields
- **Archived** — boolean (false default)
- **Favorite** — boolean

Habits can be edited after creation. **Schedule changes apply forward only** — historical days keep their original scoring against the old schedule.

### Check

A check is a logged event against a habit on a specific date.

- **Good check (`GOOD`)** — for BUILD habits = "I did this"; for BREAK habits = "I successfully avoided this"
- **Bad check (`BAD`)** — for BUILD habits = "I missed this"; for BREAK habits = "I slipped and did this"

Checks can be backfilled (added for past dates) and unchecked (removed) at any time. Past entries are not locked.

### Auto-checks at period boundaries

At the end of each period (using `America/Los_Angeles` time, DST-aware):

- **BUILD habits:** if the period's target was not met, missing portions are filled with auto-bad-checks (`isAuto = true`). Daily targets close at midnight PT; weekly targets close Sunday→Monday at midnight PT; monthly targets close on the 1st at midnight PT.
- **BREAK habits:** **no auto-checking.** Unlogged days are assumed clean (auto-good). Slips must be manually logged.

### Streak rules

A streak counts consecutive successful days, expressed in days regardless of habit period.

- **BUILD, daily target:** day succeeds only if target fully met. 4 of 5 fails the same as 0 of 1.
- **BUILD, locked weekdays:** scheduled days must hit target; non-scheduled days don't affect the streak.
- **BUILD, floating weekly target:** streak ticks +7 at end of a successful week (Sunday night), full reset on a missed week.
- **BUILD, floating monthly target:** streak ticks +N (days in that month) on success, full reset on miss.
- **BREAK, target = 0 (full abstinence):** any logged slip breaks the streak immediately.
- **BREAK, target > 0:** streak counts successful periods (e.g. weeks where slip count stayed ≤ target). Slips within tolerance do not break the streak.

**Backfill can retroactively repair a broken streak.** Streaks are computed dynamically from check data, not stored.

### Tags

- Have a name and a color from a 12-color curated palette (see design tokens).
- **Renaming or recoloring** propagates to all habits using the tag.
- **Deleting a tag** removes it from associated habits but does not delete the habits.
- **Autosuggest** from existing tags during habit creation. New tags can also be created inline during habit creation (color picker shown).

### Reflections

- Free-form timestamped notes attached to a habit.
- Plain text.
- Displayed as a feed (most recent first), input field to append.
- Editable / deletable.
- **On hard delete of a habit:** reflections cascade-delete.
- **On archive of a habit:** reflections preserved, accessible from the archived detail view and the global feed.

## Pages

### 1. Today (main)

- Card grid: 1 column on phone, 2 columns on iPad.
- Above the cards:
  - Summary strip (today's completion %, current best streak across all habits)
  - Search bar (searches habit names only)
  - Tag filter (multi-select chips, applied on top of search)
  - "Today" toggle (shows only habits with action due today)
  - "Archived" toggle (archived cards appear faded at the bottom)
  - Add habit button (top-right primary pill)
- Each card shows:
  - Type badge ("+ build" or "− break" pill)
  - Name
  - Today's progress (e.g. "1/2 today" for BUILD, "Avoided ✓" or "Slipped" for BREAK, "Pending" if neither logged)
  - Current streak with flame icon
  - Tag chips with their assigned colors
  - Favorite star (toggle)
  - Quick-check button (right-aligned, large square — tap to log today's check inline)
  - Progress bar for multi-target BUILD habits
- **Favorites float to the top.** Drag-reorder works within each group.
- Card order persists in the `AppSettings` row.

### 2. Habit detail

- Top bar: back arrow, prev/next arrows, overflow menu (edit/archive/delete).
- Type badge + period + target line (e.g. "+ BUILD · Daily · 1×").
- Large habit name.
- Description.
- Tag chips.
- **Streak cards:** Current (with motivational subtitle) and Best (with "All-time" subtitle), side-by-side.
- **Yearly contribution chart** (see below).
- **Habit loop block:** Cue / Craving / Response / Reward, each as a row with a colored letter avatar (CU/CR/RE/RW) and the field text. Hide rows where the field is empty.
- **Reflection feed** for this habit, with inline input to add new entries.
- Arrow buttons (not swipes) to navigate prev/next.

### 3. Add/edit habit modal

- Slides up as a sheet on mobile.
- Fields:
  - Name (required)
  - Type segmented control: "+ Build" / "− Break"
  - Description (optional)
  - Schedule builder: period segmented (Day/Week/Month), target stepper (− N× +), optional locked weekdays — locked-weekday and floating-count are mutually exclusive UI states.
  - Tags input with autosuggest + inline create (color picker showing the 12 palette colors).
  - Habit loop (collapsible optional section): Cue / Craving / Response / Reward.
- Save / Cancel header.

### 4. Analytics

- Persistent filter bar at top: time range segmented (7d / 30d / 90d / Year), with current range label. Default: last 30 days. Filter state stored in `AppSettings.analyticsFilters` so it persists across devices.
- Charts (each in its own card):
  - **Completion rate over time** (line / area chart, with "Avg this period · X%" subtitle)
  - **Build vs Break** — daily pass rate by habit type, two side-by-side stat cards with tiny progress bars
  - **By tag** — completion rate, top 6 tags as horizontal bars in their tag color
  - **Day-of-week heatmap** — when am I strongest
  - **Strongest / weakest** habit ranking — bad habits weighted **3x** in any aggregate effort score
- **Aggregate yearly contribution chart** (all habits combined).
- **Global reflections feed** at the bottom — filterable by tag, by habit type, by archived inclusion, with a keyword search box.

### 5. Settings

- **GENERAL:**
  - Week starts on (Sun/Mon segmented)
  - Timezone display (default `America/Los_Angeles`, DST-aware) — display only for now, single-user
- **TAGS:**
  - List of all tags with their color dot, name, usage count, and edit pencil
  - "+ New" button
  - Tap pencil → inline edit name + color picker + delete
- **ARCHIVED HABITS:** list with unarchive action

## GitHub-style chart

- One cell per day, organized like the GitHub contribution graph.
- **BUILD habits:** color intensity = % of day's target met. 0% = empty, 100% = full color, **>100% = brighter/extra-saturated with `count/target` overlay** (e.g. `10/8`). Default base color: `var(--good)`.
- **BREAK habits:** binary — `var(--good)` (logged GOOD/avoided) / `var(--bad)` (logged BAD/slipped). Unlogged days stay neutral (because unlogged = assumed clean for BREAK).
- Per-habit on detail page; aggregate version on analytics page.

## Bottom navigation

Three tabs, fixed: **Today / Analytics / Settings**. Active tab in `var(--accent)`.

## Behavior rules / edge cases

- All times stored in UTC; displayed in `America/Los_Angeles`, DST handled automatically.
- Day boundary: 00:00 PT.
- Week boundary: Monday 00:00 PT.
- Month boundary: 1st of month 00:00 PT.
- Schedule edits apply forward only; historical scoring is preserved.
- Hard delete cascades all checks + reflections. Archive preserves everything.
- Customization (card order, favorites, analytics filters, pinned graphs in v2) stored in DB as a single `AppSettings` row — persists across devices.

## Theme

- Dark mode only.
- Surfaces: warm dark grey ladder (`bg #161617` → `card #1F1F21` → `card-2 #26262A` → `input #2A2A2D` → `raised #323236`). Hairlines at 6% / 10% white.
- Accent: soft cerulean `oklch(0.72 0.13 235)`.
- Semantic: good `oklch(0.72 0.13 155)` / bad `oklch(0.68 0.16 25)`.
- 12 tag palette: unified `oklch(0.72 0.10 H)` with hues from 90° to 350° excluding 30–80° (no orange).
- Type: Geist + Geist Mono.
- Radii: 8 / 12 / 16 / 22.
- Generous spacing, soft rounded corners, touch targets sized for thumbs.

## Out of scope (deferred — see `ROADMAP.md`)

- Notifications / reminders
- PWA / offline support
- Data export (JSON, CSV)
- Multi-user / authentication
- Bad-habit slip-target decay/offboarding curves
- Habit templates / sharing presets
