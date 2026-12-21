import { describe, expect, it } from "vitest";
import committedMeta from "../../data/metadata.json";
import committedEntries from "../../data/story-entries.json";
import committedOverrides from "../../../data/overrides.json";
import type { Metadata, StoryEntry } from "../../types/story";
import { safeHttpUrl } from "../urls";
import { validateDataset } from "../validateData";
import {
  EMPTY_FILTERS,
  filterEntries,
  groupEntriesByEraAndUpdate,
  selectEras,
  selectUpdates,
} from "../filters";
import {
  applyProgressImport,
  clearCorruptProgress,
  loadProgress,
  MAX_IMPORT_IDS,
  parseProgressImport,
  saveProgress,
  STORAGE_KEY,
} from "../progress";

const sampleMeta: Metadata = {
  schemaVersion: 1,
  cutoffUpdate: "6.7",
  eras: [
    {
      id: "1.x",
      label: "1.x — Mondstadt",
      order: 1,
      regionSummary: "Mondstadt",
    },
    { id: "6.x", label: "6.x — Nod-Krai", order: 2, regionSummary: "Nod-Krai" },
  ],
  updates: [
    { id: "1.0", era: "1.x", label: "1.0", order: 1 },
    { id: "1.1", era: "1.x", label: "1.1", order: 2 },
    { id: "6.7", era: "6.x", label: "6.7 / Luna VIII", order: 3 },
  ],
};

const sampleEntries: StoryEntry[] = [
  {
    id: "mondstadt-archon-act-1",
    order: 1,
    era: "1.x",
    update: "1.0",
    updateLabel: "1.0",
    region: "mondstadt",
    type: "archon",
    title: "The Outlander Who Caught the Wind",
    availability: "permanent",
    importance: "core",
    importanceSource: "spreadsheet",
    sources: ["xlsx"],
  },
  {
    id: "mondstadt-event-unreconciled-stars",
    order: 2,
    era: "1.x",
    update: "1.1",
    updateLabel: "1.1",
    region: "mondstadt",
    type: "event",
    title: "Unreconciled Stars",
    availability: "limited-event",
    importance: "important",
    importanceSource: "spreadsheet",
    notes: "Scaramouche introduction",
    videoLinks: [
      {
        label: "Aether",
        pov: "aether",
        url: "https://www.youtube.com/watch?v=abc",
      },
    ],
    sources: ["xlsx", "google-site"],
  },
  {
    id: "nod-krai-hangout-selenic-part-1",
    order: 3,
    era: "6.x",
    update: "6.7",
    updateLabel: "6.7 / Luna VIII",
    region: "nod-krai",
    type: "hangout",
    subtype: "Selenic Chronicles",
    title: "Silvermoon Hall: Selenic Chronicles (Part 1)",
    character: "Columbina",
    availability: "time-gated",
    importance: "medium",
    importanceSource: "inferred",
    placementNote: "Finish before continuing Act III",
    sources: ["google-site"],
  },
];

const validIds = new Set(sampleEntries.map((e) => e.id));

describe("committed dataset integrity", () => {
  it("passes canonical validation with zero errors, no empty updates, and no -event-event- IDs", () => {
    const res = validateDataset(committedMeta, committedEntries, committedOverrides);
    expect(res.valid, res.errors.join("\n")).toBe(true);

    const counts = new Map<string, number>();
    for (const e of committedEntries) {
      counts.set(e.update, (counts.get(e.update) ?? 0) + 1);
      expect(e.id).not.toContain("-event-event-");
      expect(/silverwing/i.test(e.title)).toBe(false);
    }
    for (const upd of committedMeta.updates) {
      expect(counts.get(upd.id) ?? 0, `Empty update: ${upd.label}`).toBeGreaterThan(0);
    }
  });
});

describe("safeHttpUrl", () => {
  it("accepts http and https URLs and rejects unsafe schemes", () => {
    expect(safeHttpUrl("https://www.youtube.com/watch?v=123")).toBe(
      "https://www.youtube.com/watch?v=123",
    );
    expect(safeHttpUrl("http://example.com")).toBe("http://example.com/");
    expect(safeHttpUrl("javascript:alert(1)")).toBeNull();
    expect(safeHttpUrl("data:text/html,<script>alert(1)</script>")).toBeNull();
    expect(safeHttpUrl("not a url")).toBeNull();
    expect(safeHttpUrl("   ")).toBeNull();
  });
});

