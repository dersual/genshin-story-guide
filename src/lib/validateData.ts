import type {
  Availability,
  DataSource,
  Importance,
  ImportanceSource,
  Metadata,
  QuestType,
  Region,
  StoryEntry,
} from "../types/story";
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
const IMPORTANCE_SOURCES = new Set<string>(["spreadsheet", "inferred"]);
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
const DATA_SOURCES = new Set<string>(["xlsx", "google-site"]);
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

function isDenseOrderSequence(orders: unknown[], label: string, errors: string[]): void {
  const seen = new Set<number>();
  for (const raw of orders) {
    if (typeof raw !== "number" || !Number.isInteger(raw) || raw < 1) {
      errors.push(`${label}: order must be a positive integer (got ${typeof raw}:${String(raw)})`);
      return;
    }
    if (seen.has(raw)) {
      errors.push(`${label}: duplicate order value ${raw}`);
      return;
    }
    seen.add(raw);
  }
  for (let i = 1; i <= orders.length; i += 1) {
    if (!seen.has(i)) {
      errors.push(`${label}: order sequence is not dense 1..${orders.length} (missing ${i})`);
      return;
    }
  }
}

export function validateMetadata(raw: unknown): {
  errors: string[];
  eraIds: Set<string>;
  updateLabels: Map<string, { era: string; label: string }>;
} {
  const errors: string[] = [];
  const eraIds = new Set<string>();
  const updateLabels = new Map<string, { era: string; label: string }>();

  if (!isPlainObject(raw)) {
    return {
      errors: ["metadata: root must be a plain object"],
      eraIds,
      updateLabels,
    };
  }
  if (raw.schemaVersion !== 1) {
    errors.push(`metadata.schemaVersion: expected 1, got ${String(raw.schemaVersion)}`);
  }

  if (!Array.isArray(raw.eras) || raw.eras.length === 0) {
    errors.push("metadata.eras: must be a non-empty array");
  } else {
    const eraOrders: unknown[] = [];
    raw.eras.forEach((era, idx) => {
      if (!isPlainObject(era)) {
        errors.push(`metadata.eras[${idx}]: must be an object`);
        return;
      }
      if (!isNonEmptyString(era.id)) {
        errors.push(`metadata.eras[${idx}].id: required non-empty string`);
      } else if (eraIds.has(era.id)) {
        errors.push(`metadata.eras[${idx}].id: duplicate id "${era.id}"`);
      } else {
        eraIds.add(era.id);
      }
      if (!isNonEmptyString(era.label)) {
        errors.push(`metadata.eras[${idx}].label: required non-empty string`);
      }
      if (!isNonEmptyString(era.regionSummary)) {
        errors.push(`metadata.eras[${idx}].regionSummary: required non-empty string`);
      }
      eraOrders.push(era.order);
    });
    isDenseOrderSequence(eraOrders, "metadata.eras", errors);
  }

  if (!Array.isArray(raw.updates) || raw.updates.length === 0) {
    errors.push("metadata.updates: must be a non-empty array");
  } else {
    const updateOrders: unknown[] = [];
    raw.updates.forEach((upd, idx) => {
      if (!isPlainObject(upd)) {
        errors.push(`metadata.updates[${idx}]: must be an object`);
        return;
      }
      const id = upd.id;
      const era = upd.era;
      const label = upd.label;
      if (!isNonEmptyString(id)) {
        errors.push(`metadata.updates[${idx}].id: required non-empty string`);
      } else if (updateLabels.has(id)) {
        errors.push(`metadata.updates[${idx}].id: duplicate id "${id}"`);
      }
      if (!isNonEmptyString(era) || !eraIds.has(era)) {
        errors.push(`metadata.updates[${idx}].era: "${String(era)}" not found in metadata.eras`);
      }
      if (!isNonEmptyString(label)) {
        errors.push(`metadata.updates[${idx}].label: required non-empty string`);
      }
      if (upd.chapterRef !== undefined && typeof upd.chapterRef !== "string") {
        errors.push(`metadata.updates[${idx}].chapterRef: must be a string when present`);
      }
      if (isNonEmptyString(id) && isNonEmptyString(era) && isNonEmptyString(label)) {
        updateLabels.set(id, { era, label });
      }
      updateOrders.push(upd.order);
    });
    isDenseOrderSequence(updateOrders, "metadata.updates", errors);
  }

  if (!isNonEmptyString(raw.cutoffUpdate)) {
    errors.push("metadata.cutoffUpdate: must be a non-empty string");
  } else if (!updateLabels.has(raw.cutoffUpdate)) {
    errors.push(`metadata.cutoffUpdate: "${raw.cutoffUpdate}" not found in metadata.updates`);
  }

  return { errors, eraIds, updateLabels };
}

