import { useState } from "react";
import { Filter, RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import type { Metadata } from "../types/story";
import {
  EMPTY_FILTERS,
  hasActiveFilters,
  selectEras,
  type FilterState,
  type ProgressFilter,
} from "../lib/filters";
import {
  ALL_AVAILABILITIES,
  ALL_IMPORTANCES,
  ALL_QUEST_TYPES,
  ALL_REGIONS,
  AVAILABILITY_LABELS,
  IMPORTANCE_LABELS,
  QUEST_TYPE_LABELS,
  REGION_LABELS,
} from "../lib/presentation";

interface FilterBarProps {
  metadata: Metadata;
  filters: FilterState;
  onChange: (next: FilterState) => void;
  matchedCount: number;
  totalCount: number;
}

function toggleValue<T extends string>(list: readonly T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

export function FilterBar({
  metadata,
  filters,
  onChange,
  matchedCount,
  totalCount,
}: FilterBarProps) {
  const [expanded, setExpanded] = useState(false);
  const active = hasActiveFilters(filters);

  const visibleUpdates =
    filters.eras.length > 0
      ? metadata.updates.filter((u) => filters.eras.includes(u.era))
      : metadata.updates;

  const secondaryCount =
    filters.updates.length +
    filters.regions.length +
    filters.availabilities.length +
    filters.importances.length +
    (filters.progress !== "all" ? 1 : 0);

  return (
    <section
      aria-label="Filters"
      className="rounded-2xl border border-slate-800/90 bg-slate-900/70 p-4 backdrop-blur"
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={filters.search}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            placeholder="Search quest title, character, note, or patch (e.g. Luna I, Furina, Aranyaka)..."
            className="w-full rounded-xl border border-slate-700/80 bg-slate-950/90 py-2 pl-9 pr-9 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400/70 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
          />
          {filters.search && (
            <button
              type="button"
              onClick={() => onChange({ ...filters, search: "" })}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
              expanded || secondaryCount > 0
                ? "border-amber-400/50 bg-amber-500/15 text-amber-200"
                : "border-slate-700/80 bg-slate-950/70 text-slate-300 hover:border-slate-600 hover:text-white"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            More filters{secondaryCount > 0 ? ` (${secondaryCount})` : ""}
          </button>

          {active && (
            <button
              type="button"
              onClick={() => onChange(EMPTY_FILTERS)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-slate-500 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}

          <span className="ml-auto text-xs text-slate-400 md:ml-1">
            Showing <strong className="text-slate-100">{matchedCount}</strong> / {totalCount}
          </span>
        </div>
      </div>

      {/* Primary quick rows: Era + Quest Type */}
      <div className="mt-3 flex flex-col gap-2.5 border-t border-slate-800/80 pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <Filter className="h-3 w-3" /> Era
          </span>
          {metadata.eras.map((era) => {
            const selected = filters.eras.includes(era.id);
            return (
              <button
                key={era.id}
                type="button"
                onClick={() =>
                  onChange(selectEras(filters, toggleValue(filters.eras, era.id), metadata))
                }
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                  selected
                    ? "border-indigo-400/60 bg-indigo-500/20 text-indigo-100"
                    : "border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700 hover:text-white"
                }`}
              >
                {era.id}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Type
          </span>
          {ALL_QUEST_TYPES.map((qt) => {
            const selected = filters.types.includes(qt);
            return (
              <button
                key={qt}
                type="button"
                onClick={() => onChange({ ...filters, types: toggleValue(filters.types, qt) })}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                  selected
                    ? "border-amber-400/60 bg-amber-500/20 text-amber-100"
                    : "border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700 hover:text-white"
                }`}
              >
                {QUEST_TYPE_LABELS[qt]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Expanded secondary facets */}
      {expanded && (
        <div className="mt-3 space-y-3 border-t border-slate-800/80 pt-3">
          <div>
            <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Update / Patch {filters.eras.length > 0 ? `(within ${filters.eras.join(", ")})` : ""}
            </div>
            <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto pr-1">
              {visibleUpdates.map((upd) => {
                const selected = filters.updates.includes(upd.id);
                return (
                  <button
                    key={upd.id}
                    type="button"
                    onClick={() =>
                      onChange({ ...filters, updates: toggleValue(filters.updates, upd.id) })
                    }
                    className={`rounded-md border px-2 py-0.5 text-xs transition ${
                      selected
                        ? "border-indigo-400/60 bg-indigo-500/25 text-indigo-100"
                        : "border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700"
                    }`}
                  >
                    {upd.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Region
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ALL_REGIONS.map((reg) => {
                  const selected = filters.regions.includes(reg);
                  return (
                    <button
                      key={reg}
                      type="button"
                      onClick={() =>
                        onChange({ ...filters, regions: toggleValue(filters.regions, reg) })
                      }
                      className={`rounded-md border px-2 py-0.5 text-xs transition ${
                        selected
                          ? "border-sky-400/60 bg-sky-500/20 text-sky-100"
                          : "border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700"
                      }`}
                    >
                      {REGION_LABELS[reg]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Availability
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ALL_AVAILABILITIES.map((av) => {
                  const selected = filters.availabilities.includes(av);
                  return (
                    <button
                      key={av}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...filters,
                          availabilities: toggleValue(filters.availabilities, av),
                        })
                      }
                      className={`rounded-md border px-2 py-0.5 text-xs transition ${
                        selected
                          ? "border-rose-400/60 bg-rose-500/20 text-rose-100"
                          : "border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700"
                      }`}
                    >
                      {AVAILABILITY_LABELS[av]}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Importance
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ALL_IMPORTANCES.map((imp) => {
                  const selected = filters.importances.includes(imp);
                  return (
                    <button
                      key={imp}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...filters,
                          importances: toggleValue(filters.importances, imp),
                        })
                      }
                      className={`rounded-md border px-2 py-0.5 text-xs transition ${
                        selected
                          ? "border-cyan-400/60 bg-cyan-500/20 text-cyan-100"
                          : "border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700"
                      }`}
                    >
                      {IMPORTANCE_LABELS[imp]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Progress
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(["all", "remaining", "completed"] as ProgressFilter[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onChange({ ...filters, progress: mode })}
                    className={`rounded-md border px-2.5 py-0.5 text-xs capitalize transition ${
                      filters.progress === mode
                        ? "border-emerald-400/60 bg-emerald-500/20 text-emerald-100"
                        : "border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700"
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
