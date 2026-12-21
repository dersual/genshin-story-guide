# Source Conflicts & Review Report

Generated from reconciling `Genshin Story & Quest Order Guide.xlsx` (`1.x`–`5.x`) with the Google Site (`1.x`–`6.7 / Luna VIII`).
Edit `data/overrides.json` to override any Importance rating, note, or title without losing changes on re-extraction.

## 1. Locked Policy Decisions

- **Interlude Archon Quests (`FF1155CC`)**: mapped to `very-important` (one step below main-story `core`).
- **Cutoff**: stops strictly before **`Snezhnaya Teasers`** in Chapter 40 (end of `6.7 / Luna VIII`).
- **Excluded post-6.7 event**: *Silverwing in Pursuit of the Moon* (Version `7.1` Flagship Event). The Google Site places it above `6.7` because it has no Snezhnaya spoilers; excluded per the end-of-Nod-Krai cutoff.

## 2. Notable Placement / Source Differences

| Update | Entry | Note |
| :--- | :--- | :--- |
| `6.1 / Luna II` | *Event: Ruins Exploration* | Set in Sumeru, placed inside the Nod-Krai arc between Act IV and Act V. |
| `6.6 / Luna VII` | *Event: Phantasmal Pals* | Listed in Chapter 37 right after `6.3` Lantern Rite on the Google Site; grouped under `6.6` with `placementNote`. |
| `1.x`–`5.x` | Patch numbers (`update`) | The `.xlsx` organizes by Era (`1.x`–`5.x`) rather than tagging every side quest with an exact patch number; non-anchor quests inherit the preceding release anchor in sheet order. |
| `1.x`–`5.x` | Excluded non-quest rows | Rows like `Genshin Impact Manga`, `Web Event:*`, `Hidden Objective:*`, `New Area:*`, and `About Events:` were skipped per v1 scope. |

## 3. Inferred Nod-Krai (`6.x`) Importance Ratings for Review

The Google Site has no spreadsheet fill-color legend for `6.x`, so every Nod-Krai entry below carries `importanceSource: "inferred"`.
Review and change any rating by adding its `id` under `entries` in `data/overrides.json`.

