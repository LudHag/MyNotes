import { describe, expect, it } from "vitest";
import { buildSearchQuery, parseSearchResponse, TaddyApiError } from "./taddy";
import type { Genre } from "../search/genres";

describe("buildSearchQuery", () => {
  it("includes episode date and duration filters", () => {
    const q = buildSearchQuery({
      term: "space exploration",
      contentType: "PODCASTEPISODE",
      matchBy: "ALL_TERMS",
      sortBy: "POPULARITY",
      page: 2,
      publishedAfter: 100,
      publishedBefore: 200,
      durationMin: 600,
      durationMax: 3600,
      isSafeMode: true,
    });
    expect(q).toContain("filterForPublishedAfter:100");
    expect(q).toContain("filterForPublishedBefore:200");
    expect(q).toContain("filterForDurationGreaterThan:600");
    expect(q).toContain("filterForDurationLessThan:3600");
    expect(q).toContain("page:2");
    expect(q).toContain("podcastEpisodes");
  });

  it.each(["PODCASTEPISODE", "PODCASTSERIES"] as const)(
    "requests the responseDetails id for %s searches",
    (contentType) => {
      const q = buildSearchQuery({
        term: "news",
        contentType,
        matchBy: "MOST_TERMS",
        sortBy: "EXACTNESS",
        page: 1,
        isSafeMode: false,
      });
      expect(q).toContain("responseDetails { id totalCount pagesCount }");
    },
  );

  it("requests genres and the latest episode for podcasts", () => {
    const q = buildSearchQuery({
      term: "news",
      contentType: "PODCASTSERIES",
      matchBy: "MOST_TERMS",
      sortBy: "EXACTNESS",
      page: 1,
      isSafeMode: false,
    });
    expect(q).toContain("genres");
    expect(q).toContain(
      "episodes(limitPerPage:1 sortOrder:LATEST) { uuid datePublished }",
    );
  });

  it.each(["ENGLISH", "SWEDISH"] as const)(
    "sends %s as an unquoted enum",
    (language) => {
      const q = buildSearchQuery({
        term: "news",
        contentType: "PODCASTEPISODE",
        matchBy: "MOST_TERMS",
        sortBy: "EXACTNESS",
        page: 1,
        language,
        isSafeMode: false,
      });
      expect(q).toContain(`filterForLanguages:${language} `);
    },
  );

  it("omits the language filter by default", () => {
    const q = buildSearchQuery({
      term: "news",
      contentType: "PODCASTEPISODE",
      matchBy: "MOST_TERMS",
      sortBy: "EXACTNESS",
      page: 1,
      isSafeMode: false,
    });
    expect(q).not.toContain("filterForLanguages");
  });

  it("sends the genre as an unquoted enum", () => {
    const q = buildSearchQuery({
      term: "news",
      contentType: "PODCASTEPISODE",
      matchBy: "MOST_TERMS",
      sortBy: "EXACTNESS",
      page: 1,
      genre: "PODCASTSERIES_NEWS_DAILY_NEWS",
      isSafeMode: false,
    });
    expect(q).toContain("filterForGenres:[PODCASTSERIES_NEWS_DAILY_NEWS] ");
  });

  it("leaves unknown genres out of the query", () => {
    const q = buildSearchQuery({
      term: "news",
      contentType: "PODCASTEPISODE",
      matchBy: "MOST_TERMS",
      sortBy: "EXACTNESS",
      page: 1,
      genre: "NEWS" as Genre,
      isSafeMode: false,
    });
    expect(q).not.toContain("filterForGenres");
  });

  it("excludes blocked shows in the search itself", () => {
    const q = buildSearchQuery({
      term: "news",
      contentType: "PODCASTEPISODE",
      matchBy: "MOST_TERMS",
      sortBy: "EXACTNESS",
      page: 1,
      excludedShowUuids: ["a", 'b"c'],
      isSafeMode: false,
    });
    expect(q).toContain('filterForNotInSeriesUuids:["a","b\\"c"]');
  });

  it("escapes quotes in search terms", () => {
    const q = buildSearchQuery({
      term: 'say "hello"',
      contentType: "PODCASTSERIES",
      matchBy: "MOST_TERMS",
      sortBy: "EXACTNESS",
      page: 1,
      isSafeMode: false,
    });
    expect(q).toContain('say \\"hello\\"');
  });
});

describe("parseSearchResponse", () => {
  it("throws TaddyApiError with API code", () => {
    expect(() =>
      parseSearchResponse({
        errors: [{ message: "bad key", code: "API_KEY_INVALID" }],
      }),
    ).toThrow(TaddyApiError);

    try {
      parseSearchResponse({
        errors: [{ message: "bad key", code: "API_KEY_INVALID" }],
      });
    } catch (e) {
      expect(e).toBeInstanceOf(TaddyApiError);
      expect((e as TaddyApiError).code).toBe("API_KEY_INVALID");
    }
  });

  it("returns normalized search payload", () => {
    const data = parseSearchResponse({
      data: {
        search: {
          searchId: "abc",
          podcastEpisodes: [{ uuid: "1", name: "Ep" }],
          podcastSeries: [],
          responseDetails: { totalCount: 1, pagesCount: 1 },
        },
      },
    });
    expect(data.searchId).toBe("abc");
    expect(data.podcastEpisodes).toHaveLength(1);
    expect(data.responseDetails?.totalCount).toBe(1);
  });
});
