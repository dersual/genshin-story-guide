# Genshin Impact Story Guide

A static web guide for the *Genshin Impact* story order, from Version 1.0 to Version 6.7 / Luna VIII (end of Nod-Krai).

Live site: https://dersual.github.io/genshin-story-guide/

It lists 344 quests and events across 6 major version cycles (`1.x` to `6.x`, called eras in the app) and 51 updates (`1.0` to `6.7`). It covers Archon Quests, Story Quests, World Quests, Hangout Events, and limited events.

## Features

- Filter entries by major version cycle (`1.x` to `6.x`), update (`1.0` to `6.7`), quest type, region, availability, importance, progress, or search text.
- Switch between compact and detailed timeline rows. Open a quest title to read its notes, source conflicts, and video links.
- Expand or collapse each version cycle and update section.
- Check off completed quests. Progress saves in your browser's `localStorage` with no account or server.
- Export and import progress as JSON. Imports merge with your current list by default, and replacing your list asks for confirmation first.

## Local development

You need Node.js 22 or newer and npm.

```bash
npm install
npm run dev
```

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Vite dev server |
| `npm run validate:data` | Validate `src/data/*.json` and `data/overrides.json` |
| `npm test` | Run unit and dataset tests with Vitest |
| `npm run typecheck` | Run TypeScript checks (`tsc --noEmit`) |
| `npm run build` | Validate data and build the site into `dist/` |
| `npm run preview` | Serve the production build locally |

## Project structure

```text
.github/workflows/deploy.yml   GitHub Pages build and deploy workflow
data/overrides.json            Manual overrides and ID aliases kept across data updates
docs/
  source-conflicts.md          Source disagreements and proposed 6.x importance ratings
  adr/                         Architecture decision records
scripts/validate-data.ts       Pre-build dataset schema validator
src/
  data/                        Bundled metadata.json and story-entries.json
  types/story.ts               Shared TypeScript types
  lib/                         Validator, filters, progress storage, URL guard, labels
  components/                  FilterBar, StoryEntryRow, ProgressModal
  App.tsx                      App state and collapsible timeline
```

## Updating data

1. Edit [overrides.json](data/overrides.json) to change importance ratings, conflict choices, or ID aliases.
2. Check [source-conflicts.md](docs/source-conflicts.md) for source disagreements and proposed Nod-Krai (`6.x`) ratings.
3. Run `npm run validate:data` and `npm test` to verify your changes.

## Deployment

Every push to `main` runs [.github/workflows/deploy.yml](.github/workflows/deploy.yml). It runs `npm test`, `npm run typecheck`, and `npm run build`, then deploys `dist/` to GitHub Pages.

In GitHub, open **Settings > Pages > Build and deployment > Source** and select **GitHub Actions**.

## Data sources

The field guide header shows Mondstadt in *Genshin Impact*. [Image source, Windows Central](https://www.windowscentral.com/gaming/genshin-impact-is-now-on-xbox-with-xbox-player-bonus-items).

This guide combines and reorganizes data from two sources:

- The [Genshin Impact Story Guide](https://sites.google.com/view/genshin-impact-story-guide/home) Google Site
- The [Genshin Story & Quest Order Guide](https://docs.google.com/spreadsheets/d/19KYfTSNpTNXCvwbcPeN3T9Cylc0AaOIqwNysmFqOmWY/edit?gid=0#gid=0) Google Sheet (the local `.xlsx` export is kept out of this repo because of its 405 MB file size)
