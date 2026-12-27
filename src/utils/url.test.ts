import { describe, expect, it } from "vitest";
import { isSafeHttpUrl } from "./url";

describe("isSafeHttpUrl", () => {
  it("allows http and https only", () => {
    expect(isSafeHttpUrl("https://example.com/ep")).toBe(true);
    expect(isSafeHttpUrl("http://example.com/ep")).toBe(true);
    expect(isSafeHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeHttpUrl("")).toBe(false);
  });
});
