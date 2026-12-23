import type { TimelineEra } from "../types/story";
import { safeHttpUrl } from "./urls";

const QUEST_TYPES = new Set<string>(["archon", "story", "hangout", "world", "event"]);
const AVAILABILITIES = new Set<string>([
  "permanent",
  "limited-event",
  "time-gated",
  "integrated-in-aq",
  "missable",
]);
const IMPORTANCES = new Set<string>([
  "core",
  "very-important",
  "important",
  "medium",
  "low",
  "filler",
]);
const REGIONS = new Set<string>([
  "mondstadt",
  "liyue",
  "inazuma",
  "sumeru",
  "fontaine",
  "natlan",
  "nod-krai",
  "cross-region",
]);
const VIDEO_POVS = new Set<string>(["aether", "lumine", "neutral"]);
const OPTIONAL_STRING_FIELDS = [
  "subtype",
  "character",
  "notes",
  "placementNote",
  "conflictSummary",
] as const;

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function describeValue(value: unknown): string {
  if (value === null) return "null";
  if (typeof value === "object" || typeof value === "function") return typeof value;
  return String(value);
}

/**
 * Report timeline and override errors together so contributors can fix them in one pass.
 *
 * @param timeline - The nested timeline data to validate.
 * @param rawOverrides - Optional override data to check against the timeline's quest IDs.
 * @returns Whether the data passed validation and the list of errors found.
 */
