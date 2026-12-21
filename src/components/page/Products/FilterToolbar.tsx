import { Dropdown, Popover } from "antd";
import { ReactNode, forwardRef, useState } from "react";
import { FiChevronDown, FiRotateCcw } from "react-icons/fi";
import PriceRangeForm from "../../form/PriceRangeForm";
import ProductSearch from "./ProductSearch";
import {
  SORT_OPTIONS,
  TProductFilters,
  formatPriceRange,
  sortLabel,
} from "./useProductFilters";

type TTriggerProps = {
  label: string;
  value?: string;
  active: boolean;
  icon?: ReactNode;
};

// A field-shaped button that opens a menu or popover. antd's Dropdown and
// Popover clone it to add the open handlers and aria attributes, so it
// forwards its ref and every other prop.
const Trigger = forwardRef<HTMLButtonElement, TTriggerProps & React.ButtonHTMLAttributes<HTMLButtonElement>>(
  ({ label, value, active, icon, className = "", ...rest }, ref) => (
    <button
      ref={ref}
      type="button"
      data-active={active}
      aria-label={value ? `${label}: ${value}` : undefined}
      {...rest}
      className={`toolbar-trigger group/trigger ${className}`}
    >
      {icon}
      <span className="truncate">{value ?? label}</span>
      <FiChevronDown
        aria-hidden="true"
        className="shrink-0 text-muted transition-transform duration-300 ease-settle group-aria-expanded/trigger:rotate-180"
      />
    </button>
  )
);
Trigger.displayName = "Trigger";

type TFilterToolbarProps = {
  filters: TProductFilters;
  categories: string[];
};

const FilterToolbar = ({ filters, categories }: TFilterToolbarProps) => {
  // one menu at a time; the triggers report it as aria-expanded
  const [open, setOpen] = useState<"category" | "price" | "sort" | null>(null);
  const openProps = (name: "category" | "price" | "sort") => ({
    open: open === name,
    onOpenChange: (next: boolean) => setOpen(next ? name : null),
  });
  const triggerProps = (name: "category" | "price" | "sort", popup: "menu" | "dialog") => ({
    "aria-expanded": open === name,
    "aria-haspopup": popup,
  });

  const categoryItems = [
    { key: "", label: "All categories" },
    ...categories.map((name) => ({ key: name, label: name })),
  ];

  return (
    <div className="flex items-center gap-3">
      <ProductSearch
        id="product-search"
        value={filters.searchTerm}
        onSearch={filters.setSearch}
        className="min-w-0 flex-1"
      />

      <Dropdown
        trigger={["click"]}
        overlayClassName="toolbar-menu"
        {...openProps("category")}
        menu={{
          items: categoryItems,
          selectable: true,
          selectedKeys: [filters.category],
          onClick: ({ key }) => {
            filters.setCategory(key);
            setOpen(null);
          },
        }}
      >
        <Trigger
          {...triggerProps("category", "menu")}
          label="Category"
          value={filters.category || undefined}
          active={Boolean(filters.category)}
        />
      </Dropdown>

      <Popover
        trigger="click"
        placement="bottom"
        {...openProps("price")}
        destroyTooltipOnHide
        overlayClassName="toolbar-popover"
        title={<span className="font-display text-base font-bold">Price range</span>}
        content={
          <PriceRangeForm
            minPrice={filters.minPrice}
            maxPrice={filters.maxPrice}
            onApply={(min, max) => {
              filters.setPrice(min, max);
              setOpen(null);
            }}
            onReset={() => {
              filters.clearPrice();
              setOpen(null);
            }}
          />
        }
      >
        <Trigger
          {...triggerProps("price", "dialog")}
          label="Price range"
          value={filters.hasPrice ? formatPriceRange(filters.minPrice, filters.maxPrice) : undefined}
          active={filters.hasPrice}
        />
      </Popover>

      <Dropdown
        trigger={["click"]}
        placement="bottomRight"
        overlayClassName="toolbar-menu"
        {...openProps("sort")}
        menu={{
          items: SORT_OPTIONS.map((option) => ({ key: option.value, label: option.label })),
          selectable: true,
          selectedKeys: [filters.sort],
          onClick: ({ key }) => {
            filters.setSort(key);
            setOpen(null);
          },
        }}
      >
        <Trigger
          {...triggerProps("sort", "menu")}
          label="Sort by"
          value={filters.sort ? sortLabel(filters.sort) : undefined}
          active={Boolean(filters.sort)}
        />
      </Dropdown>

      <button
        type="button"
        onClick={filters.clearAll}
        disabled={filters.activeCount === 0 && !filters.sort}
        className="toolbar-clear"
      >
        <FiRotateCcw aria-hidden="true" />
        <span>Clear</span>
      </button>
    </div>
  );
};

export default FilterToolbar;
