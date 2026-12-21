import Product from "../../components/ui/Product";
import { useGetProductsQuery } from "../../redux/features/product/productApi";
import { useGetCategoriesQuery } from "../../redux/features/category/categoryApi";
import { Drawer, Pagination, Spin } from "antd";
import { TProduct } from "../../types/productType";
import { content } from "../../components/ui/Loading";
import { useAppDispatch } from "../../redux/hooks";
import { setPage } from "../../redux/features/product/productQuerySlice";
import { useEffect, useRef, useState } from "react";
import { FiSliders } from "react-icons/fi";
import LoadError from "../../components/ui/LoadError";
import BackToTop from "../../components/ui/BackToTop";
import StripReveal from "../../components/ui/StripReveal";
import FilterToolbar from "../../components/page/Products/FilterToolbar";
import ProductSearch from "../../components/page/Products/ProductSearch";
import ActiveFilters from "../../components/page/Products/ActiveFilters";
import ProductFilterForm from "../../components/form/ProductFilterForm";
import { useProductFilters } from "../../components/page/Products/useProductFilters";
import { useFlipGrid } from "../../hooks/useFlipGrid";
import { useReducedMotion } from "../../hooks/useReducedMotion";

// 12 fills whole rows at two, three and four columns
const PAGE_SIZE = 12;
// new stones surface one after another, but never keep the last one waiting long
const ARRIVAL_STEP_MS = 45;
const ARRIVAL_MAX_MS = 360;

