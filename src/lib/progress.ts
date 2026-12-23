import type { ProgressExport, StoredProgress } from "../types/story";
import { isPlainObject } from "./validateData";

export const STORAGE_KEY = "genshin-story-guide-progress";
export const MAX_IMPORT_BYTES = 1024 * 1024;
export const MAX_IMPORT_IDS = 10_000;

export type ImportMode = "merge" | "replace";

export interface LoadProgressResult {
  completedIds: Set<string>;
  warning: string | null;
  corruptRawPresent: boolean;
}

export interface SaveProgressResult {
  ok: boolean;
  warning: string | null;
}

export interface ParsedImport {
  ok: true;
  validIds: string[];
  unknownIds: string[];
  duplicateCount: number;
  exportedAt: string;
}

export interface FailedImport {
  ok: false;
  error: string;
}

export type ImportParseResult = ParsedImport | FailedImport;

function isValidIsoTimestamp(value: unknown): value is string {
  if (typeof value !== "string" || value.trim().length === 0) return false;
  return Number.isFinite(Date.parse(value));
}

function resolveStorage(explicit?: Storage | null): {
  storage: Storage | null;
  error: boolean;
} {
  if (explicit !== undefined) {
    return { storage: explicit, error: false };
  }
  try {
    if (typeof window === "undefined") return { storage: null, error: false };
    return { storage: window.localStorage, error: false };
  } catch {
    return { storage: null, error: true };
  }
}

/**
 * Load checkmarks for Story Entries that still exist in the timeline.
 * If the stored JSON is invalid, set `corruptRawPresent` so the guide can pause saves
 * until the player chooses to clear the stored data.
 *
 * @param validIds - The quest IDs in the current timeline. Ignore stored IDs outside this set.
 * @param explicitStorage - The storage to read. Omit to use browser storage or pass `null` to disable it.
 * @returns The restored checkmarks, any storage warning, and whether the original data needs to be preserved.
 */
export function loadProgress(
  validIds: ReadonlySet<string>,
  explicitStorage?: Storage | null,
): LoadProgressResult {
  const { storage, error } = resolveStorage(explicitStorage);
  if (error || !storage) {
    return {
      completedIds: new Set(),
      warning: error
        ? "Browser storage access is blocked. Progress will only stay for this session."
        : "Browser storage is unavailable. Progress will only stay for this session.",
      corruptRawPresent: false,
    };
  }

  let raw: string | null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return {
      completedIds: new Set(),
      warning: "Could not read browser storage. Check privacy settings; progress will not persist.",
      corruptRawPresent: false,
    };
  }

  if (raw === null) {
    return { completedIds: new Set(), warning: null, corruptRawPresent: false };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {
      completedIds: new Set(),
      warning:
        "Saved progress in browser storage could not be parsed. Raw data is preserved and new changes will not overwrite it until you clear it.",
      corruptRawPresent: true,
    };
  }

  if (
    !isPlainObject(parsed) ||
    parsed.schemaVersion !== 1 ||
    !isValidIsoTimestamp(parsed.updatedAt) ||
    !Array.isArray(parsed.completedIds) ||
    !parsed.completedIds.every((id) => typeof id === "string")
  ) {
    return {
      completedIds: new Set(),
      warning:
        "Saved progress format is unrecognized. Raw data is preserved and new changes will not overwrite it until you clear it.",
      corruptRawPresent: true,
    };
  }

  const next = new Set<string>();
  for (const id of parsed.completedIds) {
    if (validIds.has(id)) {
      next.add(id);
    }
  }
  return { completedIds: next, warning: null, corruptRawPresent: false };
}

export function saveProgress(
  completedIds: ReadonlySet<string>,
  explicitStorage?: Storage | null,
): SaveProgressResult {
  const { storage, error } = resolveStorage(explicitStorage);
  if (error || !storage) {
    return {
      ok: false,
      warning: error
        ? "Browser storage access is blocked. Progress changes were not saved."
        : "Browser storage is unavailable. Progress changes were not saved.",
    };
  }

  const payload: StoredProgress = {
    schemaVersion: 1,
    updatedAt: new Date().toISOString(),
    completedIds: Array.from(completedIds).sort(),
  };

  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return { ok: true, warning: null };
  } catch {
    return {
      ok: false,
      warning: "Could not save progress to browser storage (storage may be full or blocked).",
    };
  }
}

