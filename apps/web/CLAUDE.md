# Web app conventions

- Vite + React 18 + TypeScript + React Router v6.
- Plain CSS using design tokens from `src/styles/tokens.css`. No Tailwind.
- Design tokens are the source of truth for colors, surfaces, and typography. See `_design/design.css` (the original) and `_design/*.jsx` for reference component patterns when building UI.
- Pages live in `src/pages/`. Reusable UI primitives go in `src/components/`. Hooks in `src/hooks/`. API client in `src/lib/api.ts`.
- Build/Break terminology: a "Build habit" is one to do; a "Break habit" is one to avoid. The DB enum is BUILD/BREAK.
- All times displayed in `America/Los_Angeles` regardless of viewer's locale.
