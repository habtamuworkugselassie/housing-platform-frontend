import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, shallowMount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createRouter, createMemoryHistory } from 'vue-router'
import ExhibitionLandingView from './ExhibitionLandingView.vue'
import { propertyApi } from '@/features/property/api/property.api'

vi.mock('@/shared/api/client', () => ({ default: { get: vi.fn(async () => ({ data: [] })) }, mediaUrl: (u: string) => u }))
vi.mock('@/features/property/api/property.api', () => ({ propertyApi: { getProperties: vi.fn(), searchPropertiesByQuery: vi.fn() } }))
vi.mock('@/features/exhibition/api/exhibition.api', () => ({
  exhibitionApi: { registerInterest: vi.fn() },
  getActiveSponsorshipPackages: vi.fn(async () => []),
  getExclusiveOrganizations: vi.fn(async () => [])
}))
vi.mock('@/shared/composables/useAds', () => ({ useAds: () => ({ whenReady: async () => {} }) }))
vi.mock('@/shared/composables/useDisplaySettings', () => ({ useDisplaySettings: () => ({ settings: {} }) }))
vi.mock('@/utils/analytics', () => ({ trackInterestRegistration: vi.fn() }))
vi.mock('@/utils/seo', () => ({ setExpoEventJsonLd: vi.fn(), removeExpoEventJsonLd: vi.fn(), getPublicSiteUrl: () => '' }))

const i18n = createI18n({
  legacy: false, globalInjection: true, locale: 'en', missingWarn: false, fallbackWarn: false,
  messages: { en: { property: { noPropertiesFound: 'No properties found', noProperties: 'No properties yet' } } }
})

async function show() {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: { template: '<div />' } }, { path: '/:pathMatch(.*)*', component: { template: '<div />' } }] })
  await router.push('/')
  const w = shallowMount(ExhibitionLandingView, {
    global: { plugins: [i18n, router], mocks: { $tr: (s: string) => s }, directives: { reveal: {} } }
  })
  await flushPromises()
  return w
}

describe('ExhibitionLandingView properties', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.mocked(propertyApi.getProperties).mockReset()
    vi.mocked(propertyApi.searchPropertiesByQuery).mockReset()
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('says a search could not be read instead of "No properties found"', async () => {
    vi.mocked(propertyApi.getProperties).mockResolvedValue({ content: [{ id: 'p1', title: 'Bole apartment' }], totalPages: 1 } as never)
    const w = await show()
    expect(w.text()).toContain('Bole apartment')

    vi.mocked(propertyApi.searchPropertiesByQuery).mockRejectedValueOnce(new Error('network'))
    await w.find('input[type="search"]').setValue('villa')
    await vi.advanceTimersByTimeAsync(400)
    await flushPromises()
    expect(w.find('[data-testid="properties-error"]').text()).toBe('Could not load the properties.')
    expect(w.find('[data-testid="properties-empty"]').exists()).toBe(false)

    // The next search that works clears the message.
    vi.mocked(propertyApi.searchPropertiesByQuery).mockResolvedValueOnce([] as never)
    await w.find('input[type="search"]').setValue('villas')
    await vi.advanceTimersByTimeAsync(400)
    await flushPromises()
    expect(w.find('[data-testid="properties-error"]').exists()).toBe(false)
    expect(w.find('[data-testid="properties-empty"]').text()).toBe('No properties found')
  })

  it('says the list could not be read when the page opens without it', async () => {
    vi.mocked(propertyApi.getProperties).mockRejectedValueOnce(new Error('network'))
    const w = await show()
    expect(w.find('[data-testid="properties-error"]').exists()).toBe(true)
    expect(w.text()).not.toContain('No properties yet')
  })
})
