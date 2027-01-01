import { describe, expect, it } from "vitest";
import {
  isEmptyQuery,
  isHelpRequest,
  parseAssistantQuery,
  searchAttempts,
} from "../../src/utils/assistantQuery";

const categories = ["Home", "Home Decor", "Kitchen"];

describe("parseAssistantQuery", () => {
  it.each([
    ["Show me bamboo brushes under $20", { searchTerm: "bamboo brush", maxPrice: 20 }],
    ["bottles between $30 and $10", { searchTerm: "bottle", minPrice: 10, maxPrice: 30 }],
    ["soap over 5 dollars", { searchTerm: "soap", minPrice: 5 }],
    ["the cheapest soap please", { searchTerm: "soap", sort: "price_asc" }],
    ["I'm looking for a kitchen sponge", { searchTerm: "sponge", category: "Kitchen" }],
    ["Something for home decor", { searchTerm: "", category: "Home Decor" }],
    ["glass jars", { searchTerm: "glass jar" }],
  ])("reads %j", (text, expected) => {
    expect(parseAssistantQuery(text, categories)).toMatchObject(expected);
  });

  it("finds nothing to search for in a greeting", () => {
    expect(isEmptyQuery(parseAssistantQuery("Hi there!", categories))).toBe(true);
  });
});

it("tells order questions from product searches", () => {
  expect(isHelpRequest("Where can I track my order?")).toBe(true);
  expect(isHelpRequest("returnable glass bottles")).toBe(false);
});

it("widens the words of a search but never the budget", () => {
  const attempts = searchAttempts({ searchTerm: "bamboo brush", category: "Kitchen", maxPrice: 20, sort: "" });
  expect(attempts.map((a) => a.searchTerm)).toEqual(["bamboo brush", "brush", "bamboo", ""]);
  expect(attempts.every((a) => a.maxPrice === 20)).toBe(true);
});
