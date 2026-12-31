import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'
import en from '@/i18n/locales/en.json'
import ListingRecord from './ListingRecord.vue'
import TenderRecord from './TenderRecord.vue'
import PropertyRecord from './PropertyRecord.vue'
import BuildingRecord from './BuildingRecord.vue'
import BrowseRecords from './BrowseRecords.vue'
import { routerKey } from 'vue-router'
import { marketApi } from '@/features/market/api/market.api'
import { tenderApi } from '@/features/market/api/tender.api'
import api from '@/shared/api/client'
import { useAuthStore } from '@/features/auth'

// Not waiting to join a company: the workspace frame that asks the server is not part of this test.
vi.mock('@/features/workspace/pendingMembership', async (orig) => ({ ...(await orig<object>()), membershipReadOnly: (await import('vue')).ref(false) }))

vi.mock('@/features/market/api/market.api', async (orig) => ({ ...(await orig<typeof import('@/features/market/api/market.api')>()), marketApi: { detail: vi.fn() } }))
vi.mock('@/features/market/api/tender.api', () => ({ tenderApi: { detail: vi.fn() } }))
vi.mock('@/shared/api/client', () => ({ default: { get: vi.fn() }, mediaUrl: (u: string) => u }))

const i18n = createI18n({ legacy: false, locale: 'en', messages: { en } })
const stubs = { 'router-link': { props: ['to'], template: '<a :data-to="to"><slot /></a>' }, QuoteRequestSheet: { template: '<div data-testid="quote-sheet" />' }, PropertyLoanLinkModal: true }
const show = async (component: any, props: Record<string, unknown>) => {
  const w = mount(component, { props, global: { plugins: [i18n], stubs } })
  await flushPromises()
  return w
}
const listing = { id: 'l1', slug: 'cement-42', kind: 'PRODUCT', title: 'Cement 42.5', status: 'PUBLISHED', priceModel: 'FIXED', unitPrice: 1200, currency: 'ETB', unit: 'bag', stockQty: 50, images: [], seller: { id: 'o-seller', name: 'Derba' }, categoryNameEn: 'Cement' }

