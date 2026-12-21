import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Download,
  Sparkles,
} from "lucide-react";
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

  const activeFilters = hasActiveFilters(filters);

  const filteredEntries = useMemo(
    () => filterEntries(allEntries, filters, completedIds),
    [filters, completedIds],
  );

  const eraGroups = useMemo(
    () => groupEntriesByEraAndUpdate(filteredEntries, metadata, activeFilters),
    [filteredEntries, activeFilters],
  );

  const overallPercent =
    allEntries.length > 0 ? Math.round((completedIds.size / allEntries.length) * 100) : 0;

  function persist(next: Set<string>) {
    if (corruptRawPresent) {
      // Never silently overwrite unreadable raw storage until the user explicitly clears it.
      return;
    }
    const res = saveProgress(next);
    setStorageWarning(res.warning);
  }

  function handleToggleEntry(id: string) {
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
  }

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

  function toggleEra(eraId: string) {
    setCollapsedEras((prev) => {
      const next = new Set(prev);
      if (next.has(eraId)) next.delete(eraId);
      else next.add(eraId);
      return next;
    });
  }

  function toggleUpdate(updateId: string) {
    setCollapsedUpdates((prev) => {
      const next = new Set(prev);
      if (next.has(updateId)) next.delete(updateId);
      else next.add(updateId);
      return next;
    });
  }

  function handleExpandAll() {
    setCollapsedEras(new Set());
    setCollapsedUpdates(new Set());
  }

  function handleCollapseAllUpdates() {
    setCollapsedUpdates(new Set(metadata.updates.map((u) => u.id)));
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/15 text-amber-300">
              <Sparkles className="h-4.5 w-4.5" />
            </div>
            <div>
              <h1 className="text-base font-semibold leading-tight text-white sm:text-lg">
                Genshin Story Guide
              </h1>
              <p className="text-xs text-slate-400">
                Version 1.0 → 6.7 / Luna VIII (End of Nod-Krai)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="hidden items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-1.5 text-xs sm:flex">
              <span className="text-slate-400">Progress</span>
              <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-emerald-400 transition-all"
                  style={{ width: `${overallPercent}%` }}
                />
              </div>
              <strong className="text-emerald-300">
                {completedIds.size}/{allEntries.length}
              </strong>
            </div>

            {/* Clear segmented density toggle showing current mode unambiguously */}
            <div
              role="group"
              aria-label="View density"
              className="inline-flex rounded-xl border border-slate-700/80 bg-slate-900 p-0.5 text-xs font-medium"
            >
              <button
                type="button"
                aria-pressed={compact}
                onClick={() => setCompact(true)}
                className={`rounded-lg px-2.5 py-1.5 transition ${
                  compact ? "bg-slate-700 text-white" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Compact
              </button>
              <button
                type="button"
                aria-pressed={!compact}
                onClick={() => setCompact(false)}
                className={`rounded-lg px-2.5 py-1.5 transition ${
                  !compact ? "bg-slate-700 text-white" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Detailed
              </button>
            </div>

            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-500/15 px-3 py-2 text-xs font-medium text-amber-100 transition hover:bg-amber-500/25"
            >
              <Download className="h-3.5 w-3.5" />
              Backup
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-5 sm:px-6">
        {storageWarning && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-950/40 px-4 py-3 text-xs text-amber-100"
          >
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <span>{storageWarning}</span>
            </div>
            {corruptRawPresent && (
              <button
                type="button"
                onClick={handleClearCorrupt}
                className="shrink-0 rounded-lg border border-amber-400/50 bg-amber-500/20 px-2.5 py-1 font-medium text-amber-100 hover:bg-amber-500/30"
              >
                Clear raw data & save current
              </button>
            )}
          </div>
        )}

        <FilterBar
          metadata={metadata}
          filters={filters}
          onChange={setFilters}
          matchedCount={filteredEntries.length}
          totalCount={allEntries.length}
        />

        {/* Quick jump nav + Collapse/Expand all toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <nav aria-label="Jump to Era" className="flex flex-wrap gap-1.5">
            {eraGroups.map((eg) => (
              <a
                key={eg.era.id}
                href={`#era-${eg.era.id}`}
                className="rounded-lg border border-slate-800 bg-slate-900/60 px-2.5 py-1 text-xs text-slate-300 transition hover:border-indigo-400/50 hover:text-white"
              >
                {eg.era.id} <span className="text-slate-500">({eg.totalCount})</span>
              </a>
            ))}
          </nav>

          {eraGroups.length > 0 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleExpandAll}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900/60 px-2 py-1 text-[11px] text-slate-400 hover:border-slate-700 hover:text-slate-200"
              >
                <ChevronsUpDown className="h-3 w-3" />
                Expand all
              </button>
              <button
                type="button"
                onClick={handleCollapseAllUpdates}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900/60 px-2 py-1 text-[11px] text-slate-400 hover:border-slate-700 hover:text-slate-200"
              >
                <ChevronsDownUp className="h-3 w-3" />
                Collapse updates
              </button>
            </div>
          )}
        </div>

        {eraGroups.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-10 text-center">
            <p className="text-sm text-slate-300">No Story Entries match the current filters.</p>
            <button
              type="button"
              onClick={() => setFilters(EMPTY_FILTERS)}
              className="mt-3 rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 py-2 text-xs font-medium text-amber-100 hover:bg-amber-500/25"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {eraGroups.map((eraGroup) => {
              const eraCollapsed = collapsedEras.has(eraGroup.era.id);
              const doneInEra = eraGroup.updates.reduce(
                (sum, ug) => sum + ug.entries.filter((e) => completedIds.has(e.id)).length,
                0,
              );

              return (
                <section
                  key={eraGroup.era.id}
                  id={`era-${eraGroup.era.id}`}
                  className="scroll-mt-24 space-y-3"
                >
                  <button
                    type="button"
                    aria-expanded={!eraCollapsed}
                    onClick={() => toggleEra(eraGroup.era.id)}
                    className="flex w-full items-center justify-between gap-2 border-b border-slate-800 pb-2 text-left transition hover:border-slate-700"
                  >
                    <div className="flex items-center gap-2">
                      {eraCollapsed ? (
                        <ChevronRight className="h-5 w-5 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-5 w-5 text-slate-400" />
                      )}
                      <h2 className="text-lg font-bold tracking-tight text-white sm:text-xl">
                        {eraGroup.era.label}
                      </h2>
                    </div>
                    <span className="text-xs text-slate-400">
                      {doneInEra}/{eraGroup.totalCount} done
                    </span>
                  </button>

                  {!eraCollapsed && (
                    <>
                      {eraGroup.era.id === "6.x" && (
                        <p className="text-xs text-indigo-200/80">
                          Nod-Krai Importance badges marked{" "}
                          <span className="rounded bg-indigo-950/80 px-1 py-0.5 text-[10px] font-semibold uppercase text-indigo-200">
                            Proposed
                          </span>{" "}
                          are inferred (no spreadsheet colors for 6.x) and tracked in{" "}
                          <code>docs/source-conflicts.md</code>.
                        </p>
                      )}

                      <div className="space-y-2.5">
                        {eraGroup.updates.map((ug) => {
                          const isCollapsed = collapsedUpdates.has(ug.update.id);
                          const doneInUpdate = ug.entries.filter((e) =>
                            completedIds.has(e.id),
                          ).length;

                          return (
                            <div
                              key={ug.update.id}
                              className="rounded-2xl border border-slate-800/80 bg-slate-900/35"
                            >
                              <button
                                type="button"
                                aria-expanded={!isCollapsed}
                                onClick={() => toggleUpdate(ug.update.id)}
                                className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition hover:bg-slate-900/70"
                              >
                                <div className="flex items-center gap-2">
                                  {isCollapsed ? (
                                    <ChevronRight className="h-4 w-4 text-slate-400" />
                                  ) : (
                                    <ChevronDown className="h-4 w-4 text-slate-400" />
                                  )}
                                  <h3 className="text-sm font-semibold text-slate-100">
                                    Update {ug.update.label}
                                  </h3>
                                  {ug.update.chapterRef && (
                                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">
                                      {ug.update.chapterRef}
                                    </span>
                                  )}
                                </div>
                                <span className="text-xs text-slate-400">
                                  {doneInUpdate}/{ug.entries.length} done
                                </span>
                              </button>

                              {!isCollapsed && (
                                <div
                                  className={`border-t border-slate-800/70 ${
                                    compact ? "space-y-1 p-2" : "space-y-2 p-3"
                                  }`}
                                >
                                  {ug.entries.map((entry) => (
                                    <StoryEntryRow
                                      key={entry.id}
                                      entry={entry}
                                      completed={completedIds.has(entry.id)}
                                      compact={compact}
                                      onToggle={handleToggleEntry}
                                    />
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}
                </section>
              );
            })}
          </div>
        )}

        <footer className="border-t border-slate-800/80 py-6 text-center text-xs text-slate-500">
          Community story order compiled from the Genshin Impact Story Guide (1.0 – 6.7 / Luna
          VIII). Conflicts and proposed Nod-Krai ratings are tracked in{" "}
          <code>docs/source-conflicts.md</code>.
        </footer>
      </main>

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
