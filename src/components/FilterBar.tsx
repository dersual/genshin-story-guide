import { useState } from "react";
import { RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import type { Metadata } from "../types/story";
import {
  EMPTY_FILTERS,
  hasActiveFilters,
  selectEras,
  selectUpdates,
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

const PROGRESS_MODES = [
  "all",
  "remaining",
  "completed",
] as const satisfies readonly ProgressFilter[];

function toggleValue<T extends string>(list: readonly T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

interface ChipGroupProps<T extends string> {
  label: string;
  items: readonly T[];
  selected: readonly T[];
  getLabel: (item: T) => string;
  activeClass: string;
  onToggle: (item: T) => void;
  scroll?: boolean;
}

function ChipGroup<T extends string>({
  label,
  items,
  selected,
  getLabel,
  activeClass,
  onToggle,
  scroll,
}: ChipGroupProps<T>) {
  return (
    <div className="space-y-1.5">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
        {label}
      </div>
      <div className={`flex flex-wrap gap-1.5 ${scroll ? "max-h-24 overflow-y-auto pr-1" : ""}`}>
        {items.map((item) => {
          const isActive = selected.includes(item);
          return (
            <button
              key={item}
              type="button"
              aria-pressed={isActive}
              onClick={() => onToggle(item)}
              className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                isActive
                  ? activeClass
                  : "border-slate-800/90 bg-slate-950/70 text-slate-300 hover:border-slate-600 hover:text-white"
              }`}
            >
              {getLabel(item)}
            </button>
          );
        })}
      </div>
    </div>
  );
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
      className="rounded-2xl border border-slate-800/90 bg-slate-900/65 p-4"
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={filters.search}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            placeholder="Search quest title, character, note, or patch (e.g. Luna I, Furina, Aranyaka)..."
            className="w-full rounded-xl border border-slate-700/80 bg-slate-950 py-2 pl-9 pr-9 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400/70 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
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
            aria-expanded={expanded}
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
            <strong className="text-slate-100">{matchedCount}</strong> / {totalCount}
          </span>
        </div>
      </div>

      {/* Primary compact facet strip */}
      <div className="mt-3 grid gap-3 border-t border-slate-800/80 pt-3 md:grid-cols-2">
        <ChipGroup
          label="Era"
          items={metadata.eras.map((e) => e.id)}
          selected={filters.eras}
          getLabel={(id) => id}
          activeClass="border-indigo-400/60 bg-indigo-500/20 text-indigo-100"
          onToggle={(eraId) =>
            onChange(selectEras(filters, toggleValue(filters.eras, eraId), metadata))
          }
        />

        <ChipGroup
          label="Quest Type"
          items={ALL_QUEST_TYPES}
          selected={filters.types}
          getLabel={(qt) => QUEST_TYPE_LABELS[qt]}
          activeClass="border-amber-400/60 bg-amber-500/20 text-amber-100"
          onToggle={(qt) => onChange({ ...filters, types: toggleValue(filters.types, qt) })}
        />
      </div>

      {/* Expandable secondary facets */}
      {expanded && (
        <div className="mt-3 space-y-3 border-t border-slate-800/80 pt-3">
          <ChipGroup
            label={`Update / Patch${filters.eras.length > 0 ? ` (${filters.eras.join(", ")})` : ""}`}
            items={visibleUpdates.map((u) => u.id)}
            selected={filters.updates}
            getLabel={(id) => visibleUpdates.find((u) => u.id === id)?.label ?? id}
            activeClass="border-indigo-400/60 bg-indigo-500/25 text-indigo-100"
            onToggle={(updId) =>
              onChange(selectUpdates(filters, toggleValue(filters.updates, updId), metadata))
            }
            scroll
          />

          <div className="grid gap-3 md:grid-cols-2">
            <ChipGroup
              label="Region"
              items={ALL_REGIONS}
              selected={filters.regions}
              getLabel={(reg) => REGION_LABELS[reg]}
              activeClass="border-sky-400/60 bg-sky-500/20 text-sky-100"
              onToggle={(reg) =>
                onChange({
                  ...filters,
                  regions: toggleValue(filters.regions, reg),
                })
              }
            />

            <ChipGroup
              label="Availability"
              items={ALL_AVAILABILITIES}
              selected={filters.availabilities}
              getLabel={(av) => AVAILABILITY_LABELS[av]}
              activeClass="border-rose-400/60 bg-rose-500/20 text-rose-100"
              onToggle={(av) =>
                onChange({
                  ...filters,
                  availabilities: toggleValue(filters.availabilities, av),
                })
              }
            />
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <ChipGroup
              label="Importance"
              items={ALL_IMPORTANCES}
              selected={filters.importances}
              getLabel={(imp) => IMPORTANCE_LABELS[imp]}
              activeClass="border-cyan-400/60 bg-cyan-500/20 text-cyan-100"
              onToggle={(imp) =>
                onChange({
                  ...filters,
                  importances: toggleValue(filters.importances, imp),
                })
              }
            />

            <ChipGroup
              label="Progress"
              items={PROGRESS_MODES}
              selected={[filters.progress]}
              getLabel={(m) => m.charAt(0).toUpperCase() + m.slice(1)}
              activeClass="border-emerald-400/60 bg-emerald-500/20 text-emerald-100"
              onToggle={(m) => onChange({ ...filters, progress: m })}
            />
          </div>
        </div>
      )}
    </section>
  );
}
