<script setup lang="ts">
import { computed, ref } from "vue";
import SearchFilters, { type SearchFormState } from "./SearchFilters.vue";
import SearchHistory from "./SearchHistory.vue";
import ResultCard from "./ResultCard.vue";
import BlockedShows from "./BlockedShows.vue";
import {
  filterEpisodes,
  filterPodcastSeries,
  publishedBounds,
} from "../search/filters";
import {
  buildCacheKey,
  deleteCachedPagesForKey,
  getCachedPage,
  setCachedPage,
} from "../services/searchCache";
import {
  getSeenShowUuids,
  markShowSeen,
  unmarkShowSeen,
} from "../services/seenShows";
import {
  blockShow,
  isSpamShowName,
  loadBlockedShows,
  unblockShow,
  type BlockedShow,
} from "../services/blockedShows";
import {
  addSearchHistoryItem,
  loadSearchHistory,
  removeSearchHistoryItem,
  type SearchHistoryItem,
} from "../services/searchHistory";
import { TaddyApiError, searchTaddy } from "../services/taddy";
import type {
  ClientSearchFilters,
  PodcastEpisodeResult,
  PodcastSeriesResult,
  TaddyCredentials,
  TaddySearchRequest,
  TaddySearchResponse,
} from "../types";
import { formatCacheAge } from "../utils/format";

const props = defineProps<{
  credentials: TaddyCredentials;
}>();

const emit = defineEmits<{
  changeKey: [];
  authInvalid: [];
}>();

const MAX_PAGE = 20;

const form = ref<SearchFormState>({
  term: "",
  contentType: "PODCASTEPISODE",
  matchBy: "EXACT_PHRASE",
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
});

const page = ref(1);
const loading = ref(false);
const error = ref<string | null>(null);
const fetchedAt = ref<number | null>(null);
const fromCache = ref(false);
const rawEpisodes = ref<PodcastEpisodeResult[]>([]);
const rawSeries = ref<PodcastSeriesResult[]>([]);
const totalCount = ref<number | null>(null);
const pagesCount = ref<number | null>(null);
const lastCacheKey = ref<string | null>(null);
const seenShowUuids = ref(getSeenShowUuids());
const historyItems = ref(loadSearchHistory());
const blockedShows = ref(loadBlockedShows());
// Fixed per search, so paging keeps the same "last hour/day/week" window and can use the cache.
const searchedAt = ref(Date.now());

function cloneForm(state: SearchFormState): SearchFormState {
  return JSON.parse(JSON.stringify(state)) as SearchFormState;
}

function persistHistory(result: {
  data: TaddySearchResponse;
  fetchedAt: number;
}) {
  historyItems.value = addSearchHistoryItem({
    form: cloneForm(form.value),
    searchedAt: searchedAt.value,
    fetchedAt: result.fetchedAt,
    data: result.data,
  });
}

function parseDurationMinutes(value: string): number | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const n = Number(trimmed);
  if (!Number.isFinite(n) || n < 0) return undefined;
  return Math.floor(n * 60);
}

function buildTaddyRequest(targetPage: number): TaddySearchRequest {
  return {
    term: form.value.term,
    contentType: form.value.contentType,
    matchBy: form.value.matchBy,
    sortBy: form.value.sortBy,
    page: targetPage,
    language: form.value.language || undefined,
    genre: form.value.genre || undefined,
    ...publishedBounds(
      form.value.publishedRange,
      form.value.publishedFrom,
      form.value.publishedTo,
      searchedAt.value,
    ),
    durationMin: parseDurationMinutes(form.value.durationMinMinutes),
    durationMax: parseDurationMinutes(form.value.durationMaxMinutes),
    excludedShowUuids: blockedShows.value.map((show) => show.uuid),
    isSafeMode: form.value.isSafeMode,
  };
}

