import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import AdminMarketView from './AdminMarketView.vue'
import { adminMarketApi, adminOrderApi, adminSampleApi } from '@/features/market/api/market.api'
import { adminTenderApi } from '@/features/market/api/tender.api'

vi.mock('@/features/market/api/market.api', () => ({
  adminMarketApi: { listings: vi.fn(), approve: vi.fn(), reject: vi.fn(), feature: vi.fn(), categories: vi.fn(), createCategory: vi.fn(), updateCategory: vi.fn(), deleteCategory: vi.fn() },
  adminOrderApi: { list: vi.fn(), confirmPayment: vi.fn(), cancel: vi.fn() },
  adminSampleApi: { present: vi.fn(), developerPresent: vi.fn(), seed: vi.fn(), seedDeveloper: vi.fn(), remove: vi.fn() },
  priceLabel: () => 'ETB 100',
  money: (v: number) => String(v)
}))
vi.mock('@/features/market/api/tender.api', () => ({ adminTenderApi: { list: vi.fn(), cancel: vi.fn() } }))
vi.mock('@/shared/dialogs', () => ({ confirmDialog: vi.fn(async () => true), promptDialog: vi.fn(async () => 'because') }))

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })
const page = (content: unknown[]) => ({ content, number: 0, totalPages: 1 })
const listing = (o: Record<string, unknown> = {}) => ({ id: 'l1', slug: 'rebar-12', title: 'Rebar 12mm', kind: 'PRODUCT', categoryNameEn: 'Steel', images: [], status: 'PENDING_REVIEW', featured: false, seller: { id: 's1', name: 'Abay Steel PLC', type: 'SUPPLIER', verificationLevel: 'VERIFIED' }, ...o })
const order = (o: Record<string, unknown> = {}) => ({ id: 'o1', orderNumber: 'MO-1', createdAt: '2026-12-01T10:00:00', items: [{ quantity: 2, unit: 't', title: 'Rebar' }], seller: { name: 'Abay Steel PLC' }, buyer: { name: 'Sara' }, total: 100, currency: 'ETB', paymentMethod: 'BANK_TRANSFER', paymentStatus: 'PENDING', status: 'PLACED', actions: ['adminCancel'], ...o })
const tender = (o: Record<string, unknown> = {}) => ({ id: 't1', reference: 'TND-1', title: 'Cement supply', categoryNameEn: 'Cement', visibility: 'PUBLIC', developer: { id: 'd1', name: 'Noah Real Estate' }, submissionDeadline: null, invitationCount: 4, bidCount: 0, status: 'OPEN', ...o })
const category = (publishedCount: number) => ({ id: 'g1', nameEn: 'Materials', nameAm: '', kind: 'PRODUCT', publishedCount, children: [{ id: 'c1', parentId: 'g1', nameEn: 'Steel', nameAm: '', kind: 'PRODUCT', baseUnit: 't', allowedOrgTypes: ['SUPPLIER'], attributes: [], tenderable: true, active: true, publishedCount }] })

const mountView = () =>
  mount(AdminMarketView, { global: { plugins: [i18n], stubs: { AdminLayout: { template: '<div><slot /></div>' }, RouterLink: { props: ['to'], template: '<a><slot /></a>' } } } })

