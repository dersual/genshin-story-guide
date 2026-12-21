# Static site architecture and dual-source data pipeline

Status: accepted

We build the site with Vite, React, TypeScript, and Tailwind CSS compiled to a static bundle (`dist/`), with no backend server or database. User progress persists in browser `localStorage` with JSON import/export for cross-device transfer.

The raw workbook stays outside Git because embedded images account for most of its 405.8 MB. The site bundles JSON derived from the workbook (1.x–5.x, including color-coded Importance) and the Google Site (through 6.7 / Luna VIII). One-off extraction helpers stay outside the repository. The build validates the committed JSON before Vite bundles it.

The [source notes](../source-conflicts.md) record editorial decisions. The [contributor guide](../../CONTRIBUTING.md) describes how to update the bundled data.
