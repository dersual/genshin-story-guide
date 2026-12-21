import { AlertTriangle, Check, ExternalLink, Info } from "lucide-react";
import type { StoryEntry } from "../types/story";
import { safeHttpUrl } from "../lib/urls";
import {
  AVAILABILITY_LABELS,
  AVAILABILITY_STYLES,
  IMPORTANCE_LABELS,
  IMPORTANCE_STYLES,
  QUEST_TYPE_LABELS,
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

  return (
    <article
      className={`group rounded-xl border transition ${
        completed
          ? "border-slate-800/60 bg-slate-950/40 opacity-70"
          : "border-slate-800/90 bg-slate-900/60 hover:border-slate-700"
      } ${compact ? "px-3 py-2" : "p-3.5"}`}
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
              className={`font-medium leading-snug ${
                completed ? "text-slate-400 line-through" : "text-slate-100"
              } ${compact ? "text-sm" : "text-[15px]"}`}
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
              title={
                entry.importanceSource === "inferred"
                  ? "Proposed importance rating (6.x Nod-Krai has no spreadsheet color legend; editable in data/overrides.json)"
                  : "Importance rating from spreadsheet color legend"
              }
              className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[11px] ${IMPORTANCE_STYLES[entry.importance]}`}
            >
              {IMPORTANCE_LABELS[entry.importance]}
              {entry.importanceSource === "inferred" && (
                <span className="ml-1 text-[10px] opacity-75">*</span>
              )}
            </span>

            {entry.character && (
              <span className="text-[11px] text-slate-400">• {entry.character}</span>
            )}
          </div>

          {!compact && (entry.notes || entry.placementNote || entry.conflictSummary || safeLinks.length > 0) && (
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
