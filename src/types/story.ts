export type QuestType = "archon" | "story" | "hangout" | "world" | "event";

export type Availability =
  | "permanent"
  | "limited-event"
  | "time-gated"
  | "integrated-in-aq"
  | "missable";

export type Importance =
  | "core"
  | "very-important"
  | "important"
  | "medium"
  | "low"
  | "filler";

export type ImportanceSource = "spreadsheet" | "inferred";

export type Region =
  | "mondstadt"
  | "liyue"
  | "inazuma"
  | "sumeru"
  | "fontaine"
  | "natlan"
  | "nod-krai"
  | "cross-region";

export type DataSource = "xlsx" | "google-site";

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
  importanceSource: ImportanceSource;
  notes?: string;
  placementNote?: string;
  conflictSummary?: string;
  videoLinks?: VideoLink[];
  sources: DataSource[];
}

export interface EraMeta {
  id: string;
  label: string;
  order: number;
  regionSummary: string;
}

export interface UpdateMeta {
  id: string;
  era: string;
  label: string;
  order: number;
  chapterRef?: string;
}

export interface Metadata {
  schemaVersion: 1;
  cutoffUpdate: string;
  eras: EraMeta[];
  updates: UpdateMeta[];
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
