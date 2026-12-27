import type { SearchFormState } from "../components/SearchFilters.vue";
import type { TaddySearchResponse } from "../types";

const STORAGE_KEY = "podcast-search-history";
const MAX_ITEMS = 20;

export interface SearchHistoryItem {
  id: string;
  form: SearchFormState;
  searchedAt: number;
  fetchedAt: number;
  data: TaddySearchResponse;
}

function formHistoryKey(form: SearchFormState): string {
  return JSON.stringify(form);
}

function isSearchFormState(value: unknown): value is SearchFormState {
  if (!value || typeof value !== "object") return false;
  const f = value as Record<string, unknown>;
  return (
    typeof f.term === "string" &&
    (f.contentType === "PODCASTEPISODE" || f.contentType === "PODCASTSERIES") &&
    typeof f.matchBy === "string" &&
    typeof f.sortBy === "string" &&
    typeof f.language === "string" &&
    typeof f.genre === "string" &&
    typeof f.publishedRange === "string" &&
    typeof f.publishedFrom === "string" &&
    typeof f.publishedTo === "string" &&
    typeof f.durationMinMinutes === "string" &&
    typeof f.durationMaxMinutes === "string" &&
    typeof f.minPopularity === "string" &&
    typeof f.hideSeenShows === "boolean" &&
    typeof f.isSafeMode === "boolean"
  );
}

function isTaddySearchResponse(value: unknown): value is TaddySearchResponse {
  if (!value || typeof value !== "object") return false;
  const d = value as Record<string, unknown>;
  return Array.isArray(d.podcastEpisodes) && Array.isArray(d.podcastSeries);
}

function parseItem(raw: unknown): SearchHistoryItem | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  if (typeof row.id !== "string" || !row.id) return null;
  if (typeof row.searchedAt !== "number" || !Number.isFinite(row.searchedAt))
    return null;
  if (typeof row.fetchedAt !== "number" || !Number.isFinite(row.fetchedAt))
    return null;
  if (!isSearchFormState(row.form)) return null;
  if (!isTaddySearchResponse(row.data)) return null;
  return {
    id: row.id,
    form: row.form,
    searchedAt: row.searchedAt,
    fetchedAt: row.fetchedAt,
    data: row.data,
  };
}

function readRawList(): SearchHistoryItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(parseItem)
      .filter((item): item is SearchHistoryItem => item !== null);
  } catch {
    return [];
  }
}

function tryPersist(items: SearchHistoryItem[]): SearchHistoryItem[] {
  const previous = readRawList();
  let working = [...items];
  while (working.length > 0) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(working));
      return working;
    } catch {
      working = working.slice(0, -1);
    }
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(previous));
  } catch {
    // keep in-memory state only; search still works
  }
  return previous;
}

export function loadSearchHistory(): SearchHistoryItem[] {
  return readRawList();
}

export function addSearchHistoryItem(
  item: Omit<SearchHistoryItem, "id">,
): SearchHistoryItem[] {
  const key = formHistoryKey(item.form);
  const existing = readRawList();
  const withoutDuplicate = existing.filter(
    (row) => formHistoryKey(row.form) !== key,
  );
  const duplicate = existing.find((row) => formHistoryKey(row.form) === key);

  const entry: SearchHistoryItem = {
    id: duplicate?.id ?? crypto.randomUUID(),
    ...item,
  };

  let next = [entry, ...withoutDuplicate];
  if (next.length > MAX_ITEMS) {
    next = next.slice(0, MAX_ITEMS);
  }
  return tryPersist(next);
}

export function removeSearchHistoryItem(id: string): SearchHistoryItem[] {
  const next = readRawList().filter((row) => row.id !== id);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    return readRawList();
  }
  return next;
}
