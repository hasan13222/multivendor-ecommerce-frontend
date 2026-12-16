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
import { Fragment, SyntheticEvent, useRef } from "react";
import LoadError from "../../components/ui/LoadError";
import BackToTop from "../../components/ui/BackToTop";
import { setFilterModalOpen } from "../../redux/features/product/productSlice";
import FilterForm from "../../components/form/FilterForm";
import { FaX } from "react-icons/fa6";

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

  const { data, isError, error, isLoading, refetch } = useGetProductsQuery({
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
      <div className="products container mx-auto px-3 py-8">
        <div className="flex gap-4">
          <div className="hidden md:block min-w-[220px] max-w-[250px] overflow-hidden">
            <div className="search_filter flex flex-col flex-wrap gap-4 mb-4">
            <button
                onClick={handleClearFilter}
                className="py-2 rounded-md flex justify-center gap-1 items-center bg-black hover:bg-black/70 text-white"
              >
                <FaX size={14} aria-hidden="true" /> <span>Clear Search & Filter</span>
              </button>
              <form ref={searchFormRef} onSubmit={handleSearch} role="search">
                <label htmlFor="product-search" className="sr-only">
                  Search products
                </label>
                <input
                  id="product-search"
                  name="searchText"
                  type="search"
                  className="py-2 border rounded-md px-2 w-full"
                  placeholder="Type product name here..."
                />
                <button
                  type="submit"
                  className="bg-primary py-2 rounded-md hover:bg-txtColor text-white mt-2 w-full"
                >
                  Search
                </button>
              </form>
              <div>
                <FilterForm />
              </div>
              
              
            </div>
          </div>
          <div className="products_wrapper flex-1 min-w-0">
            <h1 className="font-bold text-3xl mb-5">Our Products</h1>
            {/* search filter row */}
            <div className="search_filter flex md:hidden flex-wrap items-center gap-4 mb-4">
              <button
                onClick={showFilterModal}
                className="btn border-none bg-accentColor text-txtColor hover:bg-txtColor hover:text-white"
              >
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
              <form
                ref={mobileSearchFormRef}
                onSubmit={handleSearch}
                role="search"
                className="flex"
              >
                <label htmlFor="product-search-mobile" className="sr-only">
                  Search products
                </label>
                <input
                  id="product-search-mobile"
                  name="searchText"
                  type="search"
                  className="input input-bordered min-w-0 flex-1"
                  placeholder="Search products"
                />
                <button
                  type="submit"
                  className="btn border-none bg-primary text-white hover:bg-txtColor ml-1"
                >
                  Search
                </button>
              </form>
              <button
                onClick={handleClearFilter}
                className="btn border-none bg-txtColor text-white hover:bg-txtColor/80"
              >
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

            <div className="featured_products grid md:grid-cols-3 sm:grid-cols-2 grid-cols-1 gap-7">
              {products.map((product: TProduct) => (
                <Fragment key={product.id}>
                  <Product item={product} />
                </Fragment>
              ))}
            </div>

            {/* pagination */}
            {products.length > 0 && (
              <div className="flex justify-end mt-7">
                <Pagination
                  onChange={onPageChange}
                  defaultCurrent={data?.meta?.page}
                  total={data?.meta?.total}
                  pageSize={data?.meta?.limit}
                />
              </div>
            )}
            {!isLoading && !isError && products.length === 0 && (
              <div className="rounded-md border bg-white p-5">
                <h2 className="font-semibold text-lg">No Product Found</h2>
                <p>Try a different search term or clear the filters.</p>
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
