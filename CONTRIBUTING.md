# Contributing

For a quest correction, edit [story-entries.json](src/data/story-entries.json). The app bundles this JSON array directly. Most edits only need this file. For local setup, see the [README](README.md#run-locally).

## Suggest a quest or question its order

Open a GitHub issue with the quest title and Update. For a placement question, name the quests immediately before and after it. If you have a suggested order, explain why it fits and link a source if available. A question alone is welcome. You can leave the JSON edit to a maintainer.

For example, “Should I play *Ruins Exploration* between Acts IV and V in Update 6.1? It takes place in Sumeru, so I'm unsure where it fits.” Check the [placement decisions](docs/source-conflicts.md) for previously discussed entries.

## Timeline file structure

The file is an array of Eras. Each Era contains its Updates, and each Update contains its quests. The positions in these three arrays set the play order. This shortened example shows Kaeya inside Update 1.0 with the five required quest fields.

```json
[
  {
    "era": "1.x",
    "label": "Mondstadt & Liyue",
    "updates": [
      {
        "update": "1.0",
        "chapterRef": "Ch 1–2",
        "quests": [
          {
            "title": "Kaeya • Secret Pirate Treasure",
            "id": "mondstadt-story-kaeya-secret-pirate-treasure",
            "type": "story",
            "region": "mondstadt",
            "importance": "medium"
          }
        ]
      }
    ]
  }
]
```

The app reads the Era and Update headings from this file to build its navigation and filter options. Edit the timeline here once.

## Add a Story Entry

Open [story-entries.json](src/data/story-entries.json). Each Era contains Updates. Each Update contains a `quests` list in recommended play order. Search for the title first to avoid a duplicate.

Find the Update and insert the quest between the two quests players should play before and after it. Check the [guide sources](README.md#sources-and-credits) or the [placement decisions](docs/source-conflicts.md) if the position is unclear. For example, *Ruins Exploration* takes place in Sumeru but belongs in Update 6.1 after *Silvermoon Hall: Selenic Chronicles (Part 2)*.

- `title` is the displayed quest name. Use a single, stable ID in the format `region-type-title` for each new quest. Use lowercase ASCII letters, digits, and hyphens. Existing IDs are save keys. Keep them when correcting a title, type, or region.
- `type` accepts `archon`, `story`, `hangout`, `world`, or `event`.
- `region` accepts `mondstadt`, `liyue`, `inazuma`, `sumeru`, `fontaine`, `natlan`, `nod-krai`, or `cross-region`.
- `importance` accepts `core`, `very-important`, `important`, `medium`, `low`, or `filler`.

### Optional fields

Permanent availability is the default. For a limited event, add `"availability": "limited-event"`. Other exceptions are `time-gated`, `integrated-in-aq`, and `missable`.

Add `character` when a name helps players search. Add `notes` for player guidance, such as an unlock requirement. Use `subtype` for a more specific classification, `placementNote` to explain an unusual position, or `conflictSummary` to explain a source disagreement. For recordings, supply `videoLinks` with a label and an HTTP or HTTPS URL for each link. An optional `pov` accepts `aether`, `lumine`, or `neutral`.

## Edit an existing entry

Edit the quest in place. To change play order, move the quest to the intended position. To move it to a different Update, move it into that Update's list. The guide calculates the displayed numbers from the complete timeline.

## Add an Update or Era

Insert an Update in its Era's `updates` list. Give it an `update` version string and a nonempty `quests` list. Use `label` when the displayed version includes a name such as `6.0 / Luna I`. Use `chapterRef` for a guide chapter reference. For a new Era, add an object with `era` (such as `6.x`), `label` (the Era name), and `updates`. Update the documented coverage when extending the timeline.

## Verify and submit

Run `npm run validate:data` and `npm test`. Open the guide with `npm run dev` and check the quest's neighbors, filters, and details. In the pull request, identify the quest and Update, link the source for the change, and list your checks. For code changes, see the [coding standards](CODING_STANDARDS.md).

## Commit titles

Use `type: short description`. Start the description with a verb and say what changed. Add a scope when it helps, as in `fix(timeline): keep quest order`.

| Prefix | Use it for | Example |
| --- | --- | --- |
| `feat` | New behavior | `feat: filter quests by completion` |
| `fix` | Corrections to code or quest data | `fix: move Ruins Exploration to Update 6.1` |
| `docs` | Documentation | `docs: explain how to add a quest` |
| `chore` | Maintenance and tooling | `chore: update development dependencies` |
| `refactor` | Code changes that preserve behavior | `refactor: simplify quest grouping` |
| `style` | Code formatting | `style: format timeline helpers` |

Run `npm ci` to install the local commit title hook. Commitlint checks the title when you commit and uses its usual exceptions for titles such as merges and fixups. If it reports an error, correct the title and try again.
