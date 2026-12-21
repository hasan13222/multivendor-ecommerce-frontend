import { describe, expect, it } from "vitest";
import {
  DEFAULT_ERROR_MESSAGE,
  getErrorMessage,
  isUnauthorizedError,
} from "../../src/utils/getErrorMessage";

describe("getErrorMessage", () => {
  it("uses the server's message from an RTK Query error", () => {
    expect(getErrorMessage({ status: 400, data: { message: "Bad shop" } })).toBe("Bad shop");
  });

  it("falls back to error.message, then the default", () => {
    expect(getErrorMessage(new Error("Boom"))).toBe("Boom");
    expect(getErrorMessage({ status: "FETCH_ERROR", error: "TypeError: Failed to fetch" })).toBe(
      DEFAULT_ERROR_MESSAGE,
    );
  });

  it.each([undefined, null, "", "   ", { data: { message: "" } }, { status: 500, data: null }])(
    "never returns an empty message for %j",
    (err) => {
      expect(getErrorMessage(err)).toBe(DEFAULT_ERROR_MESSAGE);
      expect(getErrorMessage(err, "Custom")).toBe("Custom");
    },
  );
});

describe("isUnauthorizedError", () => {
  it("is true only for status 401", () => {
    expect(isUnauthorizedError({ status: 401, data: {} })).toBe(true);
    expect(isUnauthorizedError({ status: 403, data: {} })).toBe(false);
    expect(isUnauthorizedError(undefined)).toBe(false);
  });
});