/** After an action the page shows what the server holds now, not what it read before the action. */
describe('AdminMarketView: fresh after an action', () => {
  beforeEach(() => {
    for (const api of [adminMarketApi, adminOrderApi, adminSampleApi, adminTenderApi]) Object.values(api).forEach((f) => vi.mocked(f).mockReset())
    vi.mocked(adminMarketApi.listings).mockResolvedValue(page([listing()]) as any)
    vi.mocked(adminMarketApi.categories).mockResolvedValue([category(0)] as any)
    vi.mocked(adminOrderApi.list).mockResolvedValue(page([order()]) as any)
    vi.mocked(adminTenderApi.list).mockResolvedValue(page([tender()]) as any)
    vi.mocked(adminSampleApi.present).mockResolvedValue(false as any)
  })

  it('an approved listing leaves the "Pending review" list, and the categories count it', async () => {
    vi.mocked(adminMarketApi.approve).mockResolvedValue(listing({ status: 'PUBLISHED' }) as any)
    const w = mountView()
    await flushPromises()
    expect(adminMarketApi.listings).toHaveBeenLastCalledWith({ status: 'PENDING_REVIEW', q: undefined, page: 0, size: 25 })
    // An unused category can be deleted.
    expect(w.text()).toContain('common.delete')

    vi.mocked(adminMarketApi.listings).mockResolvedValueOnce(page([]) as any)
    vi.mocked(adminMarketApi.categories).mockResolvedValueOnce([category(1)] as any)
    await w.find('[data-testid="approve-l1"]').trigger('click')
    await flushPromises()
    expect(adminMarketApi.listings).toHaveBeenCalledTimes(2)
    expect(w.find('[data-testid="listing-l1"]').exists()).toBe(false)
    expect(adminMarketApi.categories).toHaveBeenCalledTimes(2)
    // The category holds a published listing now: it can no longer be deleted.
    expect(w.text()).not.toContain('common.delete')
  })

  it('with no status filter, an approved listing stays and shows its new status', async () => {
    vi.mocked(adminMarketApi.approve).mockResolvedValue(listing({ status: 'PUBLISHED' }) as any)
    const w = mountView()
    await flushPromises()
    await w.find('[data-testid="status-filter"]').setValue('')
    await flushPromises()
    const calls = vi.mocked(adminMarketApi.listings).mock.calls.length
    await w.find('[data-testid="approve-l1"]').trigger('click')
    await flushPromises()
    expect(adminMarketApi.listings).toHaveBeenCalledTimes(calls)
    expect(w.find('[data-testid="listing-l1"]').text()).toContain('seller.status.PUBLISHED')
  })

  it('under a status filter, a cancelled order leaves the list', async () => {
    vi.mocked(adminOrderApi.cancel).mockResolvedValue(order({ status: 'CANCELLED', actions: [] }) as any)
    const w = mountView()
    await flushPromises()
    await w.find('[data-testid="order-status-filter"]').setValue('PLACED')
    await flushPromises()
    const calls = vi.mocked(adminOrderApi.list).mock.calls.length
    vi.mocked(adminOrderApi.list).mockResolvedValueOnce(page([]) as any)
    await w.find('[data-testid="order-o1"] button').trigger('click')
    await flushPromises()
    expect(adminOrderApi.cancel).toHaveBeenCalledWith('o1', 'because')
    expect(adminOrderApi.list).toHaveBeenCalledTimes(calls + 1)
    expect(adminOrderApi.list).toHaveBeenLastCalledWith({ status: 'PLACED', q: undefined, page: 0, size: 25 })
    expect(w.find('[data-testid="order-o1"]').exists()).toBe(false)
  })

  it('under a status filter, a cancelled tender leaves the list', async () => {
    vi.mocked(adminTenderApi.cancel).mockResolvedValue(tender({ status: 'CANCELLED' }) as any)
    const w = mountView()
    await flushPromises()
    await w.find('[data-testid="tender-status-filter"]').setValue('OPEN')
    await flushPromises()
    const calls = vi.mocked(adminTenderApi.list).mock.calls.length
    vi.mocked(adminTenderApi.list).mockResolvedValueOnce(page([]) as any)
    await w.find('[data-testid="tender-t1"] button').trigger('click')
    await flushPromises()
    expect(adminTenderApi.cancel).toHaveBeenCalledWith('t1', 'because')
    expect(adminTenderApi.list).toHaveBeenCalledTimes(calls + 1)
    expect(w.find('[data-testid="tender-t1"]').exists()).toBe(false)
  })

  it('reads the categories again when the sample data is added', async () => {
    vi.mocked(adminSampleApi.seed).mockResolvedValue({ organizations: 3, listings: 9, tenders: 2 } as any)
    const w = mountView()
    await flushPromises()
    await w.find('[data-testid="sample-add"]').trigger('click')
    await flushPromises()
    expect(adminMarketApi.categories).toHaveBeenCalledTimes(2)
  })
})
