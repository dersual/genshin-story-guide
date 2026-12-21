import { AlertTriangle, ArrowUpRight, ChevronDown, Play } from "lucide-react";
import { safeHttpUrl } from "../lib/urls";
import {
  AVAILABILITY_LABELS,
  IMPORTANCE_LABELS,
  QUEST_TYPE_LABELS,
  REGION_LABELS,
} from "../lib/presentation";
import type { StoryEntry } from "../types/story";
export function StoryEntryRow({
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
  onToggle: () => void;
  onExpand: () => void;
}) {
  const availability =
    entry.availability === "permanent" ? "" : AVAILABILITY_LABELS[entry.availability];
  const videoLinks = entry.videoLinks?.flatMap((link) => {
    const href = safeHttpUrl(link.url);
    return href ? [{ label: link.label, href }] : [];
  });
  return (
    <li className="entry" data-completed={completed}>
      <div className="entry-line">
        <label className="completion-toggle">
          <input
            type="checkbox"
            checked={completed}
            onChange={onToggle}
            aria-label={`Complete ${entry.title}`}
          />
        </label>
        <button
          className="entry-summary"
          aria-expanded={expanded}
          aria-controls={expanded ? `detail-${entry.id}` : undefined}
          onClick={onExpand}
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
        {compact && videoLinks?.[0] && (
          <a
            className="compact-action"
            href={videoLinks[0].href}
            target="_blank"
            rel="noreferrer"
            aria-label={`Watch video for ${entry.title}`}
          >
            <Play size={16} />
          </a>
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
          {videoLinks?.map((link) => (
            <a key={`${link.href}${link.label}`} href={link.href} target="_blank" rel="noreferrer">
              {link.label} <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          ))}
        </div>
      )}
    </li>
  );
}
