import { beforeEach, describe, expect, it } from "vitest";
import {
  clearCredentials,
  loadCredentials,
  saveCredentials,
} from "./credentials";

describe("credentials storage", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("returns null when empty", () => {
    expect(loadCredentials()).toBeNull();
  });

  it("round-trips trimmed credentials", () => {
    saveCredentials({ userId: " 123 ", apiKey: " secret " });
    expect(loadCredentials()).toEqual({ userId: "123", apiKey: "secret" });
    clearCredentials();
    expect(loadCredentials()).toBeNull();
  });
});
