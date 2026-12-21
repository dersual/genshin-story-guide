import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Download,
  LayoutList,
  Rows3,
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
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [compact, setCompact] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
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
    setCompletedIds(next);
    const res = saveProgress(next);
    setStorageWarning(res.warning);
  }

  function handleToggleEntry(id: string) {
    const next = new Set(completedIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    persist(next);
  }

  function handleApplyImport(ids: readonly string[], mode: ImportMode) {
    const next = applyProgressImport(completedIds, ids, mode);
    persist(next);
  }

  function toggleUpdateCollapse(updateId: string) {
    setCollapsedUpdates((prev) => {
      const next = new Set(prev);
      if (next.has(updateId)) {
        next.delete(updateId);
      } else {
        next.add(updateId);
      }
      return next;
    });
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

            <button
              type="button"
              onClick={() => setCompact((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-slate-500 hover:text-white"
              title="Toggle compact or detailed rows"
            >
              {compact ? <LayoutList className="h-3.5 w-3.5" /> : <Rows3 className="h-3.5 w-3.5" />}
              {compact ? "Detailed" : "Compact"}
            </button>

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

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        {storageWarning && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-950/40 px-4 py-3 text-xs text-amber-100"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <span>{storageWarning}</span>
          </div>
        )}

        <FilterBar
          metadata={metadata}
          filters={filters}
          onChange={setFilters}
          matchedCount={filteredEntries.length}
          totalCount={allEntries.length}
        />

        {/* Quick Era anchors */}
        <nav aria-label="Jump to Era" className="flex flex-wrap gap-2">
          {eraGroups.map((eg) => (
            <a
              key={eg.era.id}
              href={`#era-${eg.era.id}`}
              className="rounded-lg border border-slate-800 bg-slate-900/60 px-2.5 py-1 text-xs text-slate-300 transition hover:border-indigo-400/50 hover:text-white"
            >
              {eg.era.label} <span className="text-slate-500">({eg.totalCount})</span>
            </a>
          ))}
        </nav>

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
          <div className="space-y-8">
            {eraGroups.map((eraGroup) => (
              <section
                key={eraGroup.era.id}
                id={`era-${eraGroup.era.id}`}
                className="scroll-mt-24 space-y-4"
              >
                <div className="border-b border-slate-800 pb-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="text-xl font-bold tracking-tight text-white">
                      {eraGroup.era.label}
                    </h2>
                    <span className="text-xs text-slate-400">
                      {eraGroup.era.regionSummary} • {eraGroup.totalCount} entries
                    </span>
                  </div>
                  {eraGroup.era.id === "6.x" && (
                    <p className="mt-1 text-xs text-indigo-200/80">
                      * Nod-Krai Importance ratings are proposed (no spreadsheet color legend for
                      6.x) and listed in <code>docs/source-conflicts.md</code> for review.
                    </p>
                  )}
                </div>

                <div className="space-y-3">
                  {eraGroup.updates.map((ug) => {
                    const isCollapsed = collapsedUpdates.has(ug.update.id);
                    const doneInUpdate = ug.entries.filter((e) => completedIds.has(e.id)).length;

                    return (
                      <div
                        key={ug.update.id}
                        className="rounded-2xl border border-slate-800/80 bg-slate-900/35"
                      >
                        <button
                          type="button"
                          onClick={() => toggleUpdateCollapse(ug.update.id)}
                          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-slate-900/70"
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
                          <div className="space-y-2 border-t border-slate-800/70 p-3">
                            {ug.entries.length === 0 ? (
                              <p className="px-2 py-1 text-xs text-slate-500">
                                No standalone quests listed in this update.
                              </p>
                            ) : (
                              ug.entries.map((entry) => (
                                <StoryEntryRow
                                  key={entry.id}
                                  entry={entry}
                                  completed={completedIds.has(entry.id)}
                                  compact={compact}
                                  onToggle={handleToggleEntry}
                                />
                              ))
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}

        <footer className="border-t border-slate-800/80 py-6 text-center text-xs text-slate-500">
          Community story order compiled from the Genshin Impact Story Guide (1.0 – 6.7 / Luna
          VIII). Source disagreements and inferred Nod-Krai ratings are tracked in{" "}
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
