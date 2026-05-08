# Habits Tracker

Personal habit tracker. Self-hosted, single-user, no auth, mobile-first, dark mode only.

See `SPEC.md` for the product spec and `ROADMAP.md` for the versioned task list.

## Quickstart (development)

Prereqs: Docker, VS Code with the Dev Containers extension, and (recommended) Remote-SSH if developing on a remote VM.

1. Open the project folder in VS Code.
2. Run "Dev Containers: Reopen in Container".
3. Wait for the workspace + db + api + web services to come up.
4. Inside the dev container terminal: `cd apps/api && npx prisma migrate dev`.
5. Web app at http://localhost:5173. API at http://localhost:3000/api/health.
6. First time using Claude Code in here: `claude login`.

## Layout

- `apps/web` — React + Vite + TypeScript frontend
- `apps/api` — Express + TypeScript + Prisma backend
- `_design` — Read-only design system reference (do not import from)
- `compose.yml` + `compose.dev.yml` — Docker stack
- `.devcontainer/` — Dev container that VS Code attaches to

## Terminology

- **Build habit** — a habit to develop (formerly "good")
- **Break habit** — a habit to break (formerly "bad")