describe("validateDataset", () => {
  it("accepts valid metadata, entries, and overrides", () => {
    const res = validateDataset(sampleMeta, sampleEntries, {
      idAliases: {},
      entries: {
        "nod-krai-hangout-selenic-part-1": { importance: "very-important" },
      },
      pairingOverrides: { "site key": "xlsx key" },
    });
    expect(res.valid).toBe(true);
    expect(res.errors).toEqual([]);
  });

  it("rejects string-coerced orders, invalid cutoffUpdate, bad optional fields, and bad overrides", () => {
    const badMeta = {
      ...sampleMeta,
      cutoffUpdate: "9.9",
      eras: [{ ...sampleMeta.eras[0]!, order: "1" }, sampleMeta.eras[1]!],
    };
    const badEntries = [
      { ...sampleEntries[0]!, order: "1", id: "BAD ID", notes: 123 },
      {
        ...sampleEntries[1]!,
        order: 2,
        sources: ["xlsx", "xlsx"],
        videoLinks: [
          { label: "A", url: "https://example.com" },
          { label: "B", url: "https://example.com" },
        ],
      },
      {
        ...sampleEntries[2]!,
        order: 3,
        region: "snezhnaya",
        updateLabel: "WRONG",
      },
    ];
    const res = validateDataset(badMeta, badEntries, {
      idAliases: { old: "missing-id" },
      entries: { "mondstadt-event-unreconciled-stars": "not-an-object" },
      pairingOverrides: { a: 42 },
    });
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.includes("cutoffUpdate"))).toBe(true);
    expect(res.errors.some((e) => e.includes("positive integer"))).toBe(true);
    expect(res.errors.some((e) => e.includes("lowercase ASCII"))).toBe(true);
    expect(res.errors.some((e) => e.includes(".notes"))).toBe(true);
    expect(res.errors.some((e) => e.includes("duplicate source"))).toBe(true);
    expect(res.errors.some((e) => e.includes("duplicate URL"))).toBe(true);
    expect(res.errors.some((e) => e.includes("region"))).toBe(true);
    expect(res.errors.some((e) => e.includes("patch must be a plain object"))).toBe(true);
    expect(res.errors.some((e) => e.includes("pairingOverrides"))).toBe(true);
  });
});

describe("filters", () => {
  it("uses OR within a facet, AND across facets, and filters availability/importance/progress", () => {
    const completed = new Set(["mondstadt-archon-act-1"]);
    expect(
      filterEntries(
        sampleEntries,
        {
          ...EMPTY_FILTERS,
          types: ["archon", "hangout"],
          eras: ["1.x", "6.x"],
        },
        completed,
      ).map((e) => e.id),
    ).toEqual(["mondstadt-archon-act-1", "nod-krai-hangout-selenic-part-1"]);

    expect(
      filterEntries(
        sampleEntries,
        { ...EMPTY_FILTERS, availabilities: ["time-gated"] },
        completed,
      ).map((e) => e.id),
    ).toEqual(["nod-krai-hangout-selenic-part-1"]);

    expect(
      filterEntries(sampleEntries, { ...EMPTY_FILTERS, importances: ["core"] }, completed).map(
        (e) => e.id,
      ),
    ).toEqual(["mondstadt-archon-act-1"]);

    expect(
      filterEntries(sampleEntries, { ...EMPTY_FILTERS, progress: "completed" }, completed).map(
        (e) => e.id,
      ),
    ).toEqual(["mondstadt-archon-act-1"]);

    expect(
      filterEntries(sampleEntries, { ...EMPTY_FILTERS, progress: "remaining" }, completed).length,
    ).toBe(2);
  });

  it("searches across title, character, notes, placementNote, subtype, and updateLabel", () => {
    for (const q of [
      "outlander",
      "columbina",
      "scaramouche",
      "before continuing",
      "selenic",
      "luna viii",
    ]) {
      expect(
        filterEntries(sampleEntries, { ...EMPTY_FILTERS, search: q }, new Set()).length,
        q,
      ).toBe(1);
    }
    expect(
      filterEntries(sampleEntries, { ...EMPTY_FILTERS, search: "zzzz-no-match" }, new Set()),
    ).toEqual([]);
  });

  it("syncs Eras and Updates cleanly and hides empty Updates when filtering", () => {
    const afterEra = selectEras({ ...EMPTY_FILTERS, updates: ["1.0", "6.7"] }, ["6.x"], sampleMeta);
    expect(afterEra.updates).toEqual(["6.7"]);

    const afterUpd = selectUpdates({ ...EMPTY_FILTERS, eras: ["6.x"] }, ["1.0", "6.7"], sampleMeta);
    expect(afterUpd.eras).toEqual(["1.x", "6.x"]);

    const groups = groupEntriesByEraAndUpdate([sampleEntries[2]!], sampleMeta, true);
    expect(groups.length).toBe(1);
    expect(groups[0]?.era.id).toBe("6.x");
    expect(groups[0]?.updates.length).toBe(1);
  });
});

