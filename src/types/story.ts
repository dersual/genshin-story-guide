export type QuestType = "archon" | "story" | "hangout" | "world" | "event";

export type Availability =
  "permanent" | "limited-event" | "time-gated" | "integrated-in-aq" | "missable";

export type Importance = "core" | "very-important" | "important" | "medium" | "low" | "filler";

export type Region =
  | "mondstadt"
  | "liyue"
  | "inazuma"
  | "sumeru"
  | "fontaine"
  | "natlan"
  | "nod-krai"
  | "cross-region";

export interface VideoLink {
  label: string;
  pov?: "aether" | "lumine" | "neutral";
  url: string;
}

export interface StoryEntry {
  id: string;
  order: number;
  era: string;
  update: string;
  updateLabel: string;
  region: Region;
  type: QuestType;
  subtype?: string;
  title: string;
  character?: string;
  availability: Availability;
  importance: Importance;
  notes?: string;
  placementNote?: string;
  conflictSummary?: string;
  videoLinks?: VideoLink[];
}

export type Quest = Omit<
  StoryEntry,
  "order" | "era" | "update" | "updateLabel" | "availability"
> & {
  availability?: Availability;
};

export interface TimelineEra {
  era: string;
  label: string;
  updates: {
    update: string;
    label?: string;
    chapterRef?: string;
    quests: Quest[];
  }[];
}

export interface EraHeading {
  id: string;
  label: string;
  order: number;
}

export interface UpdateHeading {
  id: string;
  era: string;
  label: string;
  chapterRef?: string;
}

export interface TimelineIndex {
  eras: EraHeading[];
  updates: UpdateHeading[];
}

export interface OverridesFile {
  idAliases: Record<string, string>;
  entries: Record<string, Partial<StoryEntry>>;
  pairingOverrides: Record<string, string>;
}

export interface StoredProgress {
  schemaVersion: 1;
  updatedAt: string;
  completedIds: string[];
}

export interface ProgressExport {
  schemaVersion: 1;
  exportedAt: string;
  completedIds: string[];
}
