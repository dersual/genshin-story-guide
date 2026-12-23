import type { TimelineIndex, StoryEntry } from "../types/story";

import { assertTimeline } from "./validateData";

/**
 * Build the site's headings and Story Entries from the nested timeline.
 * The order of Eras, Updates, and quests in the file determines play order.
 * Assign quest numbers here so they stay the same when players filter the list.
 *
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
