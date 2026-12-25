import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import SellerPurchaseOrdersView from './SellerPurchaseOrdersView.vue'
import { purchaseApi } from '../api/purchase.api'

vi.mock('../api/purchase.api', () => ({
  purchaseApi: { received: vi.fn(), accept: vi.fn(), reject: vi.fn(), complete: vi.fn() }
}))

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })

const order = (overrides: Record<string, unknown> = {}) => ({
  id: 'o1',
  orderNumber: 'PPO-2026-000001',
  status: 'PENDING_SELLER_REVIEW',
  purchaseType: 'CASH',
  property: { id: 'p1', title: 'Bole 3BR', city: 'Addis Ababa' },
  buyer: { id: 'u1', fullName: 'Abebe Kebede', contactPhone: '+251911223344', contactEmail: 'abebe@example.com' },
  pricing: { listedPrice: 8500000, currency: 'ETB' },
  financing: null,
  deposit: null,
  buyerMessage: 'Can I view on Saturday?',
  pendingSignatures: 0,
  createdAt: '2026-09-18T10:00:00',
  expiresAt: '2026-09-25T10:00:00',
  ...overrides
})
const pageOf = (content: unknown[]) => ({ content, totalElements: content.length, totalPages: 1, size: 50, number: 0, first: true, last: true })

function mountView() {
  return mount(SellerPurchaseOrdersView, {
    global: { plugins: [createPinia(), i18n], stubs: { RouterLink: { props: ['to'], template: '<a><slot /></a>' }, LocaleSwitcher: true, UserDropdown: true } }
  })
}

describe('SellerPurchaseOrdersView', () => {
  beforeEach(() => {
    vi.mocked(purchaseApi.received).mockReset()
    vi.mocked(purchaseApi.received).mockImplementation(async (params: any) => {
      if (params?.size === 1) return pageOf([order()]) as any // the "needs review" counter
      return pageOf([order(), order({ id: 'o2', orderNumber: 'PPO-2026-000002', status: 'COMPLETED' })]) as any
    })
  })

  it('lists received orders with buyer contact, message and inline seller actions', async () => {
    const wrapper = mountView()
    await flushPromises()
    const cards = wrapper.findAll('[data-testid="order-card"]')
    expect(cards).toHaveLength(2)
    expect(cards[0].text()).toContain('Abebe Kebede')
    expect(cards[0].text()).toContain('+251911223344')
    expect(cards[0].find('a[href="tel:+251911223344"]').exists()).toBe(true)
    expect(cards[0].find('[data-testid="order-details-link"]').exists()).toBe(true)
    // The buyer's message is long: it is in the opened row.
    await wrapper.find('[data-testid="toggle-o1"]').trigger('click')
    expect(wrapper.find('[data-testid="expanded-o1"]').text()).toContain('Can I view on Saturday?')
    expect(cards[0].find('[data-testid="accept"]').exists()).toBe(true)
    expect(cards[1].find('[data-testid="accept"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="pending-count"]').text()).toContain('purchase.seller.needsReview')
  })

  it('the review tab asks the API for PENDING_SELLER_REVIEW only', async () => {
    const wrapper = mountView()
    await flushPromises()
    await wrapper.find('[data-testid="filter-review"]').trigger('click')
    await flushPromises()
    expect(purchaseApi.received).toHaveBeenLastCalledWith({ status: 'PENDING_SELLER_REVIEW', page: 0, size: 50 })
  })

  it('the closed tab filters client-side across cancelled, rejected and expired', async () => {
    vi.mocked(purchaseApi.received).mockResolvedValue(
      pageOf([order({ status: 'REJECTED' }), order({ id: 'o3', status: 'EXPIRED' }), order({ id: 'o4', status: 'COMPLETED' })]) as any
    )
    const wrapper = mountView()
    await flushPromises()
    await wrapper.find('[data-testid="filter-closed"]').trigger('click')
    await flushPromises()
    expect(wrapper.findAll('[data-testid="order-card"]')).toHaveLength(2)
  })

  it('swaps the card in place after an action', async () => {
    vi.mocked(purchaseApi.accept).mockImplementation(async () => {
      // The list is read again afterwards: the server now has the order as accepted.
      vi.mocked(purchaseApi.received).mockResolvedValue(pageOf([order({ status: 'AWAITING_PAYMENT' })]) as any)
      return order({ status: 'AWAITING_PAYMENT' }) as any
    })
    const wrapper = mountView()
    await flushPromises()
    await wrapper.find('[data-testid="accept"]').trigger('click')
    await wrapper.find('[data-testid="accept-confirm"]').trigger('submit')
    await flushPromises()
    expect(wrapper.findAll('[data-testid="order-card"]')[0].text()).toContain('purchase.status.AWAITING_PAYMENT')
  })

  it('reads the tab again after an action, so an order that left it is gone from the list and the count', async () => {
    let accepted = false
    vi.mocked(purchaseApi.received).mockImplementation(async (params: any) => {
      const waiting = accepted ? [order({ id: 'o5' })] : [order(), order({ id: 'o5' })]
      if (params?.size === 1) return pageOf(waiting.slice(0, 1)) as any
      return { ...pageOf(waiting), totalPages: accepted ? 1 : 2, totalElements: accepted ? 1 : 51 } as any
    })
    vi.mocked(purchaseApi.accept).mockImplementation(async () => {
      accepted = true
      return order({ status: 'AWAITING_PAYMENT' }) as any
    })
    const wrapper = mountView()
    await flushPromises()
    await wrapper.find('[data-testid="filter-review"]').trigger('click')
    await flushPromises()
    expect(wrapper.find('[data-testid="table-count"]').text()).toContain('51')
    await wrapper.find('[data-testid="accept"]').trigger('click')
    await wrapper.find('[data-testid="accept-confirm"]').trigger('submit')
    await flushPromises()
    expect(purchaseApi.received).toHaveBeenLastCalledWith({ status: 'PENDING_SELLER_REVIEW', page: 0, size: 50 })
    expect(wrapper.findAll('[data-testid="order-card"]')).toHaveLength(1)
    expect(wrapper.find('[data-testid="table-count"]').text()).toBe('Showing 1 to 1 of 1 entries')
    expect(wrapper.find('[data-testid="table-pager"]').exists()).toBe(false)
  })

  it('reaches every page the server has', async () => {
    vi.mocked(purchaseApi.received).mockImplementation(async (params: any) => ({ ...pageOf([order()]), totalPages: 3, totalElements: 101, number: params?.page ?? 0 }) as any)
    const wrapper = mountView()
    await flushPromises()
    await wrapper.find('[data-testid="table-next"]').trigger('click')
    await flushPromises()
    expect(purchaseApi.received).toHaveBeenLastCalledWith({ status: '', page: 1, size: 50 })
    expect(wrapper.find('[data-testid="table-page"]').text()).toBe('2 / 3')
  })

  it('shows the empty state', async () => {
    vi.mocked(purchaseApi.received).mockResolvedValue(pageOf([]) as any)
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.text()).toContain('purchase.seller.empty')
  })
})
