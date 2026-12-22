import { Search, ListFilter, ChevronDown } from "lucide-react";
import {
  EMPTY_FILTERS,
  hasActiveFilters,
  selectEras,
  selectUpdates,
  type FilterState,
} from "../lib/filters";
import {
  AVAILABILITY_LABELS,
  IMPORTANCE_LABELS,
  QUEST_TYPE_LABELS,
  REGION_LABELS,
} from "../lib/presentation";
import type { TimelineIndex, QuestType } from "../types/story";
function FilterChoices<T extends string>({
  label,
  options,
  selected,
  onSelect,
}: {
  label: string;
  options: [T, string][];
  selected: readonly T[];
  onSelect: (key: T) => void;
}) {
  return (
    <fieldset className="filter-choices" data-facet={label}>
      <legend>{label}</legend>
      <div className="choice-list">
        {options.map(([key, name]) => (
          <button
            key={key}
            type="button"
            aria-pressed={selected.includes(key)}
            onClick={() => onSelect(key)}
          >
            {name}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function toggleChoice<T extends string>(current: readonly T[], key: T): T[] {
  return current.includes(key) ? current.filter((value) => value !== key) : [...current, key];
}

export function FilterBar({
  filters,
  onChange,
  count,
  timelineIndex,
}: {
  filters: FilterState;
  onChange: (filters: FilterState) => void;
  count: number;
  timelineIndex: TimelineIndex;
}) {
  const updates = timelineIndex.updates.filter(
    (update) => !filters.eras.length || filters.eras.includes(update.era),
  );
  const eras = (
    <FilterChoices
      label="Era"
      selected={filters.eras}
      options={timelineIndex.eras.map((era) => [era.id, era.id])}
      onSelect={(era) =>
        onChange(selectEras(filters, toggleChoice(filters.eras, era), timelineIndex))
      }
    />
  );
  const moreCount =
    filters.updates.length +
    filters.regions.length +
    filters.importances.length +
    filters.availabilities.length +
    Number(filters.progress !== "all") +
    filters.eras.length;
  return (
    <section className="filter-panel" aria-label="Filter Story Entries">
      <div className="filter-primary">
        <label className="search">
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            aria-label="Search Story Entries"
            placeholder="Search quests or characters"
            value={filters.search}
            onChange={(event) => onChange({ ...filters, search: event.target.value })}
          />
        </label>
        <span className="result-count" aria-live="polite">
          {count} {count === 1 ? "entry" : "entries"}
        </span>
      </div>

      <FilterChoices
        label="Quest Type"
        selected={filters.types}
        options={Object.entries(QUEST_TYPE_LABELS) as [QuestType, string][]}
        onSelect={(type) => onChange({ ...filters, types: toggleChoice(filters.types, type) })}
      />
      <details className="filter-more">
        <summary>
          <ListFilter size={15} aria-hidden="true" /> More filters
          {moreCount > 0 && ` (${moreCount})`} <ChevronDown size={14} aria-hidden="true" />
        </summary>
        <div className="filter-extra">
          {eras}
          <FilterChoices
            label="Update"
            selected={filters.updates}
            options={updates.map((update) => [update.id, update.label])}
            onSelect={(update) =>
              onChange(selectUpdates(filters, toggleChoice(filters.updates, update), timelineIndex))
            }
          />
          <FilterChoices
            label="Region"
            selected={filters.regions}
            options={Object.entries(REGION_LABELS) as [keyof typeof REGION_LABELS, string][]}
            onSelect={(region) =>
              onChange({ ...filters, regions: toggleChoice(filters.regions, region) })
            }
          />
          <FilterChoices
            label="Importance"
            selected={filters.importances}
            options={
              Object.entries(IMPORTANCE_LABELS) as [keyof typeof IMPORTANCE_LABELS, string][]
            }
            onSelect={(importance) =>
              onChange({ ...filters, importances: toggleChoice(filters.importances, importance) })
            }
          />
          <FilterChoices
            label="Availability"
            selected={filters.availabilities}
            options={
              Object.entries(AVAILABILITY_LABELS) as [keyof typeof AVAILABILITY_LABELS, string][]
            }
            onSelect={(availability) =>
              onChange({
                ...filters,
                availabilities: toggleChoice(filters.availabilities, availability),
              })
            }
          />
          <FilterChoices
            label="Progress"
            selected={[filters.progress]}
            options={[
              ["all", "All"],
              ["remaining", "Remaining"],
              ["completed", "Completed"],
            ]}
            onSelect={(progress: FilterState["progress"]) => onChange({ ...filters, progress })}
          />
        </div>
      </details>
      {hasActiveFilters(filters) && (
        <button className="clear-filters" onClick={() => onChange(EMPTY_FILTERS)}>
          Clear filters
        </button>
      )}
    </section>
  );
}
