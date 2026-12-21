import type {
  Availability,
  EraMeta,
  Importance,
  Metadata,
  QuestType,
  Region,
  StoryEntry,
  UpdateMeta,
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
  update: UpdateMeta;
  entries: StoryEntry[];
}

export interface EraGroup {
  era: EraMeta;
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

/** Reconcile Era selections by dropping any Updates outside the newly chosen Eras. */
export function selectEras(
  current: FilterState,
  nextEras: string[],
  metadata: Metadata,
): FilterState {
  if (nextEras.length === 0) {
    return { ...current, eras: [] };
  }
  const eraSet = new Set(nextEras);
  const validUpdates = new Set(
    metadata.updates.filter((u) => eraSet.has(u.era)).map((u) => u.id),
  );
  return {
    ...current,
    eras: nextEras,
    updates: current.updates.filter((u) => validUpdates.has(u)),
  };
}

/** Narrow active Era selection when choosing Updates so Era + Update filters never contradict. */
export function selectUpdates(
  current: FilterState,
  nextUpdates: string[],
  metadata: Metadata,
): FilterState {
  if (nextUpdates.length === 0 || current.eras.length === 0) {
    return { ...current, updates: nextUpdates };
  }
  const eraByUpdate = new Map(metadata.updates.map((u) => [u.id, u.era]));
  const neededEras = new Set(current.eras);
  for (const updId of nextUpdates) {
    const era = eraByUpdate.get(updId);
    if (era) neededEras.add(era);
  }
  return {
    ...current,
    eras: metadata.eras.filter((e) => neededEras.has(e.id)).map((e) => e.id),
    updates: nextUpdates,
  };
}

/** OR within a facet, AND across facets, case-insensitive substring search. */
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

export function groupEntriesByEraAndUpdate(
  entries: readonly StoryEntry[],
  metadata: Metadata,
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

  const orderedEras = [...metadata.eras].sort((a, b) => a.order - b.order);
  const orderedUpdates = [...metadata.updates].sort((a, b) => a.order - b.order);

  const groups: EraGroup[] = [];
  for (const era of orderedEras) {
    const updateGroups: UpdateGroup[] = [];
    let totalCount = 0;
    for (const upd of orderedUpdates) {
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