describe("progress", () => {
  it("round-trips through real localStorage and handles null/corrupt/throwing storage", () => {
    window.localStorage.clear();
    expect(saveProgress(new Set(["mondstadt-archon-act-1"])).ok).toBe(true);
    const loaded = loadProgress(validIds);
    expect(loaded.warning).toBeNull();
    expect(Array.from(loaded.completedIds)).toEqual(["mondstadt-archon-act-1"]);

    expect(loadProgress(validIds, null).warning).toContain("unavailable");
    expect(saveProgress(new Set(), null).ok).toBe(false);

    window.localStorage.setItem(STORAGE_KEY, "{not-valid-json");
    const corrupt = loadProgress(validIds);
    expect(corrupt.corruptRawPresent).toBe(true);
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe("{not-valid-json");

    expect(clearCorruptProgress().ok).toBe(true);
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();

    const throwingStorage: Storage = {
      length: 0,
      clear: () => {
        throw new DOMException("blocked", "SecurityError");
      },
      getItem: () => {
        throw new DOMException("blocked", "SecurityError");
      },
      key: () => null,
      removeItem: () => {
        throw new DOMException("blocked", "SecurityError");
      },
      setItem: () => {
        throw new DOMException("full", "QuotaExceededError");
      },
    };
    expect(loadProgress(validIds, throwingStorage).warning).toContain("Could not read");
    expect(saveProgress(new Set(), throwingStorage).ok).toBe(false);
  });

  it("validates JSON imports strictly, guards __proto__, caps size, and merges/replaces", () => {
    expect(parseProgressImport("[]", validIds).ok).toBe(false);
    expect(
      parseProgressImport(
        JSON.stringify({
          schemaVersion: 2,
          exportedAt: "2026-01-01T00:00:00Z",
          completedIds: [],
        }),
        validIds,
      ).ok,
    ).toBe(false);
    expect(
      parseProgressImport(
        JSON.stringify({
          schemaVersion: 1,
          exportedAt: "not-a-date",
          completedIds: [],
        }),
        validIds,
      ).ok,
    ).toBe(false);
    expect(
      parseProgressImport(
        JSON.stringify({
          schemaVersion: 1,
          exportedAt: "2026-01-01T00:00:00Z",
          completedIds: [123],
        }),
        validIds,
      ).ok,
    ).toBe(false);
    expect(
      parseProgressImport(
        JSON.stringify({
          schemaVersion: 1,
          exportedAt: "2026-01-01T00:00:00Z",
          completedIds: new Array(MAX_IMPORT_IDS + 1).fill("x"),
        }),
        validIds,
      ).ok,
    ).toBe(false);

    const parsed = parseProgressImport(
      JSON.stringify({
        schemaVersion: 1,
        exportedAt: "2026-01-01T00:00:00Z",
        completedIds: [
          "mondstadt-archon-act-1",
          "mondstadt-archon-act-1",
          "__proto__",
          "constructor",
          "unknown-quest",
        ],
      }),
      validIds,
    );
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.validIds).toEqual(["mondstadt-archon-act-1"]);
      expect(parsed.duplicateCount).toBe(1);
      expect(parsed.unknownIds).toEqual(["__proto__", "constructor", "unknown-quest"]);
      expect(
        Array.from(
          applyProgressImport(
            new Set(["mondstadt-event-unreconciled-stars"]),
            parsed.validIds,
            "merge",
          ),
        ).sort(),
      ).toEqual(["mondstadt-archon-act-1", "mondstadt-event-unreconciled-stars"]);
      expect(
        applyProgressImport(new Set(["mondstadt-event-unreconciled-stars"]), [], "replace").size,
      ).toBe(0);
    }
  });
});
