import { describe, expect, it } from 'vitest'
import {
  filterEpisodes,
  localDateEndToEpochSeconds,
  localDateStartToEpochSeconds,
  meetsMinimumPopularity,
  popularityRankValue,
} from './filters'
import type { PodcastEpisodeResult } from '../types'

describe('date boundaries', () => {
  it('uses local start and end of day', () => {
    const start = localDateStartToEpochSeconds('2024-11-03')
    const end = localDateEndToEpochSeconds('2024-11-05')
    expect(end).toBeGreaterThan(start)
    expect(new Date(start * 1000).getDate()).toBe(3)
    expect(new Date(end * 1000).getDate()).toBe(5)
  })
})

describe('popularity filter', () => {
  it('ranks smaller TOP numbers as more popular', () => {
    expect(popularityRankValue('TOP_200')).toBeLessThan(popularityRankValue('TOP_1000'))
    expect(meetsMinimumPopularity('TOP_200', 'TOP_1000')).toBe(true)
    expect(meetsMinimumPopularity('TOP_5000', 'TOP_1000')).toBe(false)
  })
})

describe('seen shows filter', () => {
  it('hides episodes from seen shows', () => {
    const episodes: PodcastEpisodeResult[] = [
      {
        uuid: 'e1',
        name: 'A',
        podcastSeries: { uuid: 's1', name: 'Show 1', popularityRank: 'TOP_200' },
      },
      {
        uuid: 'e2',
        name: 'B',
        podcastSeries: { uuid: 's2', name: 'Show 2', popularityRank: 'TOP_200' },
      },
    ]
    const seen = new Set(['s1'])
    const { items, hiddenBySeen } = filterEpisodes(episodes, { hideSeenShows: true }, seen)
    expect(items).toHaveLength(1)
    expect(items[0].uuid).toBe('e2')
    expect(hiddenBySeen).toBe(1)
  })
})