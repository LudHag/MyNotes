<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'
import type { PodcastEpisodeResult, PodcastSeriesResult } from '../types'
import { stripHtml } from '../utils/html'
import { formatDuration, formatEpochSeconds } from '../utils/format'
import { isSafeHttpUrl } from '../utils/url'
import { isShowSeen, markShowSeen } from '../services/seenShows'
import type { BlockedShow } from '../services/blockedShows'

const props = defineProps<{
  episode?: PodcastEpisodeResult | null
  series?: PodcastSeriesResult | null
}>()

const emit = defineEmits<{
  seenChanged: []
  block: [show: BlockedShow]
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

const descriptionEl = useTemplateRef<HTMLElement>('description')
const expanded = ref(false)
const isTruncated = ref(false)

function checkTruncation(element: HTMLElement) {
  // An expanded description is never cut off, so keep the last result to keep "Show less".
  if (expanded.value) return
  isTruncated.value = element.scrollHeight > element.clientHeight
}

// Line wrapping depends on the card width, so check again whenever the size changes.
watch(descriptionEl, (element, _previous, onCleanup) => {
  if (!element) return
  const observer = new ResizeObserver(() => checkTruncation(element))
  observer.observe(element)
  onCleanup(() => observer.disconnect())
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

function onBlock() {
  if (!showUuid.value) return
  emit('block', { uuid: showUuid.value, name: showName.value ?? title.value })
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
    <p
      v-if="descriptionText"
      ref="description"
      class="description"
      :class="{ clamped: !expanded }"
    >{{ descriptionText }}</p>
    <button
      v-if="isTruncated"
      type="button"
      class="ghost description-toggle"
      :aria-expanded="expanded"
      @click="expanded = !expanded"
    >
      {{ expanded ? 'Show less' : 'Show all' }}
    </button>
    <div class="actions">
      <a v-if="pageUrl" :href="pageUrl" target="_blank" rel="noopener noreferrer">Open page</a>
      <button v-if="showUuid && !seen" type="button" class="ghost" @click="onMarkSeen">
        Mark show as seen
      </button>
      <span v-else-if="showUuid && seen" class="seen-badge">Show marked seen</span>
      <button v-if="showUuid" type="button" class="ghost block-show" @click="onBlock">
        Block show
      </button>
    </div>
    <audio v-if="audioUrl" controls :src="audioUrl" preload="none" />
  </article>
</template>