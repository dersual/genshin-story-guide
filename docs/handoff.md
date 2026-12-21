# Handoff: genshin-story-guide

## Current state

- **Repository:** `https://github.com/dersual/genshin-story-guide.git` (`main` tracking `origin/main`)
- **Latest commit:** `9eb2cc8` (`chore: add ESLint and Prettier config, format code, and check in CI`)
- **Live URL:** `https://dersual.github.io/genshin-story-guide/`
- **Working tree:** clean at handoff time
- **Dataset:** `344` Story Entries across `6` eras (`1.x`–`6.x`) and `51` updates (`1.0`–`6.7 / Luna VIII`, end of Nod-Krai)

## What is already built and verified

All CI checks pass locally (`npm run lint`, `npm run format:check`, `npm test` 9/9, `npm run typecheck`, `npm run build` with `prebuild` -> `npm run validate:data`):

- `2a63e5d` — Repo harness (`AGENTS.md`, `CODING_STANDARDS.md`, `GLOSSARY.md`, `docs/adr/0001-static-site-and-data-sources.md`, `docs/agents/`).
- `f4eb8cb` + `97da8b4` — Dataset (`src/data/metadata.json`, `src/data/story-entries.json`), `data/overrides.json`, `scripts/validate-data.ts`, and `docs/source-conflicts.md`.
- `567812e` + `e7fcd1f` — Static React + TypeScript + Tailwind v4 app (`src/App.tsx`, `src/components/`, `src/lib/`), single-line Compact vs. card Detailed toggle, collapsible Era/Update sections, `localStorage` progress, JSON export/import (`Merge` default, `Replace` confirm).
- `ef5740d` + `f758789` — Unit and dataset integrity tests (`src/lib/__tests__/lib.test.ts`).
- `61410b7` — GitHub Pages workflow (`.github/workflows/deploy.yml`).
- `2bd051d` + `f0548f5` — Plain-English `README.md` with Google Site + Google Sheet source links; `.scratch/` added to `.gitignore` and removed from `main` history (`filter-branch`, force-pushed). Local `.scratch/story-guide-site/spec.md` remains on disk and ignored.
- `9eb2cc8` — ESLint 9 flat config (`eslint.config.js`), Prettier (`.prettierrc`, `.prettierignore`), `lint` / `format` / `format:check` scripts in `package.json`, CI steps in `.github/workflows/deploy.yml`, and full codebase formatting.

## Key references (do not duplicate)

- Operating rules & standards: `AGENTS.md`, `CODING_STANDARDS.md`, `GLOSSARY.md`
- Architecture decision: `docs/adr/0001-static-site-and-data-sources.md`
- Source conflicts & 49 proposed Nod-Krai (`6.x`) Importance ratings: `docs/source-conflicts.md`
- Override layer & ID aliases: `data/overrides.json`
- User overview & scripts: `README.md`
- CI/CD: `.github/workflows/deploy.yml`
- Local-only spec (gitignored): `.scratch/story-guide-site/spec.md`

## Open items / next steps

1. **Confirm GitHub Pages deployment source:** Earlier, live Pages returned 404 because GitHub Pages was still set to **Deploy from a branch** instead of **GitHub Actions** (`Settings > Pages > Build and deployment > Source > GitHub Actions`). Re-run `Deploy to GitHub Pages` if it has not been re-run since switching.
2. **Review proposed Nod-Krai (`6.x`) ratings:** All 49 `6.x` Importance ratings in `docs/source-conflicts.md` are marked `Proposed`; adjust any via `data/overrides.json`.
3. **Browser / UI testing (optional):** Only build/typecheck/lint/unit tests were run so far. Add Playwright or React Testing Library coverage for interactive flows (filters, Compact/Detailed toggle, `ProgressModal` 1 MB cap and Replace confirmation) if needed.
4. **Inferred `1.x`–`5.x` patch placements:** Side quests from the spreadsheet inherit patch anchors; refine in `data/overrides.json` if any placement looks off.

## Constraints to remember

- Keep the repo TypeScript + React + Vite (no Python committed; one-off extraction scripts stay outside the repo).
- `Genshin Story & Quest Order Guide.xlsx` (405 MB) and `.scratch/` are gitignored; do not commit them.
- `vite build` outputs static assets to `dist/` with `base: "./"` for GitHub Pages subpaths.
- Never rewrite `main` history or commit/push without user approval.
- Note: local `.git` still has internal `refs/orca/checkpoints/*` refs from earlier tool runs; leave them untouched (not pushed to `origin`).

## Suggested skills

- `code-review` — if reviewing future UI/data changes against `CODING_STANDARDS.md` and `spec.md`.
- `tdd` — if adding React Testing Library or E2E tests for `ProgressModal` and filter interactions.
- `humanizer` / `orwell-writing` — if editing `README.md` or user-facing documentation.
- `diagnosing-bugs` — if GitHub Pages deployment or runtime UI behavior fails after enabling Actions source.
