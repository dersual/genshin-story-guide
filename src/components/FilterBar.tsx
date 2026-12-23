import { useRef } from "react";
import { Search, ListFilter, ChevronDown, X } from "lucide-react";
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
import type { TimelineIndex } from "../types/story";

const PROGRESS_OPTIONS: [ProgressFilter, string][] = [
  ["all", "All"],
  ["remaining", "Remaining"],
  ["completed", "Completed"],
];

interface FilterFacet {
  label: string;
  choices: { key: string; name: string; pressed: boolean; choose: () => void }[];
}

function makeFacet<T extends string>(
  label: string,
  options: [T, string][],
  selected: readonly T[],
  onSelect: (value: T) => void,
): FilterFacet {
  return {
    label,
    choices: options.map(([key, name]) => ({
      key,
      name,
      pressed: selected.includes(key),
      choose: () => onSelect(key),
    })),
  };
}

function FilterChoices({ label, choices }: FilterFacet) {
  return (
    <fieldset className="filter-choices" data-facet={label}>
      <legend>{label}</legend>
      <div className="choice-list">
        {choices.map(({ key, name, pressed, choose }) => (
          <button key={key} type="button" aria-pressed={pressed} onClick={choose}>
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

function appliedChoices({ label, choices }: FilterFacet) {
  return choices
    .filter(({ pressed }) => pressed)
    .map(({ key, name, choose }) => ({ key, name, facet: label, remove: choose }));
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
  const resultCount = useRef<HTMLSpanElement>(null);
  const setProgress = (progress: ProgressFilter) => onChange({ ...filters, progress });
  const progress = makeFacet("Progress", PROGRESS_OPTIONS, [filters.progress], setProgress);
  const questType = makeFacet(
    "Quest Type",
    ALL_QUEST_TYPES.map((type) => [type, QUEST_TYPE_LABELS[type]]),
    filters.types,
    (type) => onChange({ ...filters, types: toggleChoice(filters.types, type) }),
  );
  const updates = timelineIndex.updates.filter(
    (update) => !filters.eras.length || filters.eras.includes(update.era),
  );
  const advanced = [
    makeFacet(
      "Era",
      timelineIndex.eras.map((era) => [era.id, era.id]),
      filters.eras,
      (era) => onChange(selectEras(filters, toggleChoice(filters.eras, era), timelineIndex)),
    ),
    makeFacet(
      "Update",
      updates.map(({ id, label }) => [id, label]),
      filters.updates,
      (update) =>
        onChange(selectUpdates(filters, toggleChoice(filters.updates, update), timelineIndex)),
    ),
    makeFacet(
      "Region",
      ALL_REGIONS.map((region) => [region, REGION_LABELS[region]]),
      filters.regions,
      (region) => onChange({ ...filters, regions: toggleChoice(filters.regions, region) }),
    ),
    makeFacet(
      "Importance",
      ALL_IMPORTANCES.map((importance) => [importance, IMPORTANCE_LABELS[importance]]),
      filters.importances,
      (importance) =>
        onChange({ ...filters, importances: toggleChoice(filters.importances, importance) }),
    ),
    makeFacet(
      "Availability",
      ALL_AVAILABILITIES.map((availability) => [availability, AVAILABILITY_LABELS[availability]]),
      filters.availabilities,
      (availability) =>
        onChange({
          ...filters,
          availabilities: toggleChoice(filters.availabilities, availability),
        }),
    ),
  ];
  const appliedAdvanced = advanced.flatMap(appliedChoices);
  const applied = [
    ...appliedChoices(progress)
      .filter(({ key }) => key !== "all")
      .map((choice) => ({ ...choice, remove: () => setProgress("all") })),
    ...appliedChoices(questType),
    ...appliedAdvanced,
  ];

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
        <span className="result-count" aria-live="polite" tabIndex={-1} ref={resultCount}>
          {count} {count === 1 ? "entry" : "entries"}
        </span>
      </div>

      <div className="filter-quick">
        <FilterChoices {...progress} />
        <FilterChoices {...questType} />
      </div>
      {applied.length > 0 && (
        <ul className="applied-filters" aria-label="Active filters">
          {applied.map(({ facet, key, name, remove }) => (
            <li key={`${facet}:${key}`}>
              <button
                type="button"
                aria-label={`Remove ${facet}: ${name}`}
                onClick={(event) => {
                  const restoreFocus = document.activeElement === event.currentTarget;
                  const item = event.currentTarget.parentElement;
                  const neighbor = item?.nextElementSibling ?? item?.previousElementSibling;
                  const button = neighbor?.querySelector("button");
                  remove();
                  if (!restoreFocus) return;
                  requestAnimationFrame(() => {
                    if (document.activeElement !== document.body) return;
                    if (button?.isConnected) button.focus();
                    else resultCount.current?.focus({ preventScroll: true });
                  });
                }}
              >
                {name}
                <X size={14} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <details className="filter-more">
        <summary>
          <ListFilter size={15} aria-hidden="true" /> More filters
          {appliedAdvanced.length > 0 && ` (${appliedAdvanced.length})`}
          <ChevronDown size={14} aria-hidden="true" />
        </summary>
        <div className="filter-extra">
          {advanced.map((facet) => (
            <FilterChoices key={facet.label} {...facet} />
          ))}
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
