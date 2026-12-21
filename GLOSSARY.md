# Genshin Story Site

A static, filterable story and quest order guide for Genshin Impact covering Version 1.0 through Version 6.7 / Luna VIII (end of Nod-Krai).

## Language

**Era**:
A major version cycle (`1.x` through `6.x`) grouping multiple Updates and usually one or two main Regions.
_Avoid_: Season, Phase, Arc (when referring to version numbers)

**Update**:
A single game patch version (`1.0` through `6.7 / Luna VIII`) that serves as the primary grouping unit on the timeline.
_Avoid_: Release, Drop, Milestone

**Story Entry**:
One playable quest or story event placed in the timeline order with its Update, Region, Quest Type, Availability, Importance, and notes.
_Avoid_: Item, Row, Record, Node

**Quest Type**:
One of the five v1 content categories: `archon`, `story`, `hangout`, `world`, or `event`.
_Avoid_: Category, Kind, Bucket

**Availability**:
Whether a Story Entry can still be played in-game (`permanent`, `limited-event`, `time-gated`, `integrated-in-aq`, `missable`).
_Avoid_: Status, State (reserved for user completion progress)

**Importance**:
A story-relevance rating derived from the spreadsheet's color legend (`core`, `very-important`, `important`, `medium`, `low`, `filler`), paired with its provenance (`spreadsheet` or `inferred`).
_Avoid_: Priority, Rank, Weight

**Conflict Report**:
The [source notes](docs/source-conflicts.md) record disagreements between the spreadsheet and the Google Site and explain how the guide handles inferred Nod-Krai Importance ratings.
_Avoid_: Diff dump, Error log

**Progress State**:
A user's local completion tracking map (`entryId -> boolean`) persisted in browser `localStorage` and transferable via JSON import/export.
_Avoid_: Save file, Account data
