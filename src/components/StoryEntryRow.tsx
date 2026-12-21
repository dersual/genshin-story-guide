import { AlertTriangle, Check, ExternalLink, Info, Play } from "lucide-react";
import type { StoryEntry } from "../types/story";
import { safeHttpUrl } from "../lib/urls";
import {
  AVAILABILITY_LABELS,
  AVAILABILITY_STYLES,
  IMPORTANCE_LABELS,
  IMPORTANCE_STYLES,
  QUEST_TYPE_LABELS,
  QUEST_TYPE_SHORT,
  QUEST_TYPE_STYLES,
  REGION_ACCENTS,
  REGION_LABELS,
} from "../lib/presentation";

interface StoryEntryRowProps {
  entry: StoryEntry;
  completed: boolean;
  compact: boolean;
  onToggle: (id: string) => void;
}

export function StoryEntryRow({ entry, completed, compact, onToggle }: StoryEntryRowProps) {
  const safeLinks = (entry.videoLinks ?? [])
    .map((vl) => {
      const href = safeHttpUrl(vl.url);
      return href ? { ...vl, href } : null;
    })
    .filter((v): v is NonNullable<typeof v> => v !== null);

  // Compact mode: true single-line scannable checklist row (~36px high)
  if (compact) {
    const firstLink = safeLinks[0];
    return (
      <article
        className={`flex items-center gap-2.5 rounded-lg border px-2.5 py-1.5 transition ${
          completed
            ? "border-slate-800/40 bg-slate-950/30 opacity-60"
            : "border-slate-800/70 bg-slate-900/50 hover:border-slate-700"
        }`}
      >
        <button
          type="button"
          role="checkbox"
          aria-checked={completed}
          aria-label={`Mark "${entry.title}" as ${completed ? "incomplete" : "complete"}`}
          onClick={() => onToggle(entry.id)}
          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
            completed
              ? "border-emerald-400 bg-emerald-500 text-slate-950"
              : "border-slate-600 bg-slate-950 text-transparent hover:border-amber-400"
          }`}
        >
          <Check className="h-3 w-3 stroke-[3]" />
        </button>

        <span className="w-8 shrink-0 font-mono text-[11px] text-slate-500">
          {String(entry.order).padStart(3, "0")}
        </span>

        <span
          title={QUEST_TYPE_LABELS[entry.type]}
          className={`w-7 shrink-0 rounded border py-0.5 text-center text-[10px] font-semibold ${QUEST_TYPE_STYLES[entry.type]}`}
        >
          {QUEST_TYPE_SHORT[entry.type]}
        </span>

        <span
          className={`min-w-0 flex-1 truncate text-[13px] ${
            completed ? "text-slate-400 line-through" : "text-slate-100"
          }`}
        >
          {entry.title}
        </span>

        {entry.availability === "limited-event" && (
          <span className="hidden shrink-0 rounded bg-rose-950/70 px-1.5 py-0.5 text-[10px] text-rose-300 sm:inline">
            Limited
          </span>
        )}
        {entry.conflictSummary && (
          <span title={entry.conflictSummary} className="shrink-0 text-orange-300">
            <AlertTriangle className="h-3.5 w-3.5" />
          </span>
        )}
        {firstLink && (
          <a
            href={firstLink.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Watch video for ${entry.title}`}
            className="shrink-0 rounded p-0.5 text-sky-400 hover:bg-slate-800 hover:text-sky-200"
          >
            <Play className="h-3.5 w-3.5" />
          </a>
        )}
        <span
          className={`hidden w-20 shrink-0 text-right text-[11px] font-medium md:inline ${REGION_ACCENTS[entry.region]}`}
        >
          {REGION_LABELS[entry.region]}
        </span>
      </article>
    );
  }

  // Detailed mode: full card with metadata badges, notes, conflict alerts, and video links
  return (
    <article
      className={`rounded-xl border p-3.5 transition ${
        completed
          ? "border-slate-800/60 bg-slate-950/40 opacity-70"
          : "border-slate-800/90 bg-slate-900/65 hover:border-slate-700"
      }`}
    >
      <div className="flex items-start gap-3">
        <button
          type="button"
          role="checkbox"
          aria-checked={completed}
          aria-label={`Mark "${entry.title}" as ${completed ? "incomplete" : "complete"}`}
          onClick={() => onToggle(entry.id)}
          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
            completed
              ? "border-emerald-400 bg-emerald-500 text-slate-950"
              : "border-slate-600 bg-slate-950 text-transparent hover:border-amber-400"
          }`}
        >
          <Check className="h-3.5 w-3.5 stroke-[3]" />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h4
              className={`text-[15px] font-medium leading-snug ${
                completed ? "text-slate-400 line-through" : "text-slate-100"
              }`}
            >
              <span className="mr-2 font-mono text-xs text-slate-500">
                #{String(entry.order).padStart(3, "0")}
              </span>
              {entry.title}
            </h4>
            <span className={`text-[11px] font-medium ${REGION_ACCENTS[entry.region]}`}>
              {REGION_LABELS[entry.region]}
            </span>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[11px] font-medium ${QUEST_TYPE_STYLES[entry.type]}`}
            >
              {QUEST_TYPE_LABELS[entry.type]}
            </span>

            {entry.subtype && (
              <span className="inline-flex items-center rounded-md border border-slate-700/80 bg-slate-800/70 px-1.5 py-0.5 text-[11px] text-slate-200">
                {entry.subtype}
              </span>
            )}

            {entry.availability !== "permanent" && (
              <span
                className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[11px] font-medium ${AVAILABILITY_STYLES[entry.availability]}`}
              >
                {AVAILABILITY_LABELS[entry.availability]}
              </span>
            )}

            <span
              className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] ${IMPORTANCE_STYLES[entry.importance]}`}
            >
              {IMPORTANCE_LABELS[entry.importance]}
              {entry.importanceSource === "inferred" && (
                <span className="rounded bg-indigo-950/80 px-1 text-[9px] font-semibold uppercase tracking-wide text-indigo-200">
                  Proposed
                </span>
              )}
            </span>

            {entry.character && (
              <span className="text-[11px] text-slate-400">• {entry.character}</span>
            )}
          </div>

          {(entry.notes ||
            entry.placementNote ||
            entry.conflictSummary ||
            safeLinks.length > 0) && (
            <div className="mt-2.5 space-y-1.5 text-xs text-slate-300">
              {entry.notes && <p className="leading-relaxed text-slate-300/90">{entry.notes}</p>}

              {entry.placementNote && (
                <p className="flex items-start gap-1.5 rounded-lg border border-amber-500/25 bg-amber-950/30 px-2.5 py-1.5 text-amber-200">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{entry.placementNote}</span>
                </p>
              )}

              {entry.conflictSummary && (
                <p className="flex items-start gap-1.5 rounded-lg border border-orange-500/30 bg-orange-950/30 px-2.5 py-1.5 text-orange-200">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{entry.conflictSummary}</span>
                </p>
              )}

              {safeLinks.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-0.5">
                  {safeLinks.map((vl) => (
                    <a
                      key={vl.href}
                      href={vl.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950/80 px-2.5 py-1 text-[11px] font-medium text-sky-300 transition hover:border-sky-400/60 hover:text-sky-200"
                    >
                      <ExternalLink className="h-3 w-3" />
                      {vl.label}
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
