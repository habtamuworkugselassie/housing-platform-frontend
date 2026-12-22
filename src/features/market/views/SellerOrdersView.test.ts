import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import SellerOrdersView from './SellerOrdersView.vue'
import { sellerOrderApi } from '../api/market.api'

vi.mock('../api/market.api', async (orig) => {
  const actual = await orig<typeof import('../api/market.api')>()
  return { ...actual, sellerOrderApi: { ...actual.sellerOrderApi, orders: vi.fn(), stats: vi.fn(), accept: vi.fn() } }
})

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })

const order = (o: Record<string, unknown> = {}) => ({
  id: 'o1', orderNumber: 'PO-2026-ABCD1234', seller: { id: 's', name: 'Derba' }, buyer: { userId: 'u', name: 'Abebe', email: 'a@b.c', phone: null, organizationId: null, organizationName: 'ABC Builders' },
  status: 'PLACED', paymentMethod: 'ONLINE', paymentStatus: 'NONE', currency: 'ETB', subtotal: 11500, vatAmount: 0, feeTotal: 0, total: 11500,
  items: [{ id: 'i', title: 'Derba OPC', unit: 'bag', quantity: 10, unitPrice: 1150, lineTotal: 11500, vatInclusive: true, imageUrl: null, listingId: 'l', listingSlug: 'derba' }],
  history: [], actions: ['accept', 'reject'], createdAt: '2026-12-05T10:00:00', updatedAt: '2026-12-05T10:00:00', ...o
})

describe('SellerOrdersView', () => {
  beforeEach(() => {
    vi.mocked(sellerOrderApi.orders).mockResolvedValue([order()] as never)
    vi.mocked(sellerOrderApi.stats).mockResolvedValue({ placed: 1, accepted: 0, paid: 0, dispatched: 0, openQuotes: 2 } as never)
    vi.mocked(sellerOrderApi.accept).mockResolvedValue(order({ status: 'ACCEPTED', paymentStatus: 'PENDING', actions: ['reject'] }) as never)
  })

  it('lists orders with stats and accepts a placed order in place', async () => {
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/workspace/marketplace/orders', component: SellerOrdersView }, { path: '/:pathMatch(.*)*', component: { template: '<div />' } }] })
    await router.push('/workspace/marketplace/orders')
    const w = mount(SellerOrdersView, { global: { plugins: [createPinia(), i18n, router] } })
    await flushPromises()
    expect(w.find('[data-testid="stats"]').text()).toContain('1')
    expect(w.find('[data-testid="row-o1"]').text()).toContain('PO-2026-ABCD1234')
    expect(w.find('[data-testid="row-o1"]').text()).toContain('ABC Builders')
    await w.find('[data-testid="accept-o1"]').trigger('click')
    await flushPromises()
    expect(sellerOrderApi.accept).toHaveBeenCalledWith('o1')
    expect(w.find('[data-testid="status-ACCEPTED"]').exists()).toBe(true)
    expect(w.find('[data-testid="accept-o1"]').exists()).toBe(false)
  })

  it('keeps the orders on screen when an action is refused, and says why beside them', async () => {
    vi.mocked(sellerOrderApi.accept).mockRejectedValueOnce({ response: { data: { message: 'This order was cancelled by the buyer.' } } })
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/workspace/marketplace/orders', component: SellerOrdersView }, { path: '/:pathMatch(.*)*', component: { template: '<div />' } }] })
    await router.push('/workspace/marketplace/orders')
    const w = mount(SellerOrdersView, { global: { plugins: [createPinia(), i18n, router] } })
    await flushPromises()
    await w.find('[data-testid="accept-o1"]').trigger('click')
    await flushPromises()
    // The list used to be replaced by the error until the page was reloaded.
    expect(w.find('[data-testid="row-o1"]').exists()).toBe(true)
    expect(w.get('[data-testid="table-error"]').text()).toContain('cancelled by the buyer')
  })
})
