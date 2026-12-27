import { mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App.vue";

vi.mock("./services/taddy", () => ({
  TaddyApiError: class TaddyApiError extends Error {
    code: string;
    constructor(message: string, code: string) {
      super(message);
      this.code = code;
    }
  },
  validateCredentials: vi.fn(async () => undefined),
  searchTaddy: vi.fn(),
  buildSearchQuery: vi.fn(),
  parseSearchResponse: vi.fn(),
  taddyRequest: vi.fn(),
}));

describe("App", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("shows credentials form before search", () => {
    const wrapper = mount(App);
    expect(wrapper.text()).toContain("Save and continue");
    expect(wrapper.text()).not.toContain("Change API key");
  });

  it("shows search after stored credentials", async () => {
    localStorage.setItem(
      "taddy-podcast-search-credentials",
      JSON.stringify({ userId: "1", apiKey: "k" }),
    );
    const wrapper = mount(App);
    await wrapper.vm.$nextTick();
    expect(wrapper.text()).toContain("Change API key");
    expect(wrapper.text()).not.toContain("Save and continue");
  });
});
