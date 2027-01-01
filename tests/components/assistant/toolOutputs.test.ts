import { describe, expect, it } from "vitest";
import { isToolName, isToolOutput, type TToolName } from "../../../src/components/assistant/toolOutputs";
// the same file as in the backend's tests/fixtures: change both together
import fixture from "../../fixtures/assistant-tool-outputs.json";

const names = Object.keys(fixture) as TToolName[];

/** Every way to rename one field, at any depth. */
const renamed = (value: unknown): unknown[] => {
  if (Array.isArray(value)) {
    return value.flatMap((item, i) => renamed(item).map((changed) => value.map((old, j) => (i === j ? changed : old))));
  }
  if (typeof value !== "object" || value === null) return [];
  return Object.entries(value).flatMap(([key, field]) => {
    const { [key]: _, ...rest } = value as Record<string, unknown>;
    void _;
    return [{ ...rest, [`${key}X`]: field }, ...renamed(field).map((changed) => ({ ...value, [key]: changed }))];
  });
};

describe("tool outputs shared with the backend", () => {
  it.each(names)("%s is known and its examples are accepted", (name) => {
    expect(isToolName(name)).toBe(true);
    for (const output of fixture[name]) expect(isToolOutput(name, output, true), JSON.stringify(output)).toBe(true);
  });

  it.each(names)("%s: any renamed field is noticed", (name) => {
    for (const output of fixture[name].flatMap(renamed)) {
      expect(isToolOutput(name, output, true), JSON.stringify(output)).toBe(false);
    }
  });

  it("outside tests a field added by a newer server is fine, a missing one is not", () => {
    const [found] = fixture.searchShops;
    expect(isToolOutput("searchShops", { ...found, extra: 1 })).toBe(true);
    expect(isToolOutput("searchShops", { shops: found.shops })).toBe(false);
  });
});