const clientFilters = computed<ClientSearchFilters>(() => ({
  minPopularity: form.value.minPopularity || undefined,
  hideSeenShows: form.value.hideSeenShows,
  blockedShowUuids: new Set(blockedShows.value.map((show) => show.uuid)),
}));

const filtered = computed(() => {
  if (form.value.contentType === "PODCASTEPISODE") {
    return {
      ...filterEpisodes(
        rawEpisodes.value,
        clientFilters.value,
        seenShowUuids.value,
      ),
      kind: "episode" as const,
    };
  }
  return {
    ...filterPodcastSeries(
      rawSeries.value,
      clientFilters.value,
      seenShowUuids.value,
    ),
    kind: "series" as const,
  };
});

const canPrev = computed(() => page.value > 1 && !loading.value);
const canNext = computed(() => {
  if (loading.value) return false;
  const maxPages = pagesCount.value ?? MAX_PAGE;
  return page.value < Math.min(maxPages, MAX_PAGE);
});

function onBlockShow(show: BlockedShow) {
  blockedShows.value = blockShow(show);
}

function onUnblockShow(uuid: string) {
  blockedShows.value = unblockShow(uuid);
}

function blockSpamShows(data: TaddySearchResponse) {
  const shows = [
    ...data.podcastSeries,
    ...data.podcastEpisodes.flatMap((episode) => episode.podcastSeries ?? []),
  ];
  shows.filter((show) => isSpamShowName(show.name ?? "")).forEach(onBlockShow);
}

function applyResponse(data: TaddySearchResponse) {
  rawEpisodes.value = data.podcastEpisodes;
  rawSeries.value = data.podcastSeries;
  blockSpamShows(data);
  totalCount.value = data.responseDetails?.totalCount ?? null;
  pagesCount.value = data.responseDetails?.pagesCount ?? null;
}

async function fetchPage(
  targetPage: number,
  options: { skipCache?: boolean } = {},
): Promise<{ data: TaddySearchResponse; fetchedAt: number } | null> {
  error.value = null;
  const request = buildTaddyRequest(targetPage);
  const cacheKey = buildCacheKey(request);
  lastCacheKey.value = cacheKey;

  if (!options.skipCache) {
    const cached = await getCachedPage(cacheKey, targetPage);
    if (cached) {
      applyResponse(cached.data);
      fetchedAt.value = cached.fetchedAt;
      fromCache.value = true;
      page.value = targetPage;
      return { data: cached.data, fetchedAt: cached.fetchedAt };
    }
  }

  loading.value = true;
  fromCache.value = false;
  try {
    const data = await searchTaddy(props.credentials, request);
    applyResponse(data);
    const now = Date.now();
    fetchedAt.value = now;
    await setCachedPage({
      cacheKey,
      page: targetPage,
      fetchedAt: now,
      data,
    });
    page.value = targetPage;
    return { data, fetchedAt: now };
  } catch (e) {
    if (e instanceof TaddyApiError) {
      error.value = e.message;
      if (e.code === "API_KEY_INVALID") {
        emit("authInvalid");
      }
    } else {
      error.value = "Search failed. Try again.";
    }
    return null;
  } finally {
    loading.value = false;
  }
}

async function onSearch() {
  searchedAt.value = Date.now();
  page.value = 1;
  const result = await fetchPage(1);
  if (result) {
    persistHistory(result);
  }
}

async function onRefresh() {
  if (!lastCacheKey.value) return;
  await deleteCachedPagesForKey(lastCacheKey.value);
  searchedAt.value = Date.now();
  const result = await fetchPage(page.value, { skipCache: true });
  if (result && page.value === 1) {
    persistHistory(result);
  }
}

function onSelectHistory(item: SearchHistoryItem) {
  form.value = cloneForm(item.form);
  searchedAt.value = item.searchedAt;
  fetchedAt.value = item.fetchedAt;
  fromCache.value = true;
  applyResponse(item.data);
  page.value = 1;
  error.value = null;
  loading.value = false;
  lastCacheKey.value = buildCacheKey(buildTaddyRequest(1));
}

