import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'
import en from '@/i18n/locales/en.json'
import ListingRecord from './ListingRecord.vue'
import TenderRecord from './TenderRecord.vue'
import PropertyRecord from './PropertyRecord.vue'
import { marketApi } from '@/features/market/api/market.api'
import { tenderApi } from '@/features/market/api/tender.api'
import api from '@/shared/api/client'
import { useAuthStore } from '@/features/auth'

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
})
