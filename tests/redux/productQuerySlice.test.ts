import { describe, expect, it } from "vitest";
import reducer, {
  clearFilter,
  setBrand,
  setCategory,
  setFilterValues,
  setMaxPrice,
  setMinPrice,
  setMinRating,
  setPage,
  setSearchTerm,
  setSort,
} from "../../src/redux/features/product/productQuerySlice";

const initial = reducer(undefined, { type: "@@init" });

describe("productQuerySlice", () => {
  it("has the default query", () => {
    expect(initial).toEqual({
      searchTerm: "",
      limit: 8,
      page: 1,
      sort: "",
      category: "",
      brand: "",
      minPrice: 0,
      maxPrice: 1000000,
      minRating: 0,
    });
  });

  it.each([
    [setSearchTerm("phone"), "searchTerm", "phone"],
    [setPage(3), "page", 3],
    [setSort("-price"), "sort", "-price"],
    [setCategory("c1"), "category", "c1"],
    [setBrand("acme"), "brand", "acme"],
    [setMinPrice(10), "minPrice", 10],
    [setMaxPrice(500), "maxPrice", 500],
    [setMinRating(4), "minRating", 4],
  ] as const)("%o sets %s", (action, key, value) => {
    const state = reducer(initial, action);
    expect(state[key]).toBe(value);
  });

  it("setFilterValues merges several fields and keeps the rest", () => {
    const state = reducer(initial, setFilterValues({ category: "c2", minPrice: 50 }));
    expect(state).toEqual({ ...initial, category: "c2", minPrice: 50 });
  });

  it("clearFilter restores the defaults", () => {
    let state = reducer(initial, setSearchTerm("x"));
    state = reducer(state, setPage(5));
    expect(reducer(state, clearFilter())).toEqual(initial);
  });
});
