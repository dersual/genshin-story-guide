import { describe, expect, it } from "vitest";
import type { Metadata, StoryEntry } from "../../types/story";
import { safeHttpUrl } from "../urls";
import { validateDataset } from "../validateData";
import {
  EMPTY_FILTERS,
  filterEntries,
  groupEntriesByEraAndUpdate,
  selectEras,
} from "../filters";
import {
  applyProgressImport,
  loadProgress,
  parseProgressImport,
  saveProgress,
  STORAGE_KEY,
} from "../progress";

const sampleMeta: Metadata = {
  schemaVersion: 1,
  cutoffUpdate: "6.7",
  eras: [
    { id: "1.x", label: "1.x — Mondstadt", order: 1, regionSummary: "Mondstadt" },
    { id: "6.x", label: "6.x — Nod-Krai", order: 2, regionSummary: "Nod-Krai" },
  ],
  updates: [
    { id: "1.0", era: "1.x", label: "1.0", order: 1 },
    { id: "1.1", era: "1.x", label: "1.1", order: 2 },
    { id: "6.0", era: "6.x", label: "6.0 / Luna I", order: 3 },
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
    videoLinks: [{ label: "Aether", pov: "aether", url: "https://www.youtube.com/watch?v=abc" }],
    sources: ["xlsx", "google-site"],
  },
  {
    id: "nod-krai-hangout-selenic-part-1",
    order: 3,
    era: "6.x",
    update: "6.0",
    updateLabel: "6.0 / Luna I",
    region: "nod-krai",
    type: "hangout",
    subtype: "Selenic Chronicles",
    title: "Silvermoon Hall: Selenic Chronicles (Part 1)",
    character: "Columbina",
    availability: "time-gated",
    importance: "important",
    importanceSource: "inferred",
    placementNote: "Finish before continuing Act III",
    sources: ["google-site"],
  },
];

const validIds = new Set(sampleEntries.map((e) => e.id));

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
  it("accepts a valid dataset and overrides", () => {
    const res = validateDataset(sampleMeta, sampleEntries, {
      idAliases: {},
      entries: { "nod-krai-hangout-selenic-part-1": { importance: "very-important" } },
      pairingOverrides: {},
    });
    expect(res.valid).toBe(true);
    expect(res.errors).toEqual([]);
  });

  it("rejects duplicate IDs, non-dense order, bad URLs, and missing override targets", () => {
    const badEntries = [
      { ...sampleEntries[0]!, order: 2 },
      { ...sampleEntries[1]!, id: sampleEntries[0]!.id, order: 4, sources: [] },
      {
        ...sampleEntries[2]!,
        order: 3,
        updateLabel: "WRONG",
        videoLinks: [{ label: " ", url: "javascript:alert(1)" }],
      },
    ];
    const res = validateDataset(sampleMeta, badEntries, {
      idAliases: { old: "missing-id" },
      entries: { ghost: {} },
      pairingOverrides: {},
    });
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.includes("duplicate id"))).toBe(true);
    expect(res.errors.some((e) => e.includes("not dense"))).toBe(true);
    expect(res.errors.some((e) => e.includes("sources"))).toBe(true);
    expect(res.errors.some((e) => e.includes("updateLabel"))).toBe(true);
    expect(res.errors.some((e) => e.includes("invalid http(s) URL"))).toBe(true);
    expect(res.errors.some((e) => e.includes("missing-id"))).toBe(true);
  });
});

describe("filters", () => {
  it("uses OR within a facet and AND across facets", () => {
    const res = filterEntries(
      sampleEntries,
      { ...EMPTY_FILTERS, types: ["archon", "hangout"], eras: ["1.x", "6.x"] },
      new Set(),
    );
    expect(res.map((e) => e.id)).toEqual([
      "mondstadt-archon-act-1",
      "nod-krai-hangout-selenic-part-1",
    ]);

    const narrowed = filterEntries(
      sampleEntries,
      { ...EMPTY_FILTERS, types: ["archon", "hangout"], regions: ["nod-krai"] },
      new Set(),
    );
    expect(narrowed.map((e) => e.id)).toEqual(["nod-krai-hangout-selenic-part-1"]);
  });

  it("searches across character, notes, placementNote, subtype, and updateLabel", () => {
    expect(
      filterEntries(sampleEntries, { ...EMPTY_FILTERS, search: "scaramouche" }, new Set()).length,
    ).toBe(1);
    expect(
      filterEntries(sampleEntries, { ...EMPTY_FILTERS, search: "columbina" }, new Set()).length,
    ).toBe(1);
    expect(
      filterEntries(sampleEntries, { ...EMPTY_FILTERS, search: "luna i" }, new Set()).length,
    ).toBe(1);
    expect(
      filterEntries(sampleEntries, { ...EMPTY_FILTERS, search: "before continuing" }, new Set())
        .length,
    ).toBe(1);
  });

  it("drops incompatible Updates when selecting Eras and hides empty Updates when filtering", () => {
    const next = selectEras({ ...EMPTY_FILTERS, updates: ["1.0", "6.0"] }, ["6.x"], sampleMeta);
    expect(next.updates).toEqual(["6.0"]);

    const groups = groupEntriesByEraAndUpdate([sampleEntries[2]!], sampleMeta, true);
    expect(groups.length).toBe(1);
    expect(groups[0]?.era.id).toBe("6.x");
    expect(groups[0]?.updates.length).toBe(1);
  });
});

describe("progress", () => {
  it("round-trips through real localStorage", () => {
    window.localStorage.clear();
    const saved = saveProgress(new Set(["mondstadt-archon-act-1"]));
    expect(saved.ok).toBe(true);
    const loaded = loadProgress(validIds);
    expect(loaded.warning).toBeNull();
    expect(Array.from(loaded.completedIds)).toEqual(["mondstadt-archon-act-1"]);
  });

  it("preserves corrupt raw data and surfaces warnings on storage errors", () => {
    window.localStorage.setItem(STORAGE_KEY, "{not-valid-json");
    const corrupt = loadProgress(validIds);
    expect(corrupt.corruptRawPresent).toBe(true);
    expect(corrupt.warning).toBeTruthy();
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe("{not-valid-json");

    const throwingStorage = {
      getItem: () => {
        throw new DOMException("blocked", "SecurityError");
      },
      setItem: () => {
        throw new DOMException("full", "QuotaExceededError");
      },
    } as unknown as Storage;

    expect(loadProgress(validIds, throwingStorage).warning).toContain("Could not read");
    expect(saveProgress(new Set(), throwingStorage).ok).toBe(false);
  });

  it("validates JSON imports strictly, deduplicates, guards __proto__, and merges/replaces", () => {
    expect(parseProgressImport("[]", validIds).ok).toBe(false);
    expect(
      parseProgressImport(
        JSON.stringify({ schemaVersion: 2, exportedAt: "2026-01-01T00:00:00Z", completedIds: [] }),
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

      const merged = applyProgressImport(
        new Set(["mondstadt-event-unreconciled-stars"]),
        parsed.validIds,
        "merge",
      );
      expect(Array.from(merged).sort()).toEqual([
        "mondstadt-archon-act-1",
        "mondstadt-event-unreconciled-stars",
      ]);

      const replaced = applyProgressImport(
        new Set(["mondstadt-event-unreconciled-stars"]),
        [],
        "replace",
      );
      expect(replaced.size).toBe(0);
    }
  });
});
