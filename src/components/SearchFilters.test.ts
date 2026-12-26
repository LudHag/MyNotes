import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { reactive } from 'vue'
import SearchFilters, { type SearchFormState } from './SearchFilters.vue'

const form: SearchFormState = {
  term: '',
  contentType: 'PODCASTEPISODE',
  matchBy: 'MOST_TERMS',
  sortBy: 'EXACTNESS',
  language: '',
  genre: '',
  publishedRange: 'ALL_TIME',
  publishedFrom: '',
  publishedTo: '',
  durationMinMinutes: '',
  durationMaxMinutes: '',
  minPopularity: '',
  hideSeenShows: false,
  isSafeMode: false,
}

describe('SearchFilters published range', () => {
  it('shows date inputs only when custom dates is selected', async () => {
    const wrapper = mount(SearchFilters, { props: { modelValue: reactive({ ...form }) } })
    expect(wrapper.findAll('input[type="date"]')).toHaveLength(0)

    await wrapper.find('input[value="CUSTOM"]').setValue()

    expect(wrapper.findAll('input[type="date"]')).toHaveLength(2)
  })
})
