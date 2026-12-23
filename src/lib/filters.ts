import type {
  Availability,
  EraHeading,
  Importance,
  TimelineIndex,
  QuestType,
  Region,
  StoryEntry,
  UpdateHeading,
} from "../types/story";

export type ProgressFilter = "all" | "remaining" | "completed";

export interface FilterState {
  eras: string[];
  updates: string[];
  regions: Region[];
  types: QuestType[];
  availabilities: Availability[];
  importances: Importance[];
  progress: ProgressFilter;
  search: string;
}

export const EMPTY_FILTERS: FilterState = {
  eras: [],
  updates: [],
  regions: [],
  types: [],
  availabilities: [],
  importances: [],
  progress: "all",
  search: "",
};

export interface UpdateGroup {
  update: UpdateHeading;
  entries: StoryEntry[];
}

export interface EraGroup {
  era: EraHeading;
  updates: UpdateGroup[];
  totalCount: number;
}

export function hasActiveFilters(filters: FilterState): boolean {
  return (
    filters.eras.length > 0 ||
    filters.updates.length > 0 ||
    filters.regions.length > 0 ||
    filters.types.length > 0 ||
    filters.availabilities.length > 0 ||
    filters.importances.length > 0 ||
    filters.progress !== "all" ||
    filters.search.trim().length > 0
  );
}

/**
 * Keep the Update filter consistent when the selected Eras change.
 *
 * @param current - The filters before the change.
 * @param nextEras - The Era IDs to select. An empty list clears the Era filter.
 * @param timelineIndex - The list of Updates and their Eras.
 * @returns The next filters. If Eras are selected, Updates outside them are removed.
 */
export function selectEras(
  current: FilterState,
  nextEras: string[],
  timelineIndex: TimelineIndex,
): FilterState {
  if (nextEras.length === 0) {
    return { ...current, eras: [] };
  }
  const eraSet = new Set(nextEras);
  const validUpdates = new Set(
    timelineIndex.updates.filter((u) => eraSet.has(u.era)).map((u) => u.id),
  );
  return {
    ...current,
    eras: nextEras,
    updates: current.updates.filter((u) => validUpdates.has(u)),
  };
}

/**
 * If the Era filter is already active, include the Era of each selected Update.
 * This keeps a selected Update from being excluded by the Era filter.
 *
 * @param current - The filters before the change.
 * @param nextUpdates - The Update IDs to select. An empty list clears the Update filter.
 * @param timelineIndex - The list of Updates and their Eras.
 * @returns The next filters. An empty Era selection stays empty.
 */
export function selectUpdates(
  current: FilterState,
  nextUpdates: string[],
  timelineIndex: TimelineIndex,
): FilterState {
  if (nextUpdates.length === 0 || current.eras.length === 0) {
    return { ...current, updates: nextUpdates };
  }
  const eraByUpdate = new Map(timelineIndex.updates.map((u) => [u.id, u.era]));
  const neededEras = new Set(current.eras);
  for (const updId of nextUpdates) {
    const era = eraByUpdate.get(updId);
    if (era) neededEras.add(era);
  }
  return {
    ...current,
    eras: timelineIndex.eras.filter((e) => neededEras.has(e.id)).map((e) => e.id),
    updates: nextUpdates,
  };
}

/**
 * Match any selected value within one filter and require a match across all active filters.
 * Search matches text anywhere in the searchable fields and ignores case.
 *
 * @param entries - The Story Entries in play order.
 * @param filters - The selected values, search text, and progress view.
 * @param completedIds - The quest IDs used by the Remaining and Completed filters.
 * @returns Matching Story Entries in their original order.
 */
export function filterEntries(
  entries: readonly StoryEntry[],
  filters: FilterState,
  completedIds: ReadonlySet<string>,
): StoryEntry[] {
  const eraSet = filters.eras.length > 0 ? new Set(filters.eras) : null;
  const updateSet = filters.updates.length > 0 ? new Set(filters.updates) : null;
  const regionSet = filters.regions.length > 0 ? new Set(filters.regions) : null;
  const typeSet = filters.types.length > 0 ? new Set(filters.types) : null;
  const availSet = filters.availabilities.length > 0 ? new Set(filters.availabilities) : null;
  const impSet = filters.importances.length > 0 ? new Set(filters.importances) : null;
  const query = filters.search.trim().toLowerCase();

  return entries.filter((entry) => {
    if (eraSet && !eraSet.has(entry.era)) return false;
    if (updateSet && !updateSet.has(entry.update)) return false;
    if (regionSet && !regionSet.has(entry.region)) return false;
    if (typeSet && !typeSet.has(entry.type)) return false;
    if (availSet && !availSet.has(entry.availability)) return false;
    if (impSet && !impSet.has(entry.importance)) return false;

    if (filters.progress === "completed" && !completedIds.has(entry.id)) return false;
    if (filters.progress === "remaining" && completedIds.has(entry.id)) return false;

    if (query.length > 0) {
      const haystack = [
        entry.title,
        entry.character ?? "",
        entry.notes ?? "",
        entry.placementNote ?? "",
        entry.subtype ?? "",
        entry.updateLabel,
      ]
        .join("\n")
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

/**
 * Group Story Entries for display while preserving quest order within each Update.
 *
 * @param entries - The Story Entries to show, in play order.
 * @param timelineIndex - The headings in timeline order.
 * @param hideEmptyUpdates - Omit Updates with no matches and Eras with no remaining Updates.
 * @returns The Era and Update groups, with entry totals for each Era.
 */
export function groupEntriesByEraAndUpdate(
  entries: readonly StoryEntry[],
  timelineIndex: TimelineIndex,
  hideEmptyUpdates: boolean,
): EraGroup[] {
  const byUpdate = new Map<string, StoryEntry[]>();
  for (const entry of entries) {
    const bucket = byUpdate.get(entry.update);
    if (bucket) {
      bucket.push(entry);
    } else {
      byUpdate.set(entry.update, [entry]);
    }
  }

  const groups: EraGroup[] = [];
  for (const era of timelineIndex.eras) {
    const updateGroups: UpdateGroup[] = [];
    let totalCount = 0;
    for (const upd of timelineIndex.updates) {
      if (upd.era !== era.id) continue;
      const list = byUpdate.get(upd.id) ?? [];
      if (hideEmptyUpdates && list.length === 0) continue;
      updateGroups.push({ update: upd, entries: list });
      totalCount += list.length;
    }
    if (hideEmptyUpdates && totalCount === 0) continue;
    if (updateGroups.length > 0) {
      groups.push({ era, updates: updateGroups, totalCount });
    }
  }
  return groups;
}
