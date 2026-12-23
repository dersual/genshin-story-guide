import { useCallback, useMemo, useRef, useState, useEffect, type ReactNode } from "react";
import { AlertTriangle, ChevronDown, Compass, ArrowUp, X } from "lucide-react";
import { readTimeline } from "./lib/timeline";
import entriesJson from "./data/story-entries.json";
import {
  EMPTY_FILTERS,
  filterEntries,
  groupEntriesByEraAndUpdate,
  hasActiveFilters,
  type FilterState,
} from "./lib/filters";
import {
  applyProgressImport,
  clearCorruptProgress,
  loadProgress,
  saveProgress,
  type ImportMode,
} from "./lib/progress";
import { FilterBar } from "./components/FilterBar";
import { EraNavigation } from "./components/EraNavigation";
import { StoryEntryRow } from "./components/StoryEntryRow";
import { ProgressModal } from "./components/ProgressModal";
import type { StoryEntry } from "./types/story";

const { timelineIndex, entries: allEntries } = readTimeline(entriesJson);
const validEntryIds = new Set(allEntries.map((e) => e.id));

/**
 * Restore keyboard focus after a checkmark changes the filtered list.
 *
 * @param id - The target element's ID. If it is missing, focus the start of the timeline.
 */
function focusTimeline(id: string) {
  const target = document.getElementById(id) ?? document.getElementById("timeline-start");
  target?.focus({ preventScroll: true });
  (target?.closest(".entry") ?? target)?.scrollIntoView({ block: "nearest" });
}

function ToggleButton({
  id,
  open,
  onClick,
  children,
}: {
  id: string;
  open: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button id={id} className="section-toggle" aria-expanded={open} onClick={onClick}>
      {children}
      <ChevronDown size={17} aria-hidden="true" />
    </button>
  );
}

function toggleInSet(previous: Set<string>, key: string) {
  const next = new Set(previous);
  if (next.has(key)) next.delete(key);
  else next.add(key);
  return next;
}

function BulkToggle({
  label,
  ids,
  collapsed,
  onChange,
}: {
  label: "Eras" | "Updates";
  ids: string[];
  collapsed: Set<string>;
  onChange: (next: Set<string>) => void;
}) {
  const expand = ids.every((id) => collapsed.has(id));
  function toggle() {
    const next = new Set(collapsed);
    for (const id of ids) {
      if (expand) next.delete(id);
      else next.add(id);
    }
    onChange(next);
  }
  return (
    <button type="button" aria-controls="timeline-start" disabled={!ids.length} onClick={toggle}>
      {expand ? "Expand" : "Collapse"} {label}
    </button>
  );
}

function BackToTop() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const header = document.getElementById("field-guide-top");
    if (!header) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(!entry?.isIntersecting));
    observer.observe(header);
    return () => observer.disconnect();
  }, []);
  if (!visible) return null;
  return (
    <button
      className="back-to-top"
      type="button"
      aria-label="Back to top"
      onClick={() => {
        document.getElementById("field-guide-top")?.focus({ preventScroll: true });
        window.scrollTo(0, 0);
      }}
    >
      <ArrowUp size={17} aria-hidden="true" /> Top
    </button>
  );
}

