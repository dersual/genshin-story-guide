import { describe, expect, it } from "vitest";
import { readTimeline } from "../timeline";
import committedEntries from "../../data/story-entries.json";
import committedOverrides from "../../../data/overrides.json";
import type { TimelineEra } from "../../types/story";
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

const sampleTimeline: TimelineEra[] = [
  {
    era: "1.x",
    label: "Mondstadt",
    updates: [
      {
        update: "1.0",
        quests: [
          {
            id: "mondstadt-archon-act-1",
            region: "mondstadt",
            type: "archon",
            title: "The Outlander Who Caught the Wind",
            importance: "core",
          },
        ],
      },
      {
        update: "1.1",
        quests: [
          {
            id: "mondstadt-event-unreconciled-stars",
            region: "mondstadt",
            type: "event",
            title: "Unreconciled Stars",
            availability: "limited-event",
            importance: "important",
            notes: "Scaramouche introduction",
            videoLinks: [
              { label: "Aether", pov: "aether", url: "https://www.youtube.com/watch?v=abc" },
            ],
          },
        ],
      },
    ],
  },
  {
    era: "6.x",
    label: "Nod-Krai",
    updates: [
      {
        update: "6.7",
        label: "6.7 / Luna VIII",
        quests: [
          {
            id: "nod-krai-hangout-selenic-part-1",
            region: "nod-krai",
            type: "hangout",
            subtype: "Selenic Chronicles",
            title: "Silvermoon Hall: Selenic Chronicles (Part 1)",
            character: "Columbina",
            availability: "time-gated",
            importance: "medium",
            placementNote: "Finish before continuing Act III",
          },
        ],
      },
    ],
  },
];
const { timelineIndex: sampleIndex, entries: sampleEntries } = readTimeline(sampleTimeline);
const validIds = new Set(sampleEntries.map((e) => e.id));

describe("committed dataset integrity", () => {
  it("passes canonical validation with zero errors, no empty updates, and no -event-event- IDs", () => {
    const res = validateDataset(committedEntries, committedOverrides);
    expect(res.valid, res.errors.join("\n")).toBe(true);

    const timeline = readTimeline(committedEntries);
    const counts = new Map<string, number>();
    for (const e of timeline.entries) {
      counts.set(e.update, (counts.get(e.update) ?? 0) + 1);
      expect(e.id).not.toContain("-event-event-");
      expect(/silverwing/i.test(e.title)).toBe(false);
    }
    for (const upd of timeline.timelineIndex.updates) {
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
  it("accepts a valid timeline and overrides", () => {
    const res = validateDataset(sampleTimeline, {
      idAliases: {},
      entries: {
        "nod-krai-hangout-selenic-part-1": { importance: "very-important" },
      },
      pairingOverrides: { "site key": "xlsx key" },
    });
    expect(res.valid).toBe(true);
    expect(res.errors).toEqual([]);
  });

  it("rejects duplicate updates, invalid quests and bad override references", () => {
    const update = sampleTimeline[0]!.updates[0]!;
    const badQuest = {
      ...update.quests[0],
      id: "BAD ID",
      notes: 123,
      region: "unknown",
      videoLinks: [
        { label: "A", url: "https://example.com" },
        { label: "B", url: "https://example.com" },
      ],
    };
    const res = validateDataset(
      [{ era: "1.x", label: "Mondstadt", updates: [update, { ...update, quests: [badQuest] }] }],
      {
        idAliases: { old: "missing-id" },
        entries: { "mondstadt-archon-act-1": "not-an-object" },
        pairingOverrides: { a: 42 },
      },
    );
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.includes("duplicate update"))).toBe(true);
    expect(res.errors.some((e) => e.includes("lowercase ASCII"))).toBe(true);
    expect(res.errors.some((e) => e.includes(".notes"))).toBe(true);
    expect(res.errors.some((e) => e.includes("duplicate URL"))).toBe(true);
    expect(res.errors.some((e) => e.includes("region"))).toBe(true);
    expect(res.errors.some((e) => e.includes("patch must be a plain object"))).toBe(true);
    expect(res.errors.some((e) => e.includes("pairingOverrides"))).toBe(true);
  });
});

describe("timeline", () => {
  it("identifies a missing updates list before building the timeline", () => {
    expect(() => readTimeline([{ era: "1.x", label: "Mondstadt" }])).toThrow(
      "timeline[0].updates: expected a non-empty array",
    );
  });

  it("reports invalid fields without coercing objects or skipping empty slots", () => {
    const era = sampleTimeline[0]!;
    const update = era.updates[0]!;
    expect(() => readTimeline([{ ...era, label: 42 }])).toThrow("timeline[0].label");
    expect(() => readTimeline([{ ...era, updates: Array(1) }])).toThrow("timeline[0].updates[0]");
    const invalidQuest = { ...update.quests[0], region: { toString: null } };
    expect(() =>
      readTimeline([{ ...era, updates: [{ ...update, quests: [invalidQuest] }] }]),
    ).toThrow("timeline[0].updates[0].quests[0].region");
  });

  it("numbers quests across updates and defaults ordinary quests to permanent", () => {
    expect(sampleEntries.map((e) => [e.order, e.updateLabel, e.availability])).toEqual([
      [1, "1.0", "permanent"],
      [2, "1.1", "limited-event"],
      [3, "6.7 / Luna VIII", "time-gated"],
    ]);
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
    const afterEra = selectEras(
      { ...EMPTY_FILTERS, updates: ["1.0", "6.7"] },
      ["6.x"],
      sampleIndex,
    );
    expect(afterEra.updates).toEqual(["6.7"]);

    const afterUpd = selectUpdates(
      { ...EMPTY_FILTERS, eras: ["6.x"] },
      ["1.0", "6.7"],
      sampleIndex,
    );
    expect(afterUpd.eras).toEqual(["1.x", "6.x"]);

    const groups = groupEntriesByEraAndUpdate([sampleEntries[2]!], sampleIndex, true);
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
