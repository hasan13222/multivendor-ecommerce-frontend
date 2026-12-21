import Product from "../../components/ui/Product";
import { CiFilter } from "react-icons/ci";
import { useGetProductsQuery } from "../../redux/features/product/productApi";
import { Modal, Pagination, Spin } from "antd";
import { TProduct } from "../../types/productType";
import { content } from "../../components/ui/Loading";
import { useAppDispatch, useAppSelector } from "../../redux/hooks";
import {
  clearFilter,
  setPage,
  setSearchTerm,
} from "../../redux/features/product/productQuerySlice";
import { SyntheticEvent, useRef } from "react";
import LoadError from "../../components/ui/LoadError";
import BackToTop from "../../components/ui/BackToTop";
import { setFilterModalOpen } from "../../redux/features/product/productSlice";
import FilterForm from "../../components/form/FilterForm";
import { FaX } from "react-icons/fa6";
import StripReveal from "../../components/ui/StripReveal";

const Products = () => {
  const dispatch = useAppDispatch();

  // const { data, isLoading, isFetching, isError, error } = useGetProductsQuery({
  //   limit: postLimit,
  // });

  // search filter funcionality
  const { searchTerm, category, minPrice, maxPrice, page } = useAppSelector(
    (state) => state.productQuery
  );
  const { filterModalOpen } = useAppSelector((state) => state.product);

  const { data, isError, error, isLoading, isFetching, refetch } = useGetProductsQuery({
    searchTerm,
    limit: 6,
    category,
    minPrice,
    maxPrice,
    page: page,
  });

  // the sidebar (desktop) and the top row (mobile) each have a search form
  const searchFormRef = useRef<HTMLFormElement>(null);
  const mobileSearchFormRef = useRef<HTMLFormElement>(null);
  const products = data?.data ?? [];
  // refetching after a filter, search or page change: the previous stones stay
  // on screen and a light sweeps across them until the new ones arrive
  const refetching = isFetching && !isLoading;

  const handleSearch = (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    const searchText = e.currentTarget.searchText.value;

    dispatch(setSearchTerm(searchText));
  };

  const handleCancel = () => {
    dispatch(setFilterModalOpen(false));
  };

  const showFilterModal = () => {
    dispatch(setFilterModalOpen(true));
  };

  const handleClearFilter = () => {
    dispatch(setSearchTerm(""));
    dispatch(clearFilter());
    searchFormRef.current?.reset();
    mobileSearchFormRef.current?.reset();
  };

  const onPageChange = (page: number) => {
    dispatch(setPage(page));
  };

  return (
    <>
      <div className="products container mx-auto px-5 py-10">
        <StripReveal as="h1" className="page-title mb-8 md:mb-10">Our Products</StripReveal>
        <div className="flex gap-8 items-start">
          {/* riverbank: search and filters */}
          <aside
            aria-label="Search and filter"
            className="hidden md:block w-[260px] shrink-0 md:sticky md:top-28"
          >
            <div className="search_filter stone flex flex-col gap-5 p-6">
              <form ref={searchFormRef} onSubmit={handleSearch} role="search" className="flex flex-col gap-2">
                <label htmlFor="product-search" className="field-label">
                  Search products
                </label>
                <input
                  id="product-search"
                  name="searchText"
                  type="search"
                  defaultValue={searchTerm}
                  className="field"
                  placeholder="Type product name here..."
                />
                <button type="submit" className="btn-moss w-full">
                  Search
                </button>
              </form>
              <div className="h-px bg-pebble/60" aria-hidden="true" />
              <FilterForm />
              <button
                type="button"
                onClick={handleClearFilter}
                className="btn-ghost-stone w-full text-sm"
              >
                <FaX size={12} aria-hidden="true" /> <span>Clear Search & Filter</span>
              </button>
            </div>
          </aside>
          <div className="products_wrapper flex-1 min-w-0">
            {/* search filter row */}
            <div className="search_filter flex md:hidden flex-wrap items-center gap-3 mb-6">
              <form
                ref={mobileSearchFormRef}
                onSubmit={handleSearch}
                role="search"
                className="flex w-full gap-2"
              >
                <label htmlFor="product-search-mobile" className="sr-only">
                  Search products
                </label>
                <input
                  id="product-search-mobile"
                  name="searchText"
                  type="search"
                  defaultValue={searchTerm}
                  className="field min-w-0 flex-1"
                  placeholder="Search products"
                />
                <button type="submit" className="btn-moss">
                  Search
                </button>
              </form>
              <button type="button" onClick={showFilterModal} className="btn-stone">
                <CiFilter className="text-lg" aria-hidden="true" /> <span>Filter</span>
              </button>

              <Modal
                title="Product Filter"
                open={filterModalOpen}
                footer={null}
                onCancel={handleCancel}
              >
                <FilterForm />
              </Modal>
              <button type="button" onClick={handleClearFilter} className="btn-ghost-stone">
                Clear Search & Filter
              </button>
            </div>

            {isLoading && (
              <Spin tip="Loading" size="large">
                {content}
              </Spin>
            )}
            {isError && (
              <LoadError what="products" error={error} onRetry={refetch} />
            )}

            <div
              aria-busy={refetching}
              className="featured_products light-sweep grid xl:grid-cols-3 sm:grid-cols-2 grid-cols-1 gap-x-7 gap-y-9"
            >
              {products.map((product: TProduct) => (
                <div key={product.id} className="surface xl:[&:nth-child(3n+2)]:mt-6">
                  <Product item={product} />
                </div>
              ))}
            </div>

            {/* pagination */}
            {products.length > 0 && (
              <div className="flex justify-end mt-12">
                <Pagination
                  onChange={onPageChange}
                  defaultCurrent={data?.meta?.page}
                  total={data?.meta?.total}
                  pageSize={data?.meta?.limit}
                />
              </div>
            )}
            {!isLoading && !isError && products.length === 0 && (
              <div aria-busy={refetching} className="light-sweep">
                <div className="stone relative flex flex-col items-start gap-2 p-8">
                  <h2 className="font-display text-2xl font-bold">No Product Found</h2>
                  <p className="text-muted">Try a different search term or clear the filters.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      <BackToTop />
    </>
  );
};

export default Products;