describe('portal record views', () => {
  let auth: ReturnType<typeof useAuthStore>
  beforeEach(() => {
    setActivePinia(createPinia())
    auth = useAuthStore()
    auth.user = { id: 'u1', organizationId: 'o-buyer', roles: ['BUYER'] } as any
    vi.mocked(marketApi.detail).mockResolvedValue(listing as any)
  })

  it('shows an admin the record and the way to manage it, with nothing a visitor does', async () => {
    const w = await show(ListingRecord, { recordId: 'cement-42', portal: 'admin' })
    expect(w.find('[data-testid="record-title"]').text()).toBe('Cement 42.5')
    expect(w.find('[data-testid="record-action-admin"]').attributes('data-to')).toBe('/admin/marketplace/listings/l1')
    expect(w.find('[data-testid="record-action-order"]').exists()).toBe(false)
    expect(w.find('[data-testid="record-action-quote"]').exists()).toBe(false)
    expect(w.text()).not.toMatch(/enquire|your name|email/i)
  })

  it('lets a company in the workspace order or ask for a quote, and the seller edit its own listing', async () => {
    const buyer = await show(ListingRecord, { recordId: 'cement-42', portal: 'workspace' })
    expect(buyer.find('[data-testid="record-action-order"]').attributes('data-to')).toBe('/marketplace/orders/new?listing=cement-42')
    await buyer.find('[data-testid="record-action-quote"]').trigger('click')
    expect(buyer.find('[data-testid="quote-sheet"]').exists()).toBe(true)

    auth.user = { id: 'u2', organizationId: 'o-seller', roles: ['SUPPLIER'] } as any
    const seller = await show(ListingRecord, { recordId: 'cement-42', portal: 'workspace' })
    expect(seller.find('[data-testid="record-action-edit"]').attributes('data-to')).toBe('/workspace/marketplace/listings/l1')
    expect(seller.find('[data-testid="record-action-order"]').exists()).toBe(false)
    expect(seller.find('[data-testid="record-action-quote"]').exists()).toBe(false)
  })

  it('offers a tender\'s owner Manage, an eligible company Place a bid, and an admin neither', async () => {
    const tender = (eligibility: object) => ({ id: 't1', reference: 'T-1', title: 'Road works', status: 'OPEN', currency: 'ETB', documents: [], developer: { id: 'o1', name: 'Dev Co' }, eligibility })
    vi.mocked(tenderApi.detail).mockResolvedValue(tender({ owner: true }) as any)
    expect((await show(TenderRecord, { recordId: 'T-1', portal: 'workspace' })).find('[data-testid="record-action-manage"]').attributes('data-to')).toBe('/workspace/my-tenders/t1')
    vi.mocked(tenderApi.detail).mockResolvedValue(tender({ canBid: true }) as any)
    expect((await show(TenderRecord, { recordId: 'T-1', portal: 'workspace' })).find('[data-testid="record-action-bid"]').attributes('data-to')).toBe('/workspace/bids/t1')
    const admin = await show(TenderRecord, { recordId: 'T-1', portal: 'admin' })
    expect(admin.find('[data-testid="record-action-bid"]').exists()).toBe(false)
    expect(admin.find('[data-testid="record-action-admin"]').exists()).toBe(true)
  })

  it('shows a load failure inside the record', async () => {
    vi.mocked(api.get).mockRejectedValue({ response: { data: { message: 'Property not found' } } })
    const w = await show(PropertyRecord, { recordId: 'p-missing', portal: 'admin' })
    expect(w.find('[data-testid="record-error"]').text()).toBe('Property not found')
  })

  it('lists a building\'s units in the shared table; a row opens the unit', async () => {
    vi.mocked(api.get).mockReset()
    vi.mocked(api.get).mockResolvedValueOnce({ data: { id: 'b1', name: 'Sunrise Tower', units: [{ id: 'p1', title: 'Unit 4B', priceETB: 5000000, status: 'AVAILABLE' }] } })
    const push = vi.fn()
    const w = mount(BuildingRecord, { props: { recordId: 'b1', portal: 'admin' }, global: { plugins: [i18n], stubs, provide: { [routerKey as symbol]: { push } } } })
    await flushPromises()
    const row = w.find('[data-testid="record-units"] [data-testid="record-unit-p1"]')
    expect(row.text()).toContain('Unit 4B')
    expect(row.text()).toContain('AVAILABLE')
    expect(row.text()).toMatch(/5,000,000/)
    expect(row.find('[data-testid="record-unit-view-p1"]').attributes('data-to')).toBe('/marketplace/properties/p1')
    await row.find('td').trigger('click')
    expect(push).toHaveBeenCalledWith('/marketplace/properties/p1')
  })

  it('browses in the shared table with one search box, the server\'s; a row opens the record', async () => {
    vi.mocked(api.get).mockReset()
    vi.mocked(api.get).mockImplementation((url: string) =>
      Promise.resolve({ data: url === '/buildings' ? [{ id: 'b1', name: 'Sunrise Tower', city: 'Adama' }] : { content: [{ id: 'p1', title: 'Villa', city: 'Addis Ababa', realEstateCompanyName: 'Noah', priceETB: 100 }], totalPages: 3 } }) as any
    )
    const push = vi.fn()
    const w = mount(BrowseRecords, { props: { start: 'properties' }, global: { plugins: [i18n], stubs, provide: { [routerKey as symbol]: { push } } } })
    await flushPromises()
    expect(w.findAll('input[type="search"]')).toHaveLength(1)
    expect(w.find('[data-testid="table-search"]').exists()).toBe(false)
    expect(w.find('[data-testid="browse-row-b-b1"]').text()).toContain('Building')
    const row = w.find('[data-testid="browse-row-p1"]')
    expect(row.text()).toContain('Villa')
    expect(row.text()).toContain('Noah')
    expect(row.find('[data-testid="browse-view-p1"]').attributes('data-to')).toBe('/marketplace/properties/p1')
    await row.find('td').trigger('click')
    expect(push).toHaveBeenCalledWith('/marketplace/properties/p1')

    await w.find('[data-testid="browse-search"]').setValue('Adama')
    await w.find('[data-testid="browse-search"]').trigger('submit')
    await flushPromises()
    expect(api.get).toHaveBeenLastCalledWith('/buildings', { params: { city: 'Adama' } })
    await w.find('[data-testid="table-next"]').trigger('click')
    await flushPromises()
    expect(api.get).toHaveBeenLastCalledWith('/properties', { params: { page: 1, size: 12, city: 'Adama' } })
  })
})
