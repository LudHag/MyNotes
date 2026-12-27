import { isGenre, type Genre } from "../search/genres";
import {
  SEARCH_LANGUAGES,
  type SearchLanguage,
  type TaddyCredentials,
  type TaddySearchRequest,
  type TaddySearchResponse,
} from "../types";

const TADDY_API = "https://api.taddy.org";

export class TaddyApiError extends Error {
  readonly code: string;

  constructor(message: string, code: string) {
    super(message);
    this.name = "TaddyApiError";
    this.code = code;
  }
}

function escapeGraphqlString(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

function optionalIntArg(name: string, value: number | undefined): string {
  if (value === undefined || Number.isNaN(value)) return "";
  return `${name}:${Math.floor(value)} `;
}

function optionalStringListArg(
  name: string,
  values: string[] | undefined,
): string {
  if (!values?.length) return "";
  const quoted = values.map((value) => `"${escapeGraphqlString(value)}"`);
  return `${name}:[${quoted.join(",")}] `;
}

// Enum values are sent unquoted, so only known values may reach the query.
function languageArg(language: SearchLanguage | undefined): string {
  if (!language || !SEARCH_LANGUAGES.includes(language)) return "";
  return `filterForLanguages:${language} `;
}

function genreArg(genre: Genre | undefined): string {
  if (!genre || !isGenre(genre)) return "";
  return `filterForGenres:[${genre}] `;
}

export function buildSearchQuery(request: TaddySearchRequest): string {
  const term = escapeGraphqlString(request.term.trim());
  const args = [
    `term:"${term}"`,
    `filterForTypes:${request.contentType}`,
    `page:${request.page}`,
    `limitPerPage:25`,
    `sortBy:${request.sortBy}`,
    `matchBy:${request.matchBy}`,
    `isSafeMode:${request.isSafeMode}`,
    languageArg(request.language),
    genreArg(request.genre),
    optionalStringListArg(
      "filterForNotInSeriesUuids",
      request.excludedShowUuids,
    ),
    optionalIntArg("filterForPublishedAfter", request.publishedAfter),
    optionalIntArg("filterForPublishedBefore", request.publishedBefore),
    optionalIntArg("filterForDurationGreaterThan", request.durationMin),
    optionalIntArg("filterForDurationLessThan", request.durationMax),
  ]
    .filter(Boolean)
    .join(" ");

  const episodeFields = `
    uuid
    name
    description
    datePublished
    duration
    audioUrl
    websiteUrl
    podcastSeries {
      uuid
      name
      popularityRank
      imageUrl
      websiteUrl
      rssUrl
    }
  `;

  const seriesFields = `
    uuid
    name
    description
    popularityRank
    imageUrl
    websiteUrl
    rssUrl
    genres
    episodes(limitPerPage:1 sortOrder:LATEST) { uuid datePublished }
  `;

  if (request.contentType === "PODCASTEPISODE") {
    return `{
      search(${args}) {
        searchId
        podcastEpisodes { ${episodeFields} }
        responseDetails { id totalCount pagesCount }
      }
    }`;
  }

  return `{
    search(${args}) {
      searchId
      podcastSeries { ${seriesFields} }
      responseDetails { id totalCount pagesCount }
    }
  }`;
}

export function parseSearchResponse(payload: unknown): TaddySearchResponse {
  if (!payload || typeof payload !== "object") {
    throw new TaddyApiError(
      "Unexpected response from Taddy.",
      "INVALID_RESPONSE",
    );
  }

  const root = payload as {
    data?: { search?: TaddySearchResponse };
    errors?: { message?: string; code?: string }[];
  };

  if (root.errors?.length) {
    const first = root.errors[0];
    const code = first.code ?? "TADDY_ERROR";
    throw new TaddyApiError(first.message ?? "Taddy API error.", code);
  }

  const search = root.data?.search;
  if (!search) {
    throw new TaddyApiError(
      "Missing search data in response.",
      "INVALID_RESPONSE",
    );
  }

  return {
    searchId: search.searchId ?? null,
    podcastEpisodes: search.podcastEpisodes ?? [],
    podcastSeries: search.podcastSeries ?? [],
    responseDetails: search.responseDetails ?? null,
  };
}

export async function taddyRequest(
  credentials: TaddyCredentials,
  query: string,
): Promise<unknown> {
  const response = await fetch(TADDY_API, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-USER-ID": credentials.userId.trim(),
      "X-API-KEY": credentials.apiKey.trim(),
    },
    body: JSON.stringify({ query }),
  });

  const body = (await response.json()) as unknown;

  if (!response.ok && body && typeof body === "object" && "errors" in body) {
    parseSearchResponse(body);
  }

  if (!response.ok) {
    throw new TaddyApiError(
      `HTTP ${response.status} from Taddy.`,
      "HTTP_ERROR",
    );
  }

  return body;
}

export async function validateCredentials(
  credentials: TaddyCredentials,
): Promise<void> {
  const query = buildSearchQuery({
    term: "podcast",
    contentType: "PODCASTSERIES",
    matchBy: "MOST_TERMS",
    sortBy: "EXACTNESS",
    page: 1,
    isSafeMode: false,
  });
  parseSearchResponse(await taddyRequest(credentials, query));
}

export async function searchTaddy(
  credentials: TaddyCredentials,
  request: TaddySearchRequest,
): Promise<TaddySearchResponse> {
  const query = buildSearchQuery(request);
  return parseSearchResponse(await taddyRequest(credentials, query));
}