export function validateDataset(
  rawMetadata: unknown,
  rawEntries: unknown,
  rawOverrides?: unknown,
): ValidationResult {
  const { errors, eraIds, updateLabels } = validateMetadata(rawMetadata);

  if (!Array.isArray(rawEntries)) {
    errors.push("entries: root must be an array");
    return { valid: false, errors };
  }

  const entryIds = new Set<string>();
  const orders: unknown[] = [];

  rawEntries.forEach((item, idx) => {
    const prefix = `entries[${idx}]`;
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

    orders.push(item.order);

    const era = item.era;
    const update = item.update;
    const updateLabel = item.updateLabel;
    if (!isNonEmptyString(era) || !eraIds.has(era)) {
      errors.push(`${prefix}.era: "${String(era)}" not in metadata.eras`);
    }
    if (!isNonEmptyString(update)) {
      errors.push(`${prefix}.update: required non-empty string`);
    } else {
      const meta = updateLabels.get(update);
      if (!meta) {
        errors.push(`${prefix}.update: "${update}" not in metadata.updates`);
      } else {
        if (meta.era !== era) {
          errors.push(
            `${prefix}: update "${update}" belongs to era "${meta.era}", got "${String(era)}"`,
          );
        }
        if (meta.label !== updateLabel) {
          errors.push(
            `${prefix}.updateLabel: expected "${meta.label}", got "${String(updateLabel)}"`,
          );
        }
      }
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
    if (typeof item.availability !== "string" || !AVAILABILITIES.has(item.availability)) {
      errors.push(`${prefix}.availability: invalid value "${String(item.availability)}"`);
    }
    if (typeof item.importance !== "string" || !IMPORTANCES.has(item.importance)) {
      errors.push(`${prefix}.importance: invalid value "${String(item.importance)}"`);
    }
    if (
      typeof item.importanceSource !== "string" ||
      !IMPORTANCE_SOURCES.has(item.importanceSource)
    ) {
      errors.push(`${prefix}.importanceSource: invalid value "${String(item.importanceSource)}"`);
    }

    for (const field of OPTIONAL_STRING_FIELDS) {
      const val = item[field];
      if (val !== undefined && typeof val !== "string") {
        errors.push(`${prefix}.${field}: must be a string when present`);
      }
    }

    if (!Array.isArray(item.sources) || item.sources.length === 0) {
      errors.push(`${prefix}.sources: must be a non-empty array`);
    } else {
      const seenSources = new Set<string>();
      for (const s of item.sources) {
        if (typeof s !== "string" || !DATA_SOURCES.has(s)) {
          errors.push(`${prefix}.sources: invalid source "${String(s)}"`);
        } else if (seenSources.has(s)) {
          errors.push(`${prefix}.sources: duplicate source "${s}"`);
        } else {
          seenSources.add(s);
        }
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
  });

  isDenseOrderSequence(orders, "entries", errors);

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

export type {
  Availability,
  DataSource,
  Importance,
  ImportanceSource,
  Metadata,
  QuestType,
  Region,
  StoryEntry,
};
