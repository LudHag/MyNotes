import { flushPromises, mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SearchPage from "./SearchPage.vue";
import SearchFilters from "./SearchFilters.vue";
import { loadSearchHistory } from "../services/searchHistory";
import { getSeenShowUuids } from "../services/seenShows";
import { TaddyApiError, searchTaddy } from "../services/taddy";

vi.mock("../services/searchCache", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../services/searchCache")>();
  return {
    ...actual,
    getCachedPage: vi.fn(async () => null),
    setCachedPage: vi.fn(async () => undefined),
    deleteCachedPagesForKey: vi.fn(async () => undefined),
  };
});

vi.mock("../services/taddy", () => ({
  TaddyApiError: class TaddyApiError extends Error {
    code: string;
    constructor(message: string, code: string) {
      super(message);
      this.code = code;
    }
  },
  validateCredentials: vi.fn(),
  searchTaddy: vi.fn(),
  buildSearchQuery: vi.fn(),
  parseSearchResponse: vi.fn(),
  taddyRequest: vi.fn(),
}));

const credentials = { userId: "1", apiKey: "key" };

const sampleResponse = {
  podcastEpisodes: [
    {
      uuid: "ep-1",
      name: "Saved episode title",
      podcastSeries: { uuid: "show-1", name: "Show" },
    },
  ],
  podcastSeries: [],
  responseDetails: { totalCount: 1, pagesCount: 1 },
};

const mockSearchTaddy = vi.mocked(searchTaddy);

async function submitSearch(wrapper: ReturnType<typeof mount>, term: string) {
  const filters = wrapper.findComponent(SearchFilters);
  const input = filters.find('input[type="search"]');
  await input.setValue(term);
  input.element.removeAttribute("required");
  await filters.find("form").trigger("submit");
  await flushPromises();
  if (!filters.emitted("search")?.length) {
    throw new Error("SearchFilters did not emit search");
  }
}

async function mountAndSearch(term = "saved-query") {
  mockSearchTaddy.mockResolvedValue(sampleResponse);
  const wrapper = mount(SearchPage, { props: { credentials } });
  await submitSearch(wrapper, term);
  return wrapper;
}

async function clearSearchCacheDb(): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase("podcast-search-cache");
    request.onsuccess = () => resolve();
    request.onerror = () =>
      reject(request.error ?? new Error("Failed to clear cache DB"));
    request.onblocked = () => resolve();
  });
}

describe("SearchPage defaults", () => {
  it("selects exact phrase for match", () => {
    const wrapper = mount(SearchPage, { props: { credentials } });
    const matchSelect = wrapper.find<HTMLSelectElement>(
      'select:has(option[value="EXACT_PHRASE"])',
    );

    expect(matchSelect.element.value).toBe("EXACT_PHRASE");
  });
});

describe("SearchPage history", () => {
  beforeEach(async () => {
    localStorage.clear();
    mockSearchTaddy.mockReset();
    await clearSearchCacheDb();
  });

  it("adds a successful search to history and survives remount", async () => {
    await mountAndSearch("persist me");
    expect(mockSearchTaddy).toHaveBeenCalled();
    expect(mockSearchTaddy.mock.calls[0]?.[1]?.term).toBe("persist me");
    expect(loadSearchHistory()).toHaveLength(1);
    expect(loadSearchHistory()[0].form.term).toBe("persist me");

    const remounted = mount(SearchPage, { props: { credentials } });
    await flushPromises();
    expect(remounted.text()).toContain("persist me");
  });

  it("restores form and results from history without calling Taddy again", async () => {
    const wrapper = await mountAndSearch();
    expect(wrapper.text()).toContain("Saved episode title");

    mockSearchTaddy.mockClear();
    await wrapper.find('input[type="search"]').setValue("something else");
    await wrapper.find(".history-select").trigger("click");
    await flushPromises();

    expect(mockSearchTaddy).not.toHaveBeenCalled();
    expect(
      (wrapper.find('input[type="search"]').element as HTMLInputElement).value,
    ).toBe("saved-query");
    expect(wrapper.text()).toContain("Saved episode title");
  });

  it("removes a history entry", async () => {
    const wrapper = await mountAndSearch();
    expect(wrapper.findAll(".history-item")).toHaveLength(1);

    await wrapper.find(".history-remove").trigger("click");
    expect(loadSearchHistory()).toHaveLength(0);
    expect(wrapper.text()).toContain("No searches yet.");
  });

  it("does not save failed searches", async () => {
    mockSearchTaddy.mockRejectedValue(new TaddyApiError("nope", "ERR"));
    const wrapper = mount(SearchPage, { props: { credentials } });
    await submitSearch(wrapper, "fail");

    expect(loadSearchHistory()).toHaveLength(0);
    expect(wrapper.text()).toContain("nope");
  });
});