export function App() {
  const [initialLoad] = useState(() => loadProgress(validEntryIds));
  const [completedIds, setCompletedIds] = useState<Set<string>>(initialLoad.completedIds);
  const [storageWarning, setStorageWarning] = useState<string | null>(initialLoad.warning);
  const [corruptRawPresent, setCorruptRawPresent] = useState<boolean>(
    initialLoad.corruptRawPresent,
  );
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [compact, setCompact] = useState(false);
  const [lastCheckoff, setLastCheckoff] = useState<{
    entry: StoryEntry;
    checked: boolean;
    nextFocusId: string;
  } | null>(null);
  const pendingFocus = useRef<string | null>(null);
  const [collapsedEras, setCollapsedEras] = useState<Set<string>>(() => new Set());
  const [collapsedUpdates, setCollapsedUpdates] = useState<Set<string>>(() => new Set());

  const [expandedEntries, setExpandedEntries] = useState(new Set<string>());
  const activeFilters = hasActiveFilters(filters);

  const filteredEntries = useMemo(
    () => filterEntries(allEntries, filters, completedIds),
    [filters, completedIds],
  );

  const eraGroups = useMemo(
    () =>
      groupEntriesByEraAndUpdate(filteredEntries, timelineIndex, activeFilters).map((group) => {
        const updates = group.updates.map((update) => ({
          ...update,
          done: update.entries.reduce(
            (count, entry) => count + Number(completedIds.has(entry.id)),
            0,
          ),
        }));
        return { ...group, updates, done: updates.reduce((sum, update) => sum + update.done, 0) };
      }),
    [filteredEntries, activeFilters, completedIds],
  );
  const visibleEras = useMemo(() => eraGroups.map(({ era }) => era), [eraGroups]);

  useEffect(() => {
    if (!pendingFocus.current) return;
    const id = pendingFocus.current;
    pendingFocus.current = null;
    focusTimeline(id);
  }, [completedIds]);

  const persist = useCallback(
    (next: Set<string>) => {
      if (corruptRawPresent) {
        // Never silently overwrite unreadable raw storage until the user explicitly clears it.
        return;
      }
      const res = saveProgress(next);
      setStorageWarning(res.warning);
    },
    [corruptRawPresent],
  );

  const setEntryCompleted = useCallback(
    (id: string, checked: boolean) => {
      setCompletedIds((prev) => {
        const next = new Set(prev);
        if (checked) next.add(id);
        else next.delete(id);
        persist(next);
        return next;
      });
    },
    [persist],
  );

  const handleToggleEntry = useCallback(
    (entry: StoryEntry, input: HTMLInputElement) => {
      const checked = input.checked;
      const leavesResults =
        (filters.progress === "remaining" && checked) ||
        (filters.progress === "completed" && !checked);
      if (leavesResults) {
        const targets = [
          ...document.querySelectorAll<HTMLElement>(
            '.completion-toggle input, .section-toggle[aria-expanded="false"]',
          ),
        ];
        const index = targets.indexOf(input);
        const neighbors = [...targets.slice(index + 1), ...targets.slice(0, index).reverse()];
        const nextTarget =
          neighbors.find((target) => target instanceof HTMLInputElement) ?? neighbors[0];
        const nextFocusId = nextTarget?.id ?? "no-matching-entries";
        pendingFocus.current = nextFocusId;
        setLastCheckoff({ entry, checked, nextFocusId });
      }
      setEntryCompleted(entry.id, checked);
    },
    [filters.progress, setEntryCompleted],
  );

  /**
   * Restore the previous checkmark and reopen its Era and Update if needed.
   * This lets keyboard focus return to the quest itself.
   */
  function undoCheckoff() {
    if (!lastCheckoff) return;
    const { entry, checked } = lastCheckoff;
    if (collapsedEras.has(entry.era)) setCollapsedEras(toggleInSet(collapsedEras, entry.era));
    if (collapsedUpdates.has(entry.update))
      setCollapsedUpdates(toggleInSet(collapsedUpdates, entry.update));
    pendingFocus.current = `completion-${entry.id}`;
    setEntryCompleted(entry.id, !checked);
    setLastCheckoff(null);
  }

  const handleExpandEntry = useCallback((id: string) => {
    setExpandedEntries((previous) => toggleInSet(previous, id));
  }, []);

  function handleApplyImport(ids: readonly string[], mode: ImportMode) {
    setLastCheckoff(null);
    setCompletedIds((prev) => {
      const next = applyProgressImport(prev, ids, mode);
      persist(next);
      return next;
    });
  }

  function handleClearCorrupt() {
    const res = clearCorruptProgress();
    if (!res.ok) {
      setStorageWarning(res.warning);
      return;
    }
    setCorruptRawPresent(false);
    setStorageWarning(null);
    saveProgress(completedIds);
  }

  function updateFilters(next: FilterState) {
    setLastCheckoff(null);
    setFilters(next);
    setCollapsedEras(new Set());
    setCollapsedUpdates(new Set());
  }

  function jump(era: string) {
    if (collapsedEras.has(era)) setCollapsedEras((previous) => toggleInSet(previous, era));
    requestAnimationFrame(() => {
      const heading = document.getElementById(`era-${era}`);
      heading?.focus({ preventScroll: true });
      heading?.scrollIntoView({ block: "start" });
    });
  }

  const progress = (
    <div className="progress">
      <progress value={completedIds.size} max={allEntries.length} aria-label="Overall completion" />
      <span>
        {completedIds.size}/{allEntries.length} done
      </span>
    </div>
  );
  const filtersPanel = (
    <FilterBar
      filters={filters}
      onChange={updateFilters}
      count={filteredEntries.length}
      timelineIndex={timelineIndex}
    />
  );
  const visibleUpdateIds = eraGroups
    .filter(({ era }) => !collapsedEras.has(era.id))
    .flatMap(({ updates }) => updates.map(({ update }) => update.id));
  const sectionActions = eraGroups.length > 0 && (
    <div className="section-actions">
      <BulkToggle
        label="Eras"
        ids={eraGroups.map(({ era }) => era.id)}
        collapsed={collapsedEras}
        onChange={setCollapsedEras}
      />
      <BulkToggle
        label="Updates"
        ids={visibleUpdateIds}
        collapsed={collapsedUpdates}
        onChange={setCollapsedUpdates}
      />
    </div>
  );
  const timeline = eraGroups.length ? (
    <div className="timeline">
      {eraGroups.map(({ era, updates, totalCount, done }) => {
        const open = !collapsedEras.has(era.id);
        return (
          <section
            className="era"
            id={`era-${era.id}`}
            key={era.id}
            tabIndex={-1}
            data-era={era.order}
          >
            <h2 className="era-heading">
              <ToggleButton
                id={`toggle-era-${era.id}`}
                open={open}
                onClick={() => setCollapsedEras((previous) => toggleInSet(previous, era.id))}
              >
                <span className="era-heading-title">
                  <span className="era-heading-version">{era.id}</span> {era.label}
                </span>
                <span className="section-count">
                  {done}/{totalCount} done
                </span>
              </ToggleButton>
            </h2>
            {open &&
              updates.map(({ update, entries: updateEntries, done: updateDone }) => {
                const updateOpen = !collapsedUpdates.has(update.id);
                return (
                  <section
                    className="update"
                    key={update.id}
                    id={`update-${update.id}`}
                    tabIndex={-1}
                  >
                    <h3 className="update-heading">
                      <ToggleButton
                        id={`toggle-update-${update.id}`}
                        open={updateOpen}
                        onClick={() =>
                          setCollapsedUpdates((previous) => toggleInSet(previous, update.id))
                        }
                      >
                        <span>
                          Update {update.label}
                          {update.chapterRef && <small>{update.chapterRef}</small>}
                        </span>
                        <span className="section-count">
                          {updateDone}/{updateEntries.length} done
                        </span>
                      </ToggleButton>
                    </h3>
                    {updateOpen && (
                      <ul className="entries">
                        {updateEntries.map((entry) => (
                          <StoryEntryRow
                            key={entry.id}
                            compact={compact}
                            entry={entry}
                            completed={completedIds.has(entry.id)}
                            expanded={expandedEntries.has(entry.id)}
                            onToggle={handleToggleEntry}
                            onExpand={handleExpandEntry}
                          />
                        ))}
                      </ul>
                    )}
                  </section>
                );
              })}
          </section>
        );
      })}
    </div>
  ) : (
    <div className="empty">
      <h2 id="no-matching-entries" tabIndex={-1}>
        No matching Story Entries
      </h2>
      <button onClick={() => updateFilters(EMPTY_FILTERS)}>Clear filters</button>
    </div>
  );

  return (
    <div className={"field-guide" + (compact ? " compact" : "")}>
      <a className="skip-link" href="#timeline-start">
        Skip to timeline
      </a>{" "}
      <header className="field-header" id="field-guide-top" tabIndex={-1}>
        <div className="shell field-header-inner">
          <Compass size={34} aria-hidden="true" />
          <h1>Genshin Story Guide</h1>
          <p>Follow the story from Mondstadt to Nod-Krai.</p>
          {progress}
          <div className="guide-tools" role="group" aria-label="Guide controls">
            <button aria-pressed={compact} onClick={() => setCompact(true)}>
              Compact
            </button>
            <button aria-pressed={!compact} onClick={() => setCompact(false)}>
              Detailed
            </button>
            <ProgressModal
              completedIds={completedIds}
              validIds={validEntryIds}
              onApplyImport={handleApplyImport}
            />
          </div>
        </div>
      </header>
      <main className="shell field-main">
        {storageWarning && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-50 px-4 py-3 text-xs text-amber-950"
          >
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-800" />
              <span>{storageWarning}</span>
            </div>
            {corruptRawPresent && (
              <button
                type="button"
                onClick={handleClearCorrupt}
                className="shrink-0 rounded-lg border border-amber-400/50 bg-amber-500/20 px-2.5 py-1 font-medium text-amber-950 hover:bg-amber-200"
              >
                Clear raw data & save current
              </button>
            )}
          </div>
        )}

        <EraNavigation eras={visibleEras} onJump={jump} />
        {filtersPanel}
        {sectionActions}
        <div id="timeline-start" tabIndex={-1}>
          {timeline}
        </div>
        <footer className="border-t border-slate-800/80 py-6 text-center text-xs text-slate-500">
          Story order based on the{" "}
          <a
            className="underline underline-offset-2"
            href="https://sites.google.com/view/genshin-impact-story-guide/home"
          >
            Genshin Impact Story Guide
          </a>{" "}
          ({timelineIndex.updates[0]?.label}–{timelineIndex.updates.at(-1)?.label}).
        </footer>
      </main>
      <BackToTop />
      <div className={lastCheckoff ? "completion-feedback" : "sr-only"}>
        <span role="status">
          {lastCheckoff && (lastCheckoff.checked ? "Marked complete" : "Marked incomplete")}
          {lastCheckoff && <span className="sr-only">: {lastCheckoff.entry.title}</span>}
        </span>
        {lastCheckoff && (
          <>
            <button type="button" onClick={undoCheckoff}>
              Undo
            </button>
            <button
              type="button"
              aria-label="Dismiss progress message"
              className="dismiss-checkoff"
              onClick={() => {
                focusTimeline(lastCheckoff.nextFocusId);
                setLastCheckoff(null);
              }}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
export default App;
