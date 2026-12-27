import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

vi.mock('@/shared/api/client', () => ({ default: { get: vi.fn() } }))

import api from '@/shared/api/client'
import { savedIds } from '@/shared/favorites'
import SavedPropertiesView from './SavedPropertiesView.vue'

const stubs = {
  ListingCard: { props: ['item'], template: '<div class="card">{{ item.id }}</div>' },
  RouterLink: { props: ['to'], template: '<a><slot /></a>' }
}

afterEach(() => {
  savedIds.value = []
  vi.mocked(api.get).mockReset()
})

describe('SavedPropertiesView', () => {
  it('shows the empty state when nothing is saved', async () => {
    savedIds.value = []
    const wrapper = mount(SavedPropertiesView, { global: { stubs } })
    await flushPromises()
    expect(wrapper.text()).toContain("haven't saved any properties")
    expect(wrapper.find('.card').exists()).toBe(false)
  })

  it('fetches each saved id and renders a card, dropping ones that fail to load', async () => {
    savedIds.value = ['1', '2']
    vi.mocked(api.get).mockImplementation((url: string) =>
      url.endsWith('/1')
        ? Promise.resolve({ data: { id: '1', type: 'APARTMENT', priceETB: 100 } } as any)
        : Promise.reject(new Error('gone'))
    )
    const wrapper = mount(SavedPropertiesView, { global: { stubs } })
    await flushPromises()
    const cards = wrapper.findAll('.card')
    expect(cards).toHaveLength(1)
    expect(cards[0].text()).toBe('1')
  })
})