describe("SearchPage blocked shows", () => {
  beforeEach(async () => {
    localStorage.clear();
    mockSearchTaddy.mockReset();
    await clearSearchCacheDb();
  });

  it("removes a blocked show and excludes it from the next search", async () => {
    const wrapper = await mountAndSearch();

    await wrapper.find(".block-show").trigger("click");
    expect(wrapper.text()).not.toContain("Saved episode title");

    await submitSearch(wrapper, "again");
    expect(mockSearchTaddy.mock.lastCall?.[1]?.excludedShowUuids).toEqual([
      "show-1",
    ]);

    await wrapper.find(".blocked-list button").trigger("click");
    expect(wrapper.text()).toContain("Saved episode title");
  });

  it("keeps the blocked list collapsed behind a link with a count", async () => {
    const wrapper = await mountAndSearch();

    await wrapper.find(".block-show").trigger("click");

    expect(wrapper.find(".blocked-shows summary").text()).toBe(
      "Blocked shows (1)",
    );
    expect(wrapper.find(".blocked-shows").attributes("open")).toBeUndefined();
  });

  it("blocks shows on the spam list without being asked", async () => {
    mockSearchTaddy.mockResolvedValue({
      ...sampleResponse,
      podcastEpisodes: [
        {
          uuid: "ep-spam",
          name: "Spam episode",
          podcastSeries: {
            uuid: "spam-1",
            name: "Captured in Words: Fantasy and Sci-Fi Lore",
          },
        },
      ],
    });
    const wrapper = mount(SearchPage, { props: { credentials } });

    await submitSearch(wrapper, "lore");
    expect(wrapper.text()).not.toContain("Spam episode");

    await submitSearch(wrapper, "more lore");
    expect(mockSearchTaddy.mock.lastCall?.[1]?.excludedShowUuids).toEqual([
      "spam-1",
    ]);
  });
});

describe("SearchPage seen shows", () => {
  beforeEach(async () => {
    localStorage.clear();
    mockSearchTaddy.mockReset();
    await clearSearchCacheDb();
  });

  it("hides a show as soon as it is marked seen", async () => {
    const wrapper = await mountAndSearch();

    await wrapper
      .findAll("button")
      .find((b) => b.text() === "Mark show as seen")
      ?.trigger("click");

    expect(wrapper.text()).not.toContain("Saved episode title");
  });

  it("replaces the button with a label that revokes the seen status", async () => {
    const wrapper = await mountAndSearch();
    const hideSeen = wrapper
      .findAll("label")
      .find((label) => label.text().includes("marked as seen"));
    await hideSeen?.find("input").setValue(false);
    const markButton = () =>
      wrapper.findAll("button").find((b) => b.text() === "Mark show as seen");

    await markButton()?.trigger("click");
    expect(markButton()).toBeUndefined();
    expect(getSeenShowUuids().has("show-1")).toBe(true);

    await wrapper.find(".seen-badge").trigger("click");
    expect(wrapper.find(".seen-badge").exists()).toBe(false);
    expect(markButton()).toBeDefined();
    expect(getSeenShowUuids().has("show-1")).toBe(false);
  });
});
