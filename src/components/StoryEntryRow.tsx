import { memo } from "react";
import { AlertTriangle, ArrowUpRight, ChevronDown } from "lucide-react";
import { safeHttpUrl } from "../lib/urls";
import {
  AVAILABILITY_LABELS,
  IMPORTANCE_LABELS,
  QUEST_TYPE_LABELS,
  REGION_LABELS,
} from "../lib/presentation";
import type { StoryEntry } from "../types/story";
export const StoryEntryRow = memo(function StoryEntryRow({
  entry,
  compact,
  completed,
  expanded,
  onToggle,
  onExpand,
}: {
  entry: StoryEntry;
  compact: boolean;
  completed: boolean;
  expanded: boolean;
  onToggle: (id: string) => void;
  onExpand: (id: string) => void;
}) {
  const availability =
    entry.availability === "permanent" ? "" : AVAILABILITY_LABELS[entry.availability];
  return (
    <li className="entry" data-completed={completed}>
      <div className="entry-line">
        <label className="completion-toggle">
          <input
            type="checkbox"
            checked={completed}
            onChange={() => onToggle(entry.id)}
            aria-label={`Complete ${entry.title}`}
          />
        </label>
        <button
          className="entry-summary"
          aria-expanded={expanded}
          aria-controls={expanded ? `detail-${entry.id}` : undefined}
          onClick={() => onExpand(entry.id)}
        >
          <span className="entry-title" title={entry.title}>
            {compact && <small>#{entry.order} </small>}
            {entry.title}
          </span>
          <span className="entry-type">{QUEST_TYPE_LABELS[entry.type]}</span>
          <span className="entry-importance" data-importance={entry.importance}>
            {IMPORTANCE_LABELS[entry.importance]}
            {entry.importanceSource === "inferred" && <small> · Proposed</small>}
          </span>
          <span className="entry-availability">{availability}</span>
          <ChevronDown className="entry-chevron" size={17} aria-hidden="true" />
        </button>
        {compact && entry.conflictSummary && (
          <span className="compact-action" title={entry.conflictSummary}>
            <AlertTriangle size={15} aria-label="Source conflict" />
          </span>
        )}
      </div>
      {expanded && (
        <div className="entry-detail" id={`detail-${entry.id}`}>
          <p className="entry-context">
            #{entry.order} · {REGION_LABELS[entry.region]} · Update {entry.updateLabel}
            {entry.character ? ` · ${entry.character}` : ""}
            {entry.subtype ? ` · ${entry.subtype}` : ""}
          </p>
          {entry.notes && <p>{entry.notes}</p>}
          {entry.placementNote && <p>{entry.placementNote}</p>}
          {entry.conflictSummary && (
            <p>
              <strong>Source conflict</strong> · {entry.conflictSummary}
            </p>
          )}
          {entry.videoLinks?.map((link) => {
            const href = safeHttpUrl(link.url);
            if (!href) return null;
            return (
              <a key={`${href}${link.label}`} href={href} target="_blank" rel="noreferrer">
                {link.label} <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            );
          })}
        </div>
      )}
    </li>
  );
});
