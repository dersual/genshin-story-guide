import type { Availability, Importance, QuestType, Region } from "../types/story";

export const QUEST_TYPE_LABELS: Record<QuestType, string> = {
  archon: "Archon Quest",
  story: "Story Quest",
  hangout: "Hangout",
  world: "World Quest",
  event: "Event",
};

export const QUEST_TYPE_SHORT: Record<QuestType, string> = {
  archon: "AQ",
  story: "SQ",
  hangout: "H",
  world: "WQ",
  event: "EV",
};

export const QUEST_TYPE_STYLES: Record<QuestType, string> = {
  archon: "bg-amber-500/15 text-amber-200 border-amber-400/40",
  story: "bg-sky-500/15 text-sky-200 border-sky-400/35",
  hangout: "bg-pink-500/15 text-pink-200 border-pink-400/35",
  world: "bg-emerald-500/15 text-emerald-200 border-emerald-400/35",
  event: "bg-rose-500/15 text-rose-200 border-rose-400/35",
};

export const AVAILABILITY_LABELS: Record<Availability, string> = {
  permanent: "Permanent",
  "limited-event": "Limited Event",
  "time-gated": "Time-gated",
  "integrated-in-aq": "In Archon Quest",
  missable: "Missable",
};

export const AVAILABILITY_STYLES: Record<Availability, string> = {
  permanent: "bg-slate-800/80 text-slate-300 border-slate-700",
  "limited-event": "bg-rose-950/60 text-rose-300 border-rose-700/60",
  "time-gated": "bg-purple-950/60 text-purple-200 border-purple-700/60",
  "integrated-in-aq": "bg-amber-950/60 text-amber-200 border-amber-700/60",
  missable: "bg-orange-950/60 text-orange-200 border-orange-600/60",
};

export const IMPORTANCE_LABELS: Record<Importance, string> = {
  core: "Core",
  "very-important": "Very Important",
  important: "Important",
  medium: "Medium",
  low: "Low",
  filler: "Filler",
};

export const IMPORTANCE_STYLES: Record<Importance, string> = {
  core: "bg-indigo-500/20 text-indigo-100 border-indigo-400/50",
  "very-important": "bg-blue-500/15 text-blue-200 border-blue-400/40",
  important: "bg-cyan-500/15 text-cyan-200 border-cyan-400/35",
  medium: "bg-slate-800 text-slate-200 border-slate-600",
  low: "bg-slate-900 text-slate-400 border-slate-700",
  filler: "bg-slate-950 text-slate-500 border-slate-800",
};

export const REGION_LABELS: Record<Region, string> = {
  mondstadt: "Mondstadt",
  liyue: "Liyue",
  inazuma: "Inazuma",
  sumeru: "Sumeru",
  fontaine: "Fontaine",
  natlan: "Natlan",
  "nod-krai": "Nod-Krai",
  "cross-region": "Cross-Region",
};

export const REGION_ACCENTS: Record<Region, string> = {
  mondstadt: "text-teal-300",
  liyue: "text-amber-300",
  inazuma: "text-violet-300",
  sumeru: "text-lime-300",
  fontaine: "text-sky-300",
  natlan: "text-orange-300",
  "nod-krai": "text-indigo-200",
  "cross-region": "text-slate-300",
};

export const ALL_QUEST_TYPES: QuestType[] = ["archon", "story", "hangout", "world", "event"];
export const ALL_AVAILABILITIES: Availability[] = [
  "permanent",
  "limited-event",
  "time-gated",
  "integrated-in-aq",
  "missable",
];
export const ALL_IMPORTANCES: Importance[] = [
  "core",
  "very-important",
  "important",
  "medium",
  "low",
  "filler",
];
export const ALL_REGIONS: Region[] = [
  "mondstadt",
  "liyue",
  "inazuma",
  "sumeru",
  "fontaine",
  "natlan",
  "nod-krai",
  "cross-region",
];
