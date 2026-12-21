import { FiX } from "react-icons/fi";
import { TProductFilters, formatPriceRange } from "./useProductFilters";

type TActiveFiltersProps = {
  filters: TProductFilters;
  total?: number;
  loading: boolean;
};

// The result count, then one removable chip per filter in force.
const ActiveFilters = ({ filters, total, loading }: TActiveFiltersProps) => {
  const chips = [
    filters.searchTerm && {
      key: "search",
      label: `“${filters.searchTerm}”`,
      name: `search ${filters.searchTerm}`,
      remove: () => filters.setSearch(""),
    },
    filters.category && {
      key: "category",
      label: filters.category,
      name: `category ${filters.category}`,
      remove: () => filters.setCategory(""),
    },
    filters.hasPrice && {
      key: "price",
      label: formatPriceRange(filters.minPrice, filters.maxPrice),
      name: `price ${formatPriceRange(filters.minPrice, filters.maxPrice)}`,
      remove: filters.clearPrice,
    },
  ].filter(Boolean) as { key: string; label: string; name: string; remove: () => void }[];

  const filtered = chips.length > 0;
  const count =
    total === undefined ? "" : filtered ? `${total} ${total === 1 ? "result" : "results"}` : String(total);

  return (
    <div className="flex min-h-9 flex-wrap items-center gap-2">
      <p className="mr-2 text-sm font-semibold text-muted" aria-live="polite" aria-busy={loading}>
        {filtered ? (
          <span className="tabular">{count}</span>
        ) : (
          <>
            All products{count && <span className="tabular"> · {count}</span>}
          </>
        )}
      </p>
      <ul className="flex flex-wrap items-center gap-2" aria-label="Active filters">
        {chips.map((chip) => (
          <li key={chip.key} className="filter-chip-enter">
            <button
              type="button"
              onClick={chip.remove}
              aria-label={`Remove filter: ${chip.name}`}
              className="filter-chip group/chip"
            >
              <span className="max-w-[16rem] truncate">{chip.label}</span>
              <FiX
                aria-hidden="true"
                className="shrink-0 transition-transform duration-300 ease-settle group-hover/chip:rotate-90"
              />
            </button>
          </li>
        ))}
      </ul>
      {chips.length > 1 && (
        <button
          type="button"
          onClick={filters.clearAll}
          className="ml-1 text-sm font-semibold text-primary underline decoration-pebble decoration-2 underline-offset-4 hover:decoration-primary"
        >
          Clear all
        </button>
      )}
    </div>
  );
};

export default ActiveFilters;
