<script setup lang="ts">
import { computed } from 'vue'
import type { PodcastEpisodeResult, PodcastSeriesResult } from '../types'
import { stripHtml } from '../utils/html'
import { formatDuration, formatEpochSeconds } from '../utils/format'
import { isSafeHttpUrl } from '../utils/url'
import { isShowSeen, markShowSeen } from '../services/seenShows'

const props = defineProps<{
  episode?: PodcastEpisodeResult | null
  series?: PodcastSeriesResult | null
}>()

const emit = defineEmits<{
  seenChanged: []
}>()

const isEpisode = computed(() => Boolean(props.episode))

const title = computed(() => props.episode?.name ?? props.series?.name ?? 'Untitled')

const showName = computed(() => props.episode?.podcastSeries?.name ?? null)

const showUuid = computed(
  () => props.episode?.podcastSeries?.uuid ?? props.series?.uuid ?? null,
)

const popularity = computed(
  () =>
    props.episode?.podcastSeries?.popularityRank ?? props.series?.popularityRank ?? null,
)

const descriptionText = computed(() => {
  const raw = props.episode?.description ?? props.series?.description ?? ''
  return stripHtml(raw)
})

const pageUrl = computed(() => {
  const candidate = props.episode?.websiteUrl ?? props.series?.websiteUrl ?? null
  return isSafeHttpUrl(candidate) ? candidate : null
})

const audioUrl = computed(() => {
  const candidate = props.episode?.audioUrl ?? null
  return isSafeHttpUrl(candidate) ? candidate : null
})

const seen = computed(() => (showUuid.value ? isShowSeen(showUuid.value) : false))

function onMarkSeen() {
  if (!showUuid.value) return
  markShowSeen(showUuid.value)
  emit('seenChanged')
}
</script>

<template>
  <article class="result-card">
    <header>
      <h2>{{ title }}</h2>
      <p v-if="isEpisode && showName" class="meta show-name">{{ showName }}</p>
      <p class="meta">
        <span v-if="isEpisode && episode?.datePublished">
          {{ formatEpochSeconds(episode.datePublished) }}
        </span>
        <span v-if="isEpisode && episode?.duration"> · {{ formatDuration(episode.duration) }}</span>
        <span v-if="popularity"> · {{ popularity.replace('TOP_', 'Top ') }}</span>
      </p>
    </header>
    <p v-if="descriptionText" class="description">{{ descriptionText }}</p>
    <div class="actions">
      <a v-if="pageUrl" :href="pageUrl" target="_blank" rel="noopener noreferrer">Open page</a>
      <button v-if="showUuid && !seen" type="button" class="ghost" @click="onMarkSeen">
        Mark show as seen
      </button>
      <span v-else-if="showUuid && seen" class="seen-badge">Show marked seen</span>
    </div>
    <audio v-if="audioUrl" controls :src="audioUrl" preload="none" />
  </article>
</template>