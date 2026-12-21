import { useCallback, useMemo, useState, useEffect, type ReactNode } from "react";
import { AlertTriangle, ChevronDown, Compass, ArrowUp } from "lucide-react";
import metadataJson from "./data/metadata.json";
import entriesJson from "./data/story-entries.json";
import type { Metadata, StoryEntry } from "./types/story";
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
import { StoryEntryRow } from "./components/StoryEntryRow";
import { ProgressModal } from "./components/ProgressModal";

const metadata = metadataJson as Metadata;
const allEntries = entriesJson as StoryEntry[];
const validEntryIds = new Set(allEntries.map((e) => e.id));

function ToggleButton({
  open,
  onClick,
  children,
}: {
  open: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button className="section-toggle" aria-expanded={open} onClick={onClick}>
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
  const [modalOpen, setModalOpen] = useState(false);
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
      groupEntriesByEraAndUpdate(filteredEntries, metadata, activeFilters).map((group) => {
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

  const handleToggleEntry = useCallback(
    (id: string) => {
      setCompletedIds((prev) => {
        const next = new Set(prev);
        if (next.has(id)) {
          next.delete(id);
        } else {
          next.add(id);
        }
        persist(next);
        return next;
      });
    },
    [persist],
  );

  const handleExpandEntry = useCallback((id: string) => {
    setExpandedEntries((previous) => toggleInSet(previous, id));
  }, []);

  function handleApplyImport(ids: readonly string[], mode: ImportMode) {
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
    setFilters(next);
    setCollapsedEras(new Set());
    setCollapsedUpdates(new Set());
  }

  function jump(id: string, era: string) {
    if (collapsedEras.has(era)) setCollapsedEras((previous) => toggleInSet(previous, era));
    requestAnimationFrame(() => {
      const heading = document.getElementById(id);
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
      metadata={metadata}
    />
  );
  const visibleUpdateIds = eraGroups
    .filter(({ era }) => !collapsedEras.has(era.id))
    .flatMap(({ updates }) => updates.map(({ update }) => update.id));
  const navigation = (
    <nav className="era-navigation" aria-label="Jump to Era">
      {eraGroups.map(({ era }) => (
        <div className="era-nav-item" data-era={era.order} key={era.id}>
          <button className="era-link" onClick={() => jump("era-" + era.id, era.id)}>
            <span className="era-version">{era.id}</span>
            <span>{era.label.split(" — ")[1]?.split(" (")[0] ?? era.regionSummary}</span>
          </button>
        </div>
      ))}
    </nav>
  );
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
                open={open}
                onClick={() => setCollapsedEras((previous) => toggleInSet(previous, era.id))}
              >
                <span className="era-heading-title">
                  <span className="era-heading-version">{era.id}</span>{" "}
                  {era.label.split(" — ")[1] ?? era.regionSummary}
                </span>
                <span className="section-count">
                  {done}/{totalCount} done
                </span>
              </ToggleButton>
            </h2>
            {open && era.id === "6.x" && (
              <p className="rating-note">
                Nod-Krai Importance ratings marked “Proposed” are inferred from the story guide.
              </p>
            )}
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
      <h2>No matching Story Entries</h2>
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
            <button onClick={() => setModalOpen(true)}>Backup</button>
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

        {navigation}
        {filtersPanel}
        {sectionActions}
        <div id="timeline-start" tabIndex={-1}>
          {timeline}
        </div>
        <footer className="border-t border-slate-800/80 py-6 text-center text-xs text-slate-500">
          Community story order compiled from the Genshin Impact Story Guide (1.0 – 6.7 / Luna
          VIII). Conflicts and proposed Nod-Krai ratings are tracked in{" "}
          <code>docs/source-conflicts.md</code>.
        </footer>
      </main>
      <BackToTop />{" "}
      <ProgressModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        completedIds={completedIds}
        validIds={validEntryIds}
        onApplyImport={handleApplyImport}
      />
    </div>
  );
}
export default App;
