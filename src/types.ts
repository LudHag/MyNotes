import type { Genre } from "./search/genres";

export const POPULARITY_RANKS = [
  "TOP_200",
  "TOP_1000",
  "TOP_2000",
  "TOP_3000",
  "TOP_4000",
  "TOP_5000",
  "TOP_10000",
  "TOP_20000",
  "TOP_50000",
  "TOP_100000",
  "TOP_200000",
] as const;

export type PopularityRank = (typeof POPULARITY_RANKS)[number];

export const SEARCH_LANGUAGES = ["ENGLISH", "SWEDISH"] as const;

export type SearchLanguage = (typeof SEARCH_LANGUAGES)[number];

export type SearchContentType = "PODCASTEPISODE" | "PODCASTSERIES";
export type SearchMatchBy = "EXACT_PHRASE" | "ALL_TERMS" | "MOST_TERMS";
export type SearchSortBy = "EXACTNESS" | "POPULARITY";

export interface TaddyCredentials {
  userId: string;
  apiKey: string;
}

export interface TaddySearchRequest {
  term: string;
  contentType: SearchContentType;
  matchBy: SearchMatchBy;
  sortBy: SearchSortBy;
  page: number;
  language?: SearchLanguage;
  genre?: Genre;
  publishedAfter?: number;
  publishedBefore?: number;
  durationMin?: number;
  durationMax?: number;
  excludedShowUuids?: string[];
  isSafeMode: boolean;
}

export interface PodcastSeriesSummary {
  uuid: string;
  name: string;
  popularityRank?: PopularityRank | null;
  imageUrl?: string | null;
  description?: string | null;
  websiteUrl?: string | null;
  rssUrl?: string | null;
}

export interface PodcastEpisodeResult {
  uuid: string;
  name: string;
  description?: string | null;
  datePublished?: number | null;
  duration?: number | null;
  audioUrl?: string | null;
  websiteUrl?: string | null;
  podcastSeries?: PodcastSeriesSummary | null;
}

export interface PodcastSeriesResult {
  uuid: string;
  name: string;
  description?: string | null;
  popularityRank?: PopularityRank | null;
  imageUrl?: string | null;
  websiteUrl?: string | null;
  rssUrl?: string | null;
  genres?: string[] | null;
  /** Only the latest episode is requested. */
  episodes?: { datePublished?: number | null }[] | null;
}

export interface SearchResponseDetails {
  totalCount?: number | null;
  pagesCount?: number | null;
}

export interface TaddySearchResponse {
  searchId?: string | null;
  podcastEpisodes: PodcastEpisodeResult[];
  podcastSeries: PodcastSeriesResult[];
  responseDetails?: SearchResponseDetails | null;
}

export interface ClientSearchFilters {
  minPopularity?: PopularityRank;
  hideSeenShows: boolean;
  blockedShowUuids?: Set<string>;
}