export function validateDataset(timeline: unknown, rawOverrides?: unknown): ValidationResult {
  const errors: string[] = [];
  const entryIds = new Set<string>();
  const eraIds = new Set<string>();
  const updateIds = new Set<string>();

  function checkQuest(item: unknown, prefix: string) {
    if (!isPlainObject(item)) {
      errors.push(`${prefix}: must be a plain object`);
      return;
    }

    const id = item.id;
    if (!isNonEmptyString(id)) {
      errors.push(`${prefix}.id: required non-empty string`);
    } else if (entryIds.has(id)) {
      errors.push(`${prefix}.id: duplicate id "${id}"`);
    } else if (!/^[a-z0-9-]+$/.test(id)) {
      errors.push(`${prefix}.id: "${id}" must use lowercase ASCII slug characters only`);
    } else {
      entryIds.add(id);
    }

    if (typeof item.region !== "string" || !REGIONS.has(item.region)) {
      errors.push(`${prefix}.region: invalid value "${describeValue(item.region)}"`);
    }
    if (typeof item.type !== "string" || !QUEST_TYPES.has(item.type)) {
      errors.push(`${prefix}.type: invalid value "${describeValue(item.type)}"`);
    }
    if (!isNonEmptyString(item.title) || item.title !== item.title.trim()) {
      errors.push(`${prefix}.title: must be a trimmed non-empty string`);
    }
    if (
      item.availability !== undefined &&
      (typeof item.availability !== "string" || !AVAILABILITIES.has(item.availability))
    ) {
      errors.push(`${prefix}.availability: invalid value "${describeValue(item.availability)}"`);
    }
    if (typeof item.importance !== "string" || !IMPORTANCES.has(item.importance)) {
      errors.push(`${prefix}.importance: invalid value "${describeValue(item.importance)}"`);
    }
    for (const field of OPTIONAL_STRING_FIELDS) {
      const val = item[field];
      if (val !== undefined && typeof val !== "string") {
        errors.push(`${prefix}.${field}: must be a string when present`);
      }
    }

    if (item.videoLinks !== undefined) {
      if (!Array.isArray(item.videoLinks)) {
        errors.push(`${prefix}.videoLinks: must be an array`);
      } else {
        const seenUrls = new Set<string>();
        for (const [vIdx, vl] of item.videoLinks.entries()) {
          if (!isPlainObject(vl)) {
            errors.push(`${prefix}.videoLinks[${vIdx}]: must be an object`);
            continue;
          }
          if (!isNonEmptyString(vl.label) || vl.label !== vl.label.trim()) {
            errors.push(`${prefix}.videoLinks[${vIdx}].label: must be a trimmed non-empty string`);
          }
          if (typeof vl.url !== "string" || safeHttpUrl(vl.url) === null) {
            errors.push(
              `${prefix}.videoLinks[${vIdx}].url: invalid http(s) URL "${describeValue(vl.url)}"`,
            );
          } else if (seenUrls.has(vl.url)) {
            errors.push(`${prefix}.videoLinks[${vIdx}].url: duplicate URL "${vl.url}"`);
          } else {
            seenUrls.add(vl.url);
          }
          if (vl.pov !== undefined && (typeof vl.pov !== "string" || !VIDEO_POVS.has(vl.pov))) {
            errors.push(
              `${prefix}.videoLinks[${vIdx}].pov: invalid value "${describeValue(vl.pov)}"`,
            );
          }
        }
      }
    }
  }

  function checkUpdate(update: unknown, path: string) {
    if (!isPlainObject(update)) {
      errors.push(`${path}: expected an object`);
      return;
    }
    if (!isNonEmptyString(update.update)) {
      errors.push(`${path}.update: expected a version string`);
    } else if (updateIds.has(update.update)) {
      errors.push(`${path}: duplicate update ${update.update}`);
    } else {
      updateIds.add(update.update);
    }
    for (const key of ["label", "chapterRef"]) {
      if (update[key] !== undefined && !isNonEmptyString(update[key])) {
        errors.push(`${path}.${key}: expected text`);
      }
    }
    if (!Array.isArray(update.quests) || !update.quests.length) {
      errors.push(`${path}.quests: expected a non-empty array`);
      return;
    }
    for (const [i, quest] of update.quests.entries()) {
      checkQuest(quest, `${path}.quests[${i}]`);
    }
  }

  if (!Array.isArray(timeline) || !timeline.length) {
    return { valid: false, errors: ["timeline must be a non-empty array"] };
  }
  for (const [index, era] of timeline.entries()) {
    const path = `timeline[${index}]`;
    if (!isPlainObject(era)) {
      errors.push(`${path}: expected an object`);
      continue;
    }
    if (!isNonEmptyString(era.era)) {
      errors.push(`${path}.era: expected an era ID`);
    } else if (eraIds.has(era.era)) {
      errors.push(`${path}: duplicate era ${era.era}`);
    } else {
      eraIds.add(era.era);
    }
    if (!isNonEmptyString(era.label)) errors.push(`${path}.label: expected text`);
    if (!Array.isArray(era.updates) || !era.updates.length) {
      errors.push(`${path}.updates: expected a non-empty array`);
      continue;
    }
    for (const [i, update] of era.updates.entries()) {
      checkUpdate(update, `${path}.updates[${i}]`);
    }
  }

  if (rawOverrides !== undefined) {
    if (!isPlainObject(rawOverrides)) {
      errors.push("overrides: root must be a plain object");
    } else {
      const { idAliases, entries: ovEntries, pairingOverrides } = rawOverrides;
      if (
        !isPlainObject(idAliases) ||
        !isPlainObject(ovEntries) ||
        !isPlainObject(pairingOverrides)
      ) {
        errors.push("overrides: idAliases, entries, and pairingOverrides must be plain objects");
      } else {
        for (const [oldId, newId] of Object.entries(idAliases)) {
          if (typeof newId !== "string" || !entryIds.has(newId)) {
            errors.push(
              `overrides.idAliases["${oldId}"]: target "${describeValue(newId)}" not found in entries`,
            );
          }
        }
        for (const [key, patch] of Object.entries(ovEntries)) {
          if (!entryIds.has(key)) {
            errors.push(`overrides.entries["${key}"]: id not found in entries`);
          } else if (!isPlainObject(patch)) {
            errors.push(`overrides.entries["${key}"]: patch must be a plain object`);
          }
        }
        for (const [siteKey, xlsxKey] of Object.entries(pairingOverrides)) {
          if (!isNonEmptyString(xlsxKey)) {
            errors.push(
              `overrides.pairingOverrides["${siteKey}"]: value must be a non-empty string`,
            );
          }
        }
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Verify the timeline before callers use it as typed data.
 *
 * @param timeline - The nested timeline data to validate.
 * @throws If validation finds errors. The message lists each error on a separate line.
 */
export function assertTimeline(timeline: unknown): asserts timeline is TimelineEra[] {
  const result = validateDataset(timeline);
  if (!result.valid) throw new Error(result.errors.join("\n"));
}
