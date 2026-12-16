import { describe, expect, it } from "vitest";
import { sanitizeHtml } from "../../src/utils/sanitizeHtml";

describe("sanitizeHtml", () => {
  it("keeps formatting but drops scripts, handlers and javascript: links", () => {
    const html = sanitizeHtml(
      '<p onclick="steal()"><strong>Hi</strong></p><script>alert(1)</script><img src="x" onerror="steal()"><a href="javascript:steal()">x</a>',
    );
    expect(html).toContain("<strong>Hi</strong>");
    expect(html).not.toMatch(/script|onclick|onerror|javascript:/i);
  });

  it("handles missing input", () => {
    expect(sanitizeHtml(undefined)).toBe("");
    expect(sanitizeHtml(null)).toBe("");
  });
});