function onRemoveHistory(id: string) {
  historyItems.value = removeSearchHistoryItem(id);
}

function onPrev() {
  if (!canPrev.value) return;
  void fetchPage(page.value - 1);
}

function onNext() {
  if (!canNext.value) return;
  void fetchPage(page.value + 1);
}

function onMarkSeen(showUuid: string) {
  seenShowUuids.value = markShowSeen(showUuid);
}

function onUnmarkSeen(showUuid: string) {
  seenShowUuids.value = unmarkShowSeen(showUuid);
}
</script>

<template>
  <div class="search-layout">
    <header class="top-bar">
      <div>
        <h1>Podcast search</h1>
        <p class="lede">
          Search Taddy’s episode and podcast catalog from your browser.
        </p>
      </div>
      <button type="button" class="ghost" @click="emit('changeKey')">
        Change API key
      </button>
    </header>

    <div class="search-grid">
      <aside class="panel">
        <SearchFilters v-model="form" :disabled="loading" @search="onSearch" />
      </aside>

      <section class="panel results">
        <div v-if="error" class="error" role="alert">{{ error }}</div>

        <div v-if="fetchedAt !== null" class="cache-line">
          <span
            >{{ fromCache ? "Cached" : "Fresh" }} ·
            {{ formatCacheAge(fetchedAt) }}</span
          >
          <button
            type="button"
            class="ghost"
            :disabled="loading"
            @click="onRefresh"
          >
            Refresh
          </button>
        </div>

        <p v-if="totalCount !== null" class="meta">
          Taddy reports {{ totalCount }} matches (up to
          {{ Math.min(pagesCount ?? MAX_PAGE, MAX_PAGE) }}
          pages).
          <span v-if="filtered.hiddenByPopularity || filtered.hiddenBySeen">
            Hidden on this page:
            <span v-if="filtered.hiddenByPopularity"
              >{{ filtered.hiddenByPopularity }} by popularity</span
            >
            <span v-if="filtered.hiddenByPopularity && filtered.hiddenBySeen"
              >,</span
            >
            <span v-if="filtered.hiddenBySeen"
              >{{ filtered.hiddenBySeen }} seen shows</span
            >.
          </span>
        </p>

        <p v-if="loading" class="meta">Loading…</p>

        <template v-if="filtered.kind === 'episode'">
          <ResultCard
            v-for="ep in filtered.items"
            :key="ep.uuid"
            :episode="ep"
            :seen-show-uuids="seenShowUuids"
            @mark-seen="onMarkSeen"
            @unmark-seen="onUnmarkSeen"
            @block="onBlockShow"
          />
          <p
            v-if="!loading && fetchedAt !== null && filtered.items.length === 0"
            class="meta"
          >
            No episodes on this page after filters.
          </p>
        </template>

        <template v-else>
          <ResultCard
            v-for="s in filtered.items"
            :key="s.uuid"
            :series="s"
            :seen-show-uuids="seenShowUuids"
            @mark-seen="onMarkSeen"
            @unmark-seen="onUnmarkSeen"
            @block="onBlockShow"
          />
          <p
            v-if="!loading && fetchedAt !== null && filtered.items.length === 0"
            class="meta"
          >
            No podcasts on this page after filters.
          </p>
        </template>

        <nav v-if="fetchedAt !== null" class="pager">
          <button type="button" :disabled="!canPrev" @click="onPrev">
            Previous
          </button>
          <span>Page {{ page }}</span>
          <button type="button" :disabled="!canNext" @click="onNext">
            Next
          </button>
        </nav>
      </section>

      <aside class="panel history-panel">
        <SearchHistory
          :items="historyItems"
          :disabled="loading"
          @select="onSelectHistory"
          @remove="onRemoveHistory"
        />
        <BlockedShows :shows="blockedShows" @unblock="onUnblockShow" />
      </aside>
    </div>
  </div>
</template>
