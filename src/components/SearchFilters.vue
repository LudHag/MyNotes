<script setup lang="ts">
import type { PublishedRange } from "../search/filters";
import { GENRE_GROUPS, type Genre } from "../search/genres";
import {
  POPULARITY_RANKS,
  type PopularityRank,
  type SearchContentType,
  type SearchLanguage,
  type SearchMatchBy,
  type SearchSortBy,
} from "../types";

export interface SearchFormState {
  term: string;
  contentType: SearchContentType;
  matchBy: SearchMatchBy;
  sortBy: SearchSortBy;
  language: SearchLanguage | "";
  genre: Genre | "";
  publishedRange: PublishedRange;
  publishedFrom: string;
  publishedTo: string;
  durationMinMinutes: string;
  durationMaxMinutes: string;
  minPopularity: PopularityRank | "";
  hideSeenShows: boolean;
  isSafeMode: boolean;
}

const PUBLISHED_RANGE_OPTIONS: { value: PublishedRange; label: string }[] = [
  { value: "ALL_TIME", label: "All time" },
  { value: "LAST_HOUR", label: "Last hour" },
  { value: "LAST_DAY", label: "Last day" },
  { value: "LAST_WEEK", label: "Last week" },
  { value: "CUSTOM", label: "Custom dates" },
];

const model = defineModel<SearchFormState>({ required: true });

defineProps<{
  disabled?: boolean;
}>();

const emit = defineEmits<{
  search: [];
}>();
</script>

<template>
  <form class="filters stack" @submit.prevent="emit('search')">
    <fieldset class="type-toggle">
      <label>
        <input
          v-model="model.contentType"
          type="radio"
          value="PODCASTEPISODE"
          :disabled="disabled"
        />
        Episodes
      </label>
      <label>
        <input
          v-model="model.contentType"
          type="radio"
          value="PODCASTSERIES"
          :disabled="disabled"
        />
        Podcasts
      </label>
    </fieldset>

    <label>
      <span>Search</span>
      <input v-model="model.term" type="search" required :disabled="disabled" />
    </label>

    <div class="row">
      <label>
        <span>Match</span>
        <select v-model="model.matchBy" :disabled="disabled">
          <option value="MOST_TERMS">Any words</option>
          <option value="ALL_TERMS">All words</option>
          <option value="EXACT_PHRASE">Exact phrase</option>
        </select>
      </label>
      <label>
        <span>Sort</span>
        <select v-model="model.sortBy" :disabled="disabled">
          <option value="EXACTNESS">Best match</option>
          <option value="POPULARITY">Popularity</option>
        </select>
      </label>
    </div>

    <div class="row">
      <label>
        <span>Language</span>
        <select v-model="model.language" :disabled="disabled">
          <option value="">Any</option>
          <option value="ENGLISH">English</option>
          <option value="SWEDISH">Swedish</option>
        </select>
      </label>
      <label>
        <span>Genre</span>
        <select v-model="model.genre" :disabled="disabled">
          <option value="">Any</option>
          <optgroup
            v-for="group in GENRE_GROUPS"
            :key="group.label"
            :label="group.label"
          >
            <option
              v-for="option in group.options"
              :key="option.value"
              :value="option.value"
            >
              {{ option.label }}
            </option>
          </optgroup>
        </select>
      </label>
    </div>

    <template v-if="model.contentType === 'PODCASTEPISODE'">
      <fieldset class="published-range">
        <legend>Published</legend>
        <label v-for="option in PUBLISHED_RANGE_OPTIONS" :key="option.value">
          <input
            v-model="model.publishedRange"
            type="radio"
            name="published-range"
            :value="option.value"
            :disabled="disabled"
          />
          {{ option.label }}
        </label>
      </fieldset>
      <div v-if="model.publishedRange === 'CUSTOM'" class="row">
        <label>
          <span>Published from</span>
          <input
            v-model="model.publishedFrom"
            type="date"
            :disabled="disabled"
          />
        </label>
        <label>
          <span>Published to</span>
          <input v-model="model.publishedTo" type="date" :disabled="disabled" />
        </label>
      </div>
      <div class="row">
        <label>
          <span>Min duration (min)</span>
          <input
            v-model="model.durationMinMinutes"
            type="number"
            min="0"
            :disabled="disabled"
          />
        </label>
        <label>
          <span>Max duration (min)</span>
          <input
            v-model="model.durationMaxMinutes"
            type="number"
            min="0"
            :disabled="disabled"
          />
        </label>
      </div>
    </template>

    <label>
      <span>Min show popularity (tier)</span>
      <select v-model="model.minPopularity" :disabled="disabled">
        <option value="">Any</option>
        <option v-for="tier in POPULARITY_RANKS" :key="tier" :value="tier">
          {{ tier.replace("TOP_", "Top ") }}
        </option>
      </select>
    </label>

    <label class="checkbox">
      <input
        v-model="model.hideSeenShows"
        type="checkbox"
        :disabled="disabled"
      />
      Hide shows I’ve marked as seen
    </label>

    <label class="checkbox">
      <input v-model="model.isSafeMode" type="checkbox" :disabled="disabled" />
      Safe mode (no explicit content)
    </label>

    <button type="submit" class="primary" :disabled="disabled">Search</button>
  </form>
</template>
