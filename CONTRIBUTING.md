# Contributing

For a quest correction, edit [story-entries.json](src/data/story-entries.json). The app bundles this JSON array directly. Most edits only need this file. For local setup, see the [README](README.md#run-locally).

## Add a Story Entry

1. Search the array by title and character to check whether the quest already exists.
2. Find the target Update in [metadata.json](src/data/metadata.json). Copy its `id` into `update`, its `label` into `updateLabel`, and its `era` into `era`. For example, Update `6.0` uses the label `6.0 / Luna I` and Era `6.x`.
3. Insert one object at the intended timeline position. Give it a unique, stable `id` using lowercase ASCII letters, digits, and hyphens. Existing IDs commonly start with the region and quest type. Avoid the duplicated segment `-event-event-`.
4. Set `order` to the entry’s position in the **whole timeline**. If you insert at position 3, the previous entry 3 becomes 4 and each later entry moves up one number. Keep the JSON array in that same order. The UI groups by Era and Update and preserves array order within each Update.

This existing Kaeya entry shows the format. Use it as a reference when writing a new object.

```json
{
  "order": 2,
  "era": "1.x",
  "update": "1.0",
  "updateLabel": "1.0",
  "region": "mondstadt",
  "type": "story",
  "title": "Kaeya • Secret Pirate Treasure",
  "availability": "permanent",
  "importance": "medium",
  "importanceSource": "spreadsheet",
  "sources": ["xlsx"],
  "character": "Kaeya",
  "notes": "Kaeya's Story Quest is available at AR5. If you like Kaeya, let him help you with the riddles.",
  "id": "mondstadt-story-kaeya-secret-pirate-treasure"
}
```

### Required fields

| Field | Format or accepted values |
| --- | --- |
| `id` | Unique slug. Saved checkmarks and JSON backups refer to this exact string. |
| `order` | Positive integer. Across all entries, every number from 1 through the entry count appears once. |
| `era`, `update`, `updateLabel` | Strings matching the same Update in metadata. Keep version numbers quoted. |
| `title` | Nonempty display title with no leading or trailing whitespace. |
| `region` | `mondstadt`, `liyue`, `inazuma`, `sumeru`, `fontaine`, `natlan`, `nod-krai`, `cross-region` |
| `type` | `archon`, `story`, `hangout`, `world`, `event` |
| `availability` | `permanent`, `limited-event`, `time-gated`, `integrated-in-aq`, `missable` |
| `importance` | `core`, `very-important`, `important`, `medium`, `low`, `filler` |
| `importanceSource` | `spreadsheet` for a rating taken from the spreadsheet legend. Use `inferred` for an estimate. |
| `sources` | Nonempty array containing `xlsx`, `google-site`, or both. Include each supporting source once. |

### Optional fields

Use `character` and `subtype` for character names and more specific quest classifications. Use `notes` for player guidance, `placementNote` for why an entry occurs here, and `conflictSummary` when the sources disagree. These five fields take strings.

Use `videoLinks` for recordings. Each object needs a trimmed, nonempty `label` and an absolute HTTP or HTTPS `url`. An optional `pov` identifies `aether`, `lumine`, or `neutral`. List each URL once per entry. Omit optional fields that do not apply. See the [Story Entry types](src/types/story.ts) and [data validator](src/lib/validateData.ts) for the exact contract.

## Edit an existing entry

- **Correct a title, note, or rating.** Find the object by `id` and change the relevant fields in place. Keep the same ID even if the title or region changes. The app matches saved progress and imported backups against current IDs.
- **Move a quest.** Move the object to its new position and renumber the affected range. For a move across Updates, also copy the destination’s `era`, `update`, and `updateLabel`.
- **Resolve a disagreement.** Explain the placement in `placementNote` or the source difference in `conflictSummary` if it helps players. Record a reusable editorial decision in the [source notes](docs/source-conflicts.md).
- **Work with overrides.** The validator checks references in [overrides.json](data/overrides.json). The app reads the bundled entries directly, and its progress loader does not apply ID aliases. An override alone cannot change a displayed entry or migrate a renamed ID.

### If the Update is missing

The current coverage ends at `6.7 / Luna VIII`. For an in-scope Update, add its `id`, `era`, `label`, and numeric `order` to `metadata.updates`. Include at least one Story Entry for it. `chapterRef` is optional. Update orders form their own sequence from 1 across all Eras. If coverage is being extended, also update `cutoffUpdate`, the displayed version range, and the documented cutoff. A new Era needs a unique `id`, a `label`, a `regionSummary`, and the next Era `order`.

## Verify and submit

```sh
npm run validate:data
npm test
npm run dev
```

In the local guide, find the entry under its Update. Check its neighbors, filters, expanded notes, and any recording links. For example, a `duplicate order value` means two entries share a position. An `updateLabel: expected` error gives the exact label to copy from metadata.

In the pull request, identify the affected entry and Update, link the source for the change, and list the checks you ran. For changes to the app, also run `npm run lint`, `npm run format:check`, `npm run typecheck`, and `npm run build`. See the [coding standards](CODING_STANDARDS.md).