const Products = () => {
  const dispatch = useAppDispatch();
  const filters = useProductFilters();
  const { searchTerm, category, minPrice, maxPrice, sort, page } = filters;
  const reduced = useReducedMotion();

  const { data, isError, error, isLoading, isFetching, refetch } = useGetProductsQuery({
    searchTerm,
    limit: PAGE_SIZE,
    category,
    minPrice,
    maxPrice,
    sort,
    page,
  });
  const { data: categoryData } = useGetCategoriesQuery(undefined);
  const categories: string[] = (categoryData?.data ?? []).map(
    (item: { name: string }) => item.name
  );

  const products = data?.data ?? [];
  // refetching after a filter, search or page change: the previous stones stay
  // on screen and a light sweeps across them until the new ones arrive
  const refetching = isFetching && !isLoading;

  // layout transition: surviving stones glide to their new place
  const gridRef = useRef<HTMLDivElement>(null);
  const layoutKey = products.map((product: TProduct) => product.id).join("|");
  useFlipGrid(gridRef, layoutKey);

  // each stone's arrival delay is fixed the first time it is seen, so a later
  // reflow never rewinds a stone that has already surfaced
  const arrival = useRef(new Map<string, number>());
  const seenKey = useRef("");
  if (seenKey.current !== layoutKey) {
    let fresh = 0;
    products.forEach((product: TProduct) => {
      if (!arrival.current.has(product.id)) {
        arrival.current.set(product.id, Math.min(fresh++ * ARRIVAL_STEP_MS, ARRIVAL_MAX_MS));
      }
    });
    seenKey.current = layoutKey;
  }

  // the dock gains depth once it sticks under the navbar
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setStuck(!entry.isIntersecting && entry.boundingClientRect.top < 0),
      { rootMargin: "-84px 0px 0px 0px" }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  const [sheetOpen, setSheetOpen] = useState(false);

  const onPageChange = (next: number) => {
    dispatch(setPage(next));
    // back to the top of the grid, if the visitor has scrolled past it
    const sentinel = sentinelRef.current;
    if (sentinel && sentinel.getBoundingClientRect().top < 0) {
      sentinel.scrollIntoView?.({ behavior: reduced ? "auto" : "smooth", block: "start" });
    }
  };

  return (
    <>
      <div className="products container mx-auto px-5 pb-16 pt-10">
        <header className="mb-7 md:mb-9">
          <StripReveal as="h1" className="page-title">
            Our Products
          </StripReveal>
          <p className="mt-3 max-w-xl text-lg text-muted">
            Discover products for a better everyday life.
          </p>
        </header>

        {/* sticky filter dock; scroll-margin keeps it clear of the navbar on page change */}
        <div ref={sentinelRef} aria-hidden="true" className="h-px scroll-mt-[5.25rem]" />
        <div data-stuck={stuck} className="filter-dock sticky top-[5.25rem] z-[150] -mt-px">
          <div
            role="region"
            aria-label="Search, filter and sort"
            className="stone toolbar-shell hidden p-2.5 md:block"
          >
            <FilterToolbar filters={filters} categories={categories} />
          </div>

          <div className="stone toolbar-shell flex gap-2 p-2 md:hidden">
            <ProductSearch
              id="product-search-mobile"
              value={searchTerm}
              onSearch={filters.setSearch}
              className="min-w-0 flex-1"
            />
            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={sheetOpen}
              className="toolbar-trigger shrink-0"
              data-active={filters.sheetFilterCount > 0}
              aria-label={
                filters.sheetFilterCount > 0
                  ? `Filters, ${filters.sheetFilterCount} applied`
                  : "Filters"
              }
            >
              <FiSliders aria-hidden="true" />
              <span>Filters</span>
              {filters.sheetFilterCount > 0 && (
                <span className="tabular flex h-5 min-w-5 items-center justify-center pebble-a bg-primary px-1.5 text-xs font-bold text-shell">
                  {filters.sheetFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>

        <div className="mb-7 mt-5">
          <ActiveFilters filters={filters} total={data?.meta?.total} loading={isFetching} />
        </div>

        <Drawer
          title="Filter & sort"
          placement="bottom"
          height="auto"
          open={sheetOpen}
          onClose={() => setSheetOpen(false)}
          destroyOnClose
          rootClassName="filter-sheet"
        >
          <ProductFilterForm
            categories={categories}
            initial={{ category, minPrice, maxPrice, sort }}
            onApply={(values) => {
              filters.setFilters(values);
              setSheetOpen(false);
            }}
            onClear={() => {
              filters.clearAll();
              setSheetOpen(false);
            }}
          />
        </Drawer>

        {isLoading && (
          <Spin tip="Loading" size="large">
            {content}
          </Spin>
        )}
        {isError && <LoadError what="products" error={error} onRetry={refetch} />}

        <div
          ref={gridRef}
          aria-busy={refetching}
          className="featured_products light-sweep relative grid grid-cols-1 gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 xl:gap-x-7"
        >
          {products.map((product: TProduct) => (
            <div
              key={product.id}
              data-flip-id={product.id}
              style={{ animationDelay: `${arrival.current.get(product.id) ?? 0}ms` }}
              className="surface lg:max-xl:[&:nth-child(3n+2)]:mt-6 xl:[&:nth-child(even)]:mt-6"
            >
              <Product item={product} />
            </div>
          ))}
        </div>

        {/* pagination */}
        {products.length > 0 && (
          <div className="mt-14 flex justify-center md:justify-end">
            <Pagination
              onChange={onPageChange}
              current={page}
              total={data?.meta?.total}
              pageSize={data?.meta?.limit ?? PAGE_SIZE}
              showSizeChanger={false}
            />
          </div>
        )}
        {!isLoading && !isError && products.length === 0 && (
          <div aria-busy={refetching} className="light-sweep surface">
            <div className="stone relative flex flex-col items-start gap-3 p-8 md:p-10">
              <h2 className="font-display text-2xl font-bold">No Product Found</h2>
              <p className="text-muted">Try a different search term or clear the filters.</p>
              {(filters.activeCount > 0 || sort) && (
                <button type="button" onClick={filters.clearAll} className="btn-moss mt-2">
                  Clear search & filters
                </button>
              )}
            </div>
          </div>
        )}
      </div>
      <BackToTop />
    </>
  );
};

export default Products;
