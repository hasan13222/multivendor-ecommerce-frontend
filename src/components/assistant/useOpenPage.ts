import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAppDispatch } from "../../redux/hooks";
import { setFilterValues } from "../../redux/features/product/productQuerySlice";
import { NO_MAX_PRICE } from "../page/Products/useProductFilters";
import type { TProductFilters, TToolOutput } from "./toolOutputs";

const ID = /^[A-Za-z0-9_-]{1,64}$/;
export const isId = (value: unknown): value is string => typeof value === "string" && ID.test(value);

const word = (value: unknown) => (typeof value === "string" ? value.trim().slice(0, 100) : "");
const price = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : fallback;

/**
 * The only way Eco AI moves the shopper: six known pages, built here from a checked id or
 * filters. There is no way to pass an address.
 */
export function useOpenPage(onOpen: () => void) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const openProducts = useCallback(
    (filters: TProductFilters | Record<string, unknown>) => {
      dispatch(
        setFilterValues({
          searchTerm: word(filters.searchTerm),
          category: word(filters.category),
          sort: filters.sort === "price_asc" || filters.sort === "price_desc" ? filters.sort : "",
          minPrice: price(filters.minPrice, 0),
          maxPrice: price(filters.maxPrice, NO_MAX_PRICE),
          page: 1,
        }),
      );
      navigate("/products");
      onOpen();
    },
    [dispatch, navigate, onOpen],
  );

  const openPage = useCallback(
    (input: Record<string, unknown>): TToolOutput<"openPage"> => {
      const { page, id } = input;
      if (page === "product" || page === "shop") {
        if (!isId(id)) return { error: "invalid_id", message: `A valid ${page} id is needed.` };
        navigate(page === "product" ? `/products/${id}` : `/products/shop/${id}`);
        onOpen();
        return { status: "opened", page };
      }
      if (page === "products") {
        openProducts(input);
        return { status: "opened", page };
      }
      if (page === "shops" || page === "cart" || page === "checkout") {
        navigate(`/${page}`);
        onOpen();
        return { status: "opened", page };
      }
      return { error: "invalid_page", message: "There is no such page." };
    },
    [navigate, onOpen, openProducts],
  );

  return { openPage, openProducts };
}
