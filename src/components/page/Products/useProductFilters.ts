import { useAppDispatch, useAppSelector } from "../../../redux/hooks";
import {
  clearFilter,
  setFilterValues,
} from "../../../redux/features/product/productQuerySlice";

// No upper bound: the query slice starts here, and the server treats it as "any price".
export const NO_MAX_PRICE = 1000000;

export const SORT_OPTIONS = [
  { value: "", label: "Most popular" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
] as const;

export const sortLabel = (sort: string) =>
  SORT_OPTIONS.find((option) => option.value === sort)?.label ?? SORT_OPTIONS[0].label;

export const formatPriceRange = (min: number, max: number) => {
  if (max >= NO_MAX_PRICE) return `From $${min}`;
  if (min <= 0) return `Up to $${max}`;
  return `$${min} – $${max}`;
};

// One place for every change to the storefront query. Any change of search,
// filter or order goes back to page 1, so a filtered list never opens on a page
// that no longer exists.
export const useProductFilters = () => {
  const dispatch = useAppDispatch();
  const query = useAppSelector((state) => state.productQuery);

  const hasPrice = query.minPrice > 0 || query.maxPrice < NO_MAX_PRICE;
  const activeCount =
    (query.searchTerm ? 1 : 0) + (query.category ? 1 : 0) + (hasPrice ? 1 : 0);

  const update = (values: Partial<typeof query>) =>
    dispatch(setFilterValues({ ...values, page: 1 }));

  return {
    ...query,
    hasPrice,
    activeCount,
    // filters the sheet counts on its button (search has its own field)
    sheetFilterCount: (query.category ? 1 : 0) + (hasPrice ? 1 : 0) + (query.sort ? 1 : 0),
    setSearch: (searchTerm: string) => update({ searchTerm }),
    setCategory: (category: string) => update({ category }),
    setSort: (sort: string) => update({ sort }),
    setPrice: (minPrice: number, maxPrice: number) => update({ minPrice, maxPrice }),
    setFilters: (values: Pick<typeof query, "category" | "minPrice" | "maxPrice" | "sort">) =>
      update(values),
    clearPrice: () => update({ minPrice: 0, maxPrice: NO_MAX_PRICE }),
    clearAll: () => dispatch(clearFilter()),
  };
};

export type TProductFilters = ReturnType<typeof useProductFilters>;
