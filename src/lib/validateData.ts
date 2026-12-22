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
      errors.push(`${prefix}.region: invalid value "${String(item.region)}"`);
    }
    if (typeof item.type !== "string" || !QUEST_TYPES.has(item.type)) {
      errors.push(`${prefix}.type: invalid value "${String(item.type)}"`);
    }
    if (!isNonEmptyString(item.title) || item.title !== item.title.trim()) {
      errors.push(`${prefix}.title: must be a trimmed non-empty string`);
    }
    if (
      item.availability !== undefined &&
      (typeof item.availability !== "string" || !AVAILABILITIES.has(item.availability))
    ) {
      errors.push(`${prefix}.availability: invalid value "${String(item.availability)}"`);
    }
    if (typeof item.importance !== "string" || !IMPORTANCES.has(item.importance)) {
      errors.push(`${prefix}.importance: invalid value "${String(item.importance)}"`);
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
        item.videoLinks.forEach((vl, vIdx) => {
          if (!isPlainObject(vl)) {
            errors.push(`${prefix}.videoLinks[${vIdx}]: must be an object`);
            return;
          }
          if (!isNonEmptyString(vl.label) || vl.label !== vl.label.trim()) {
            errors.push(`${prefix}.videoLinks[${vIdx}].label: must be a trimmed non-empty string`);
          }
          if (typeof vl.url !== "string" || safeHttpUrl(vl.url) === null) {
            errors.push(
              `${prefix}.videoLinks[${vIdx}].url: invalid http(s) URL "${String(vl.url)}"`,
            );
          } else if (seenUrls.has(vl.url)) {
            errors.push(`${prefix}.videoLinks[${vIdx}].url: duplicate URL "${vl.url}"`);
          } else {
            seenUrls.add(vl.url);
          }
          if (vl.pov !== undefined && (typeof vl.pov !== "string" || !VIDEO_POVS.has(vl.pov))) {
            errors.push(`${prefix}.videoLinks[${vIdx}].pov: invalid value "${String(vl.pov)}"`);
          }
        });
      }
    }
  }

  if (!Array.isArray(timeline) || !timeline.length) {
    return { valid: false, errors: ["timeline must be a non-empty array"] };
  }
  for (const [index, era] of timeline.entries()) {
    const path = `timeline[${index}]`;
    if (
      !isPlainObject(era) ||
      !isNonEmptyString(era.era) ||
      !isNonEmptyString(era.label) ||
      !Array.isArray(era.updates) ||
      !era.updates.length
    ) {
      errors.push(`${path}: expected era, label and non-empty updates`);
      continue;
    }
    if (eraIds.has(era.era)) errors.push(`${path}: duplicate era ${era.era}`);
    eraIds.add(era.era);
    for (const [i, update] of era.updates.entries()) {
      const section = `${path}.updates[${i}]`;
      if (
        !isPlainObject(update) ||
        !isNonEmptyString(update.update) ||
        !Array.isArray(update.quests) ||
        !update.quests.length
      ) {
        errors.push(`${section}: expected update and non-empty quests`);
        continue;
      }
      if (updateIds.has(update.update))
        errors.push(`${section}: duplicate update ${update.update}`);
      updateIds.add(update.update);
      for (const key of ["label", "chapterRef"]) {
        if (update[key] !== undefined && !isNonEmptyString(update[key]))
          errors.push(`${section}.${key}: expected text`);
      }
      update.quests.forEach((quest, j) => checkQuest(quest, `${section}.quests[${j}]`));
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
              `overrides.idAliases["${oldId}"]: target "${String(newId)}" not found in entries`,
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
