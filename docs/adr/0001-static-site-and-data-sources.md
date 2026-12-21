# Static site architecture and dual-source data pipeline

Status: accepted

We build the site with Vite, React, TypeScript, and Tailwind CSS compiled to a static bundle (`dist/`), with no backend server or database. User progress persists in browser `localStorage` with JSON import/export for cross-device transfer.

We `.gitignore` the 405.8 MB raw `.xlsx` workbook because 405.4 MB of it is embedded `xl/media` images; committed data consists solely of structured JSON extracted from the `.xlsx` (`1.x`–`5.x`, including color-coded Importance) and the Google Site (`1.x`–`6.7 / Luna VIII`, covering Nod-Krai), protected by `data/overrides.json`. One-off Python extraction helpers stay outside the committed repo so the project itself remains pure TypeScript + React + Vite with a shared TypeScript validator (`src/lib/validateData.ts`). Source disagreements, skipped post-6.7 entries, and inferred Nod-Krai Importance ratings are surfaced explicitly in `docs/source-conflicts.md`.
