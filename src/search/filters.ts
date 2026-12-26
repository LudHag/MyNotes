import type {
  ClientSearchFilters,
  PodcastEpisodeResult,
  PodcastSeriesResult,
  PopularityRank,
} from '../types'

export function popularityRankValue(rank: PopularityRank): number {
  const match = /^TOP_(\d+)$/.exec(rank)
  return match ? Number(match[1]) : Number.POSITIVE_INFINITY
}

export function meetsMinimumPopularity(
  rank: PopularityRank | null | undefined,
  minRank: PopularityRank | undefined,
): boolean {
  if (!minRank) return true
  if (!rank) return false
  return popularityRankValue(rank) <= popularityRankValue(minRank)
}

/** Start of calendar day in local timezone, as Unix seconds (UTC). */
export function localDateStartToEpochSeconds(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map((part) => Number(part))
  const ms = new Date(y, m - 1, d, 0, 0, 0, 0).getTime()
  return Math.floor(ms / 1000)
}

/** End of calendar day in local timezone, as Unix seconds (UTC). */
export function localDateEndToEpochSeconds(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map((part) => Number(part))
  const ms = new Date(y, m - 1, d, 23, 59, 59, 999).getTime()
  return Math.floor(ms / 1000)
}

export function filterEpisodes(
  episodes: PodcastEpisodeResult[],
  filters: ClientSearchFilters,
  seenShowUuids: Set<string>,
): { items: PodcastEpisodeResult[]; hiddenByPopularity: number; hiddenBySeen: number } {
  let hiddenByPopularity = 0
  let hiddenBySeen = 0
  const items: PodcastEpisodeResult[] = []

  for (const episode of episodes) {
    const series = episode.podcastSeries
    const showUuid = series?.uuid

    if (filters.hideSeenShows && showUuid && seenShowUuids.has(showUuid)) {
      hiddenBySeen++
      continue
    }

    if (!meetsMinimumPopularity(series?.popularityRank, filters.minPopularity)) {
      hiddenByPopularity++
      continue
    }

    items.push(episode)
  }

  return { items, hiddenByPopularity, hiddenBySeen }
}

export function filterPodcastSeries(
  seriesList: PodcastSeriesResult[],
  filters: ClientSearchFilters,
  seenShowUuids: Set<string>,
): { items: PodcastSeriesResult[]; hiddenByPopularity: number; hiddenBySeen: number } {
  let hiddenByPopularity = 0
  let hiddenBySeen = 0
  const items: PodcastSeriesResult[] = []

  for (const series of seriesList) {
    if (filters.hideSeenShows && seenShowUuids.has(series.uuid)) {
      hiddenBySeen++
      continue
    }

    if (!meetsMinimumPopularity(series.popularityRank, filters.minPopularity)) {
      hiddenByPopularity++
      continue
    }

    items.push(series)
  }

  return { items, hiddenByPopularity, hiddenBySeen }
}