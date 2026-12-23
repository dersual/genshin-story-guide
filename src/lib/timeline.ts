import type { TimelineIndex, StoryEntry } from "../types/story";

import { assertTimeline } from "./validateData";

/**
 * Build the guide's timeline in file order. Assign quest numbers before
 * filtering so each quest keeps the same number in every view.
 *
 * @param timeline - The nested Era, Update, and quest data read from JSON.
 * @returns The Era and Update headings and a flat list of numbered Story Entries.
 * @throws If the timeline fails validation.
 */
export function readTimeline(timeline: unknown) {
  assertTimeline(timeline);
  const timelineIndex: TimelineIndex = { eras: [], updates: [] };
  const entries: StoryEntry[] = [];
  for (const era of timeline) {
    timelineIndex.eras.push({
      id: era.era,
      label: era.label,
      order: timelineIndex.eras.length + 1,
    });
    for (const section of era.updates) {
      const label = section.label ?? section.update;
      timelineIndex.updates.push({
        id: section.update,
        era: era.era,
        label,
        chapterRef: section.chapterRef,
      });
      for (const quest of section.quests) {
        entries.push({
          ...quest,
          availability: quest.availability ?? "permanent",
          order: entries.length + 1,
          era: era.era,
          update: section.update,
          updateLabel: label,
        });
      }
    }
  }
  return { timelineIndex, entries };
}
