import type { TimelineIndex, StoryEntry, TimelineEra } from "../types/story";

export function readTimeline(timeline: TimelineEra[]) {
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
