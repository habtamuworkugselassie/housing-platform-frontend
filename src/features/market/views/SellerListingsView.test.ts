import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import SellerListingsView from './SellerListingsView.vue'
import { sellerApi } from '../api/market.api'
import { pendingJoinRequest } from '@/features/workspace/pendingMembership'

vi.mock('../api/market.api', async (orig) => {
  const actual = await orig<typeof import('../api/market.api')>()
  return { ...actual, sellerApi: { ...actual.sellerApi, listings: vi.fn(), archive: vi.fn(), returnPolicy: vi.fn() } }
})
vi.mock('@/shared/dialogs', () => ({ confirmDialog: vi.fn().mockResolvedValue(true) }))

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })

const listing = (o: Record<string, unknown> = {}) => ({
  id: 'l1', slug: 'derba-opc', title: 'Derba OPC', kind: 'PRODUCT', brand: 'Derba', categoryNameEn: 'Cement', categoryNameAm: null,
  priceModel: 'PER_UNIT', unitPrice: 1150, priceFrom: null, priceTo: null, currency: 'ETB', unit: 'bag', status: 'PUBLISHED', viewCount: 5, enquiryCount: 1, images: [], ...o
})

describe('SellerListingsView', () => {
  beforeEach(() => {
    vi.mocked(sellerApi.listings).mockResolvedValue([listing(), listing({ id: 'l2', slug: 'rebar', title: 'Rebar 12mm' })] as never)
    vi.mocked(sellerApi.returnPolicy).mockResolvedValue({ type: 'NOT_PERMITTED', windowDays: null, fees: null, notes: null } as never)
    vi.mocked(sellerApi.archive).mockResolvedValue(undefined as never)
  })

  it('shows an archived listing as archived, as the server lists it, and counts it out of the published', async () => {
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/workspace/marketplace/listings', component: SellerListingsView }, { path: '/:pathMatch(.*)*', component: { template: '<div />' } }] })
    await router.push('/workspace/marketplace/listings')
    const w = mount(SellerListingsView, { global: { plugins: [createPinia(), i18n, router], stubs: { NotificationBell: true } } })
    await flushPromises()
    expect(w.find('[data-testid="row-l1"]').text()).toContain('seller.status.PUBLISHED')
    await w.find('[data-testid="archive-l1"]').trigger('click')
    await flushPromises()
    expect(sellerApi.archive).toHaveBeenCalledWith('l1')
    // Still in the list, as the server has it, with nothing left to do to it.
    const row = w.find('[data-testid="row-l1"]')
    expect(row.exists()).toBe(true)
    expect(row.text()).toContain('seller.status.ARCHIVED')
    expect(row.find('button[aria-label="seller.archive"]').exists()).toBe(false)
    // The "published" card counts one listing now, not two.
    expect(w.text()).toContain('1seller.statPublished')
    expect(sellerApi.listings).toHaveBeenCalledTimes(1)
  })

  afterEach(() => {
    pendingJoinRequest.value = null
  })

  it('shows the listings of a member waiting for approval without anything that changes them', async () => {
    pendingJoinRequest.value = { id: 'j1', status: 'PENDING', organizationName: 'X' } as never
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/workspace/marketplace/listings', component: SellerListingsView }, { path: '/:pathMatch(.*)*', component: { template: '<div />' } }] })
    await router.push('/workspace/marketplace/listings')
    const w = mount(SellerListingsView, { global: { plugins: [createPinia(), i18n, router], stubs: { NotificationBell: true } } })
    await flushPromises()
    // The listings are shown...
    expect(w.find('[data-testid="row-l1"]').text()).toContain('Derba OPC')
    expect(w.find('[data-testid="row-l2"]').text()).toContain('Rebar 12mm')
    // ...but no way to add, publish, pause, archive or reprice one.
    expect(w.find('[data-testid="new-listing"]').exists()).toBe(false)
    expect(w.find('[data-testid="archive-l1"]').exists()).toBe(false)
    expect(w.text()).not.toContain('seller.pause')
    expect(w.text()).not.toContain('seller.publish')
    await w.find('[data-testid="row-l1"] input[type="checkbox"]').setValue(true)
    expect(w.find('[data-testid="bulk-bar"]').exists()).toBe(false)
  })
})
