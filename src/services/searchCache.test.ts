import { describe, expect, it } from "vitest";
import { buildCacheKey, getCachedPage, setCachedPage } from "./searchCache";
import type { TaddySearchRequest } from "../types";

const baseRequest: TaddySearchRequest = {
  term: "climate",
  contentType: "PODCASTEPISODE",
  matchBy: "MOST_TERMS",
  sortBy: "EXACTNESS",
  page: 1,
  isSafeMode: false,
};

describe("search cache", () => {
  it("builds stable cache keys without page", () => {
    const key1 = buildCacheKey({ ...baseRequest, page: 1 });
    const key2 = buildCacheKey({ ...baseRequest, page: 5 });
    expect(key1).toBe(key2);
  });

  it("stores and reads pages", async () => {
    const cacheKey = buildCacheKey(baseRequest);
    await setCachedPage({
      cacheKey,
      page: 1,
      fetchedAt: Date.now(),
      data: {
        podcastEpisodes: [{ uuid: "x", name: "Test" }],
        podcastSeries: [],
        responseDetails: { totalCount: 1, pagesCount: 1 },
      },
    });
    const row = await getCachedPage(cacheKey, 1);
    expect(row?.data.podcastEpisodes[0].name).toBe("Test");
  });
});