| Update | Title | Proposed Importance | ID |
| :--- | :--- | :--- | :--- |
| `6.0 / Luna I` | Song of the Welkin Moon: Act I — A Dance of Snowy Tides and Hoarfrost Groves | `core` | `nod-krai-archon-song-of-the-welkin-moon-act-i-a-dance-of-snowy-tides-and-hoarfro` |
| `6.0 / Luna I` | Song of the Welkin Moon: Act II — Elegy of Dust and Lamplight | `core` | `nod-krai-archon-song-of-the-welkin-moon-act-ii-elegy-of-dust-and-lamplight` |
| `6.0 / Luna I` | Event: Clink Clank Clash | `important` | `nod-krai-event-event-clink-clank-clash` |
| `6.0 / Luna I` | Silvermoon Hall: Selenic Chronicles (Part 1) | `important` | `nod-krai-hangout-silvermoon-hall-selenic-chronicles-part-1` |
| `6.0 / Luna I` | East of the Moon, West of the Sun | `important` | `nod-krai-world-east-of-the-moon-west-of-the-sun` |
| `6.0 / Luna I` | Colors of Emptiness | `medium` | `nod-krai-world-colors-of-emptiness` |
| `6.0 / Luna I` | Polkka Beneath the Moon's Oracle | `important` | `nod-krai-world-polkka-beneath-the-moon-s-oracle` |
| `6.0 / Luna I` | Problem-Sorting Robot | `low` | `nod-krai-world-problem-sorting-robot` |
| `6.0 / Luna I` | Blessings of the Frost Moon | `low` | `nod-krai-world-blessings-of-the-frost-moon` |
| `6.0 / Luna I` | To the Lighthouse | `low` | `nod-krai-world-to-the-lighthouse` |
| `6.0 / Luna I` | Team Rigor, or Team Intuition? | `filler` | `nod-krai-world-team-rigor-or-team-intuition` |
| `6.0 / Luna I` | Priorities First | `filler` | `nod-krai-world-priorities-first` |
| `6.0 / Luna I` | Drifting Toward a Promised Sky | `filler` | `nod-krai-world-drifting-toward-a-promised-sky` |
| `6.1 / Luna II` | Song of the Welkin Moon: Act III — A Nation That Doesn't Exist | `core` | `nod-krai-archon-song-of-the-welkin-moon-act-iii-a-nation-that-doesn-t-exist` |
| `6.1 / Luna II` | Song of the Welkin Moon: Act IV — An Elegy For Faded Moonlight | `core` | `nod-krai-archon-song-of-the-welkin-moon-act-iv-an-elegy-for-faded-moonlight` |
| `6.1 / Luna II` | Silvermoon Hall: Selenic Chronicles (Part 2) | `important` | `nod-krai-hangout-silvermoon-hall-selenic-chronicles-part-2` |
| `6.1 / Luna II` | Event: Ruins Exploration | `medium` | `sumeru-event-event-ruins-exploration` |
| `6.2 / Luna III` | Song of the Welkin Moon: Act V — A Nocturne of the Far North | `core` | `nod-krai-archon-song-of-the-welkin-moon-act-v-a-nocturne-of-the-far-north` |
| `6.2 / Luna III` | Song of the Welkin Moon: Act VI — Melting Moonlight in the Morning Mist | `core` | `nod-krai-archon-song-of-the-welkin-moon-act-vi-melting-moonlight-in-the-morning` |
| `6.2 / Luna III` | The Empty Courtyard | `important` | `nod-krai-world-the-empty-courtyard` |
| `6.2 / Luna III` | Draco Rubedo Chapter: Act I — The Magic Known as Storytelling | `important` | `mondstadt-story-draco-rubedo-chapter-act-i-the-magic-known-as-storytelling` |
| `6.2 / Luna III` | Witch's Homework (Hexerei Tasks — Batch 1) | `medium` | `mondstadt-story-witch-s-homework-hexerei-tasks-batch-1` |
| `6.2 / Luna III` | Event: Soulblazers' Snowbound Journey | `medium` | `mondstadt-event-event-soulblazers-snowbound-journey` |
| `6.3 / Luna IV` | Song of the Welkin Moon: Act VII — A Traveler on a Winter's Night | `core` | `nod-krai-archon-song-of-the-welkin-moon-act-vii-a-traveler-on-a-winter-s-night` |
| `6.3 / Luna IV` | Song of the Welkin Moon: Act VIII — True Moon | `core` | `nod-krai-archon-song-of-the-welkin-moon-act-viii-true-moon` |
| `6.3 / Luna IV` | Silvermoon Hall: Selenic Chronicles (Part 3) | `medium` | `nod-krai-hangout-silvermoon-hall-selenic-chronicles-part-3` |
| `6.3 / Luna IV` | To Turn Each Sin Against the Sinner | `medium` | `nod-krai-world-to-turn-each-sin-against-the-sinner` |
| `6.3 / Luna IV` | Nightingale's Song | `important` | `nod-krai-world-nightingale-s-song` |
| `6.3 / Luna IV` | Echoes of a Forsaken Song | `medium` | `nod-krai-world-echoes-of-a-forsaken-song` |
| `6.3 / Luna IV` | Reverberation of Heroic Spirits | `medium` | `nod-krai-world-reverberation-of-heroic-spirits` |
| `6.3 / Luna IV` | Witch's Lodge | `low` | `nod-krai-world-witch-s-lodge` |
| `6.3 / Luna IV` | On This Intoxicating Night | `low` | `nod-krai-world-on-this-intoxicating-night` |
| `6.3 / Luna IV` | The Moonlit Watcher | `low` | `nod-krai-world-the-moonlit-watcher` |
| `6.3 / Luna IV` | A Lanternlit Ode to the Silver Moon | `very-important` | `liyue-event-a-lanternlit-ode-to-the-silver-moon` |
| `6.4 / Luna V` | Lupus Majoris Chapter: Act I — To Those Who Embark on the Expedition | `very-important` | `mondstadt-story-lupus-majoris-chapter-act-i-to-those-who-embark-on-the-expeditio` |
| `6.4 / Luna V` | Event: Homeward, He Who Caught the Wind | `important` | `mondstadt-event-event-homeward-he-who-caught-the-wind` |
| `6.4 / Luna V` | Witch's Homework: The Untitled Question | `low` | `mondstadt-story-witch-s-homework-the-untitled-question` |
| `6.4 / Luna V` | A Long Day in the Mountains | `important` | `mondstadt-world-a-long-day-in-the-mountains` |
| `6.5 / Luna VI` | Beyond Silver and Fine Gold | `medium` | `nod-krai-world-beyond-silver-and-fine-gold` |
| `6.5 / Luna VI` | Alcyon Chapter: Act I — Up! Towards Homecoming Wings | `important` | `nod-krai-story-alcyon-chapter-act-i-up-towards-homecoming-wings` |
| `6.5 / Luna VI` | Event: Where Waves Meet the Reef | `medium` | `nod-krai-event-event-where-waves-meet-the-reef` |
| `6.6 / Luna VII` | Event: Phantasmal Pals | `low` | `nod-krai-event-event-phantasmal-pals` |
| `6.6 / Luna VII` | Song of the Welkin Moon: Act IX — As All Falls to Emptiness | `core` | `nod-krai-archon-song-of-the-welkin-moon-act-ix-as-all-falls-to-emptiness` |
| `6.6 / Luna VII` | Song of the Welkin Moon: Act X — Of Myriad Paths, Flux, and Dissolution | `core` | `nod-krai-archon-song-of-the-welkin-moon-act-x-of-myriad-paths-flux-and-dissoluti` |
| `6.7 / Luna VIII` | Lepus Miles Chapter: Act I — A Knight's Legacy | `medium` | `mondstadt-story-lepus-miles-chapter-act-i-a-knight-s-legacy` |
| `6.7 / Luna VIII` | Witch's Homework (Prune, Nicole, Lohen) | `low` | `mondstadt-story-witch-s-homework-prune-nicole-lohen` |
| `6.7 / Luna VIII` | Moon Gazing | `very-important` | `nod-krai-world-moon-gazing` |
| `6.7 / Luna VIII` | Sunny Summer Fontinalia | `important` | `nod-krai-event-sunny-summer-fontinalia` |
| `6.7 / Luna VIII` | Sandrone's Tea Parties | `medium` | `nod-krai-hangout-sandrone-s-tea-parties` |