/**
 * Delete the stored progress after the player chooses to clear it.
 *
 * @param explicitStorage - The storage to clear. Omit to use browser storage.
 * @returns Whether the deletion succeeded and a warning if it failed.
 */
export function clearCorruptProgress(explicitStorage?: Storage | null): SaveProgressResult {
  const { storage, error } = resolveStorage(explicitStorage);
  if (error || !storage) {
    return {
      ok: false,
      warning: "Could not access browser storage to clear saved data.",
    };
  }
  try {
    storage.removeItem(STORAGE_KEY);
    return { ok: true, warning: null };
  } catch {
    return {
      ok: false,
      warning: "Could not clear saved data from browser storage.",
    };
  }
}

export function buildProgressExport(completedIds: ReadonlySet<string>): ProgressExport {
  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    completedIds: Array.from(completedIds).sort(),
  };
}

export function formatExportFilename(date = new Date()): string {
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(date.getUTCDate()).padStart(2, "0");
  return `genshin-story-progress-${yyyy}-${mm}-${dd}.json`;
}

/**
 * Validate a backup and prepare the import preview.
 *
 * @param rawText - The contents of the selected backup file.
 * @param validEntryIds - The quest IDs in the current timeline.
 * @returns The IDs to import, the unknown IDs, and the duplicate count, or an error for an invalid backup.
 */
export function parseProgressImport(
  rawText: string,
  validEntryIds: ReadonlySet<string>,
): ImportParseResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: "File is not valid JSON." };
  }

  if (!isPlainObject(parsed)) {
    return { ok: false, error: "Import root must be a JSON object." };
  }
  if (parsed.schemaVersion !== 1) {
    return {
      ok: false,
      error: `Unsupported schemaVersion (${String(parsed.schemaVersion)}). Expected 1.`,
    };
  }
  if (!isValidIsoTimestamp(parsed.exportedAt)) {
    return {
      ok: false,
      error: "Import must include a valid ISO-8601 exportedAt timestamp.",
    };
  }
  if (!Array.isArray(parsed.completedIds)) {
    return {
      ok: false,
      error: "Import completedIds must be an array of strings.",
    };
  }
  if (parsed.completedIds.length > MAX_IMPORT_IDS) {
    return {
      ok: false,
      error: `Import contains too many entries (max ${MAX_IMPORT_IDS}).`,
    };
  }

  const seen = new Set<string>();
  const validIds: string[] = [];
  const unknownIds: string[] = [];
  let duplicateCount = 0;

  for (const item of parsed.completedIds) {
    if (typeof item !== "string") {
      return {
        ok: false,
        error: "Every item in completedIds must be a string.",
      };
    }
    if (seen.has(item)) {
      duplicateCount += 1;
      continue;
    }
    seen.add(item);
    if (validEntryIds.has(item)) {
      validIds.push(item);
    } else {
      unknownIds.push(item);
    }
  }

  return {
    ok: true,
    validIds,
    unknownIds,
    duplicateCount,
    exportedAt: parsed.exportedAt,
  };
}

/**
 * Calculate the checkmarks to apply after the player confirms an import.
 *
 * @param current - The checkmarks already in the guide.
 * @param importedValidIds - The quest IDs accepted by the backup parser.
 * @param mode - Merge keeps current checkmarks. Replace uses only the backup.
 * @returns A new set of checkmarks to save.
 */
export function applyProgressImport(
  current: ReadonlySet<string>,
  importedValidIds: readonly string[],
  mode: ImportMode,
): Set<string> {
  if (mode === "replace") {
    return new Set(importedValidIds);
  }
  const merged = new Set(current);
  for (const id of importedValidIds) {
    merged.add(id);
  }
  return merged;
}
