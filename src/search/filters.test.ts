import { describe, expect, it } from "vitest";
import {
  filterEpisodes,
  localDateEndToEpochSeconds,
  localDateStartToEpochSeconds,
  meetsMinimumPopularity,
  popularityRankValue,
  publishedBounds,
} from "./filters";
import type { PodcastEpisodeResult } from "../types";

describe("date boundaries", () => {
  it("uses local start and end of day", () => {
    const start = localDateStartToEpochSeconds("2024-11-03");
    const end = localDateEndToEpochSeconds("2024-11-05");
    expect(end).toBeGreaterThan(start);
    expect(new Date(start * 1000).getDate()).toBe(3);
    expect(new Date(end * 1000).getDate()).toBe(5);
  });
});

describe("publishedBounds", () => {
  const nowMs = 1_000_000_000;

  it("ignores custom dates for all time", () => {
    expect(
      publishedBounds("ALL_TIME", "2024-11-03", "2024-11-05", nowMs),
    ).toEqual({});
  });

  it.each([
    ["LAST_HOUR", 3_600],
    ["LAST_DAY", 86_400],
    ["LAST_WEEK", 604_800],
  ] as const)("counts %s back from now", (range, seconds) => {
    expect(publishedBounds(range, "2024-11-03", "2024-11-05", nowMs)).toEqual({
      publishedAfter: 1_000_000 - seconds,
    });
  });

  it("uses whichever custom dates are filled in", () => {
    expect(publishedBounds("CUSTOM", "2024-11-03", "", nowMs)).toEqual({
      publishedAfter: localDateStartToEpochSeconds("2024-11-03"),
    });
    expect(publishedBounds("CUSTOM", "", "2024-11-05", nowMs)).toEqual({
      publishedBefore: localDateEndToEpochSeconds("2024-11-05"),
    });
  });
});

describe("popularity filter", () => {
  it("ranks smaller TOP numbers as more popular", () => {
    expect(popularityRankValue("TOP_200")).toBeLessThan(
      popularityRankValue("TOP_1000"),
    );
    expect(meetsMinimumPopularity("TOP_200", "TOP_1000")).toBe(true);
    expect(meetsMinimumPopularity("TOP_5000", "TOP_1000")).toBe(false);
  });
});

describe("seen shows filter", () => {
  it("hides episodes from seen shows", () => {
    const episodes: PodcastEpisodeResult[] = [
      {
        uuid: "e1",
        name: "A",
        podcastSeries: {
          uuid: "s1",
          name: "Show 1",
          popularityRank: "TOP_200",
        },
      },
      {
        uuid: "e2",
        name: "B",
        podcastSeries: {
          uuid: "s2",
          name: "Show 2",
          popularityRank: "TOP_200",
        },
      },
    ];
    const seen = new Set(["s1"]);
    const { items, hiddenBySeen } = filterEpisodes(
      episodes,
      { hideSeenShows: true },
      seen,
    );
    expect(items).toHaveLength(1);
    expect(items[0].uuid).toBe("e2");
    expect(hiddenBySeen).toBe(1);
  });
});
