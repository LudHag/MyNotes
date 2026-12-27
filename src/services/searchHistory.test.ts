import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SearchFormState } from "../components/SearchFilters.vue";
import {
  addSearchHistoryItem,
  loadSearchHistory,
  removeSearchHistoryItem,
  type SearchHistoryItem,
} from "./searchHistory";

const baseForm: SearchFormState = {
  term: "space exploration",
  contentType: "PODCASTEPISODE",
  matchBy: "MOST_TERMS",
  sortBy: "EXACTNESS",
  language: "",
  genre: "",
  publishedRange: "ALL_TIME",
  publishedFrom: "",
  publishedTo: "",
  durationMinMinutes: "",
  durationMaxMinutes: "",
  minPopularity: "",
  hideSeenShows: false,
  isSafeMode: false,
};

const emptyResponse = {
  podcastEpisodes: [],
  podcastSeries: [],
  responseDetails: { totalCount: 0, pagesCount: 1 },
};

function makeItem(
  overrides: Partial<Omit<SearchHistoryItem, "id">> & {
    form?: SearchFormState;
  } = {},
): Omit<SearchHistoryItem, "id"> {
  return {
    form: baseForm,
    searchedAt: 1000,
    fetchedAt: 1000,
    data: emptyResponse,
    ...overrides,
  };
}

describe("searchHistory storage", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("returns empty list when storage is empty", () => {
    expect(loadSearchHistory()).toEqual([]);
  });

  it("saves and loads items newest first", () => {
    addSearchHistoryItem(
      makeItem({ form: { ...baseForm, term: "first" }, searchedAt: 1 }),
    );
    addSearchHistoryItem(
      makeItem({ form: { ...baseForm, term: "second" }, searchedAt: 2 }),
    );
    const list = loadSearchHistory();
    expect(list).toHaveLength(2);
    expect(list[0].form.term).toBe("second");
    expect(list[1].form.term).toBe("first");
  });

  it("caps at 20 items and drops the oldest", () => {
    for (let i = 0; i < 21; i++) {
      addSearchHistoryItem(
        makeItem({ form: { ...baseForm, term: `term-${i}` }, searchedAt: i }),
      );
    }
    const list = loadSearchHistory();
    expect(list).toHaveLength(20);
    expect(list[0].form.term).toBe("term-20");
    expect(list.some((row) => row.form.term === "term-0")).toBe(false);
  });

  it("updates duplicate form in place and moves it to the top", () => {
    const first = addSearchHistoryItem(makeItem({ fetchedAt: 1 }));
    const id = first[0].id;
    addSearchHistoryItem(makeItem({ form: { ...baseForm, term: "other" } }));
    const updated = addSearchHistoryItem(makeItem({ fetchedAt: 99 }));
    expect(updated).toHaveLength(2);
    expect(updated[0].id).toBe(id);
    expect(updated[0].fetchedAt).toBe(99);
    expect(updated[1].form.term).toBe("other");
  });

  it("removes an item by id", () => {
    const list = addSearchHistoryItem(makeItem());
    const id = list[0].id;
    const after = removeSearchHistoryItem(id);
    expect(after).toEqual([]);
    expect(loadSearchHistory()).toEqual([]);
  });

  it("returns empty list for corrupt JSON", () => {
    localStorage.setItem("podcast-search-history", "not-json");
    expect(loadSearchHistory()).toEqual([]);
  });

  it("skips invalid entries when loading", () => {
    localStorage.setItem(
      "podcast-search-history",
      JSON.stringify([
        { id: "x", form: null },
        { id: "ok", ...makeItem() },
      ]),
    );
    const list = loadSearchHistory();
    expect(list).toHaveLength(1);
    expect(list[0].id).toBe("ok");
    expect(list[0].form.term).toBe(baseForm.term);
  });

  it("drops oldest items when storage is full", () => {
    const nativeSetItem = Storage.prototype.setItem;
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    setItem.mockImplementation(function (
      this: Storage,
      key: string,
      value: string,
    ) {
      if (key === "podcast-search-history") {
        const parsed = JSON.parse(value) as unknown[];
        if (parsed.length > 3) {
          throw new DOMException("QuotaExceededError", "QuotaExceededError");
        }
      }
      nativeSetItem.call(this, key, value);
    });

    for (let i = 0; i < 8; i++) {
      addSearchHistoryItem(
        makeItem({ form: { ...baseForm, term: `big-${i}` }, searchedAt: i }),
      );
    }

    const list = loadSearchHistory();
    expect(list.length).toBeLessThanOrEqual(3);
    expect(list.length).toBeGreaterThan(0);
    expect(list[0].form.term).toBe("big-7");
    setItem.mockRestore();
  });
});
