# Repository Guidelines

## Project Structure & Module Organization
Contribute inside `project/`. Client code lives in `project/src/` (Vite + React + TypeScript); organize features in subfolders and expose entry points through `App.tsx`. Tailwind and PostCSS config stay in `tailwind.config.js` and `postcss.config.js`. Data ingestion scripts live in `project/scripts/` (see `scraper.js`), and database schema changes go to `project/supabase/migrations/` as timestamped SQL. Build and lint tooling (`vite.config.ts`, `tsconfig*.json`, `eslint.config.js`) remain at the project root.

## Build, Test, and Development Commands
Run commands from `project/` after `npm install`:
- `npm run dev` — start the Vite dev server with hot reload.
- `npm run build` — create the production bundle in `dist/`.
- `npm run preview` — serve the built app locally.
- `npm run lint` — enforce the ESLint + TypeScript ruleset.
- `npm run scrape` — run the Puppeteer job that writes fresh stats to Supabase; ensure env vars exist.

## Coding Style & Naming Conventions
Use TypeScript and two-space indentation. Write React function components in PascalCase files (`PlayerTable.tsx`), camelCase hooks/utilities, and keep JSX lean—extract helpers rather than nesting deeply. Group Tailwind classes roughly as layout → spacing → typography to stay readable. Let the ESLint config guide you; fix hook warnings and avoid default exports that break fast refresh unless a file exposes a single component.

## Testing Guidelines
Automated tests are not in place yet. When adding coverage, prefer Vitest with React Testing Library, store specs in `project/src/__tests__/` or beside components as `*.test.tsx`, mock Supabase network calls, and assert user-visible outcomes (table rows, loading indicators). Until a test script lands, run `npm run lint` and document manual checks in PRs.

## Commit & Pull Request Guidelines
History is minimal, so follow Conventional Commits (`feat:`, `fix:`, `chore:`). Every PR should describe the change, call out schema or scraper impacts, list commands executed, and attach screenshots or GIFs for UI changes. Link tickets or Supabase migration IDs, confirm `.env` updates, and request review before running the scraper against production data.

## Supabase & Configuration
Populate `.env` inside `project/` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`; the scraper expects the same values via Node. When altering migrations, clone the timestamped naming pattern and explain breaking changes in the PR. Never commit secrets—document required keys in an `.env.example` file or the PR description instead.
