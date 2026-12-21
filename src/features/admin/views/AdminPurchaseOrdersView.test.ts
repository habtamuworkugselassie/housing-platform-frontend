import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createI18n } from 'vue-i18n'
import AdminPurchaseOrdersView from './AdminPurchaseOrdersView.vue'
import { purchaseApi } from '@/features/purchase/api/purchase.api'
import PopUp from '@/shared/components/PopUp.vue'

vi.mock('@/features/purchase/api/purchase.api', () => ({
  purchaseApi: { adminSearch: vi.fn(), adminStats: vi.fn(), accept: vi.fn(), reject: vi.fn(), complete: vi.fn() }
}))

const order = (overrides: Record<string, unknown> = {}) => ({
  id: 'o1',
  orderNumber: 'PPO-2026-000001',
  status: 'PENDING_SELLER_REVIEW',
  purchaseType: 'BANK_FINANCED',
  property: { id: 'p1', title: 'Bole 3BR', city: 'Addis Ababa', realEstateCompanyName: 'Dream Team Trading PLC' },
  buyer: { id: 'u1', fullName: 'Abebe Kebede', contactPhone: '+251911223344', contactEmail: null },
  pricing: { listedPrice: 8500000, currency: 'ETB' },
  financing: { financedAmount: 6800000, bankName: 'Awash Bank' },
  deposit: { status: 'DUE' },
  createdAt: '2026-09-18T10:00:00',
  ...overrides
})

const pageOf = (content: unknown[]) => ({
  content,
  totalElements: content.length,
  totalPages: 1,
  size: 25,
  number: 0,
  first: true,
  last: true
})

/** Empty catalogue: vue-i18n echoes the key back, so assertions can match on keys. */
const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })

function mountView() {
  return mount(AdminPurchaseOrdersView, {
    global: {
      plugins: [createPinia(), i18n],
      stubs: {
        AdminLayout: { template: '<div><slot /></div>' },
        RouterLink: { props: ['to'], template: '<a :data-to="JSON.stringify(to)"><slot /></a>' }
      }
    }
  })
}

describe('AdminPurchaseOrdersView', () => {
  beforeEach(() => {
    vi.mocked(purchaseApi.adminSearch).mockReset()
    vi.mocked(purchaseApi.adminStats).mockReset()
    vi.mocked(purchaseApi.adminSearch).mockResolvedValue(pageOf([order(), order({ id: 'o2', orderNumber: 'PPO-2026-000002', purchaseType: 'CASH', financing: null, deposit: null, status: 'COMPLETED' })]) as any)
    vi.mocked(purchaseApi.adminStats).mockResolvedValue({
      total: 2,
      open: 1,
      byStatus: { PENDING_SELLER_REVIEW: 1, COMPLETED: 1 } as any
    })
  })

  it('lists every order with buyer, property, financing and deposit, linking to the details page', async () => {
    const wrapper = mountView()
    await flushPromises()

    expect(purchaseApi.adminSearch).toHaveBeenCalledWith(
      expect.objectContaining({ q: '', status: '' }),
      { page: 0, size: 25 }
    )
    const rows = wrapper.findAll('[data-testid="order-row"]')
    expect(rows).toHaveLength(2)
    expect(rows[0].text()).toContain('PPO-2026-000001')
    expect(rows[0].text()).toContain('Abebe Kebede')
    expect(rows[0].text()).toContain('+251911223344')
    expect(rows[0].text()).toContain('Bole 3BR')
    expect(rows[0].text()).toContain('Dream Team Trading PLC')
    expect(rows[0].text()).toContain('purchase.deposit.status.DUE')
    expect(rows[1].text()).toContain('admin.purchaseOrders.noDeposit')
    expect(rows[0].find('a').attributes('data-to')).toContain('"id":"o1"')
  })

  it('shows status chips from the stats and filters by a chip on click', async () => {
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.find('[data-testid="stats"]').text()).toContain('admin.purchaseOrders.total · 2')
    await wrapper.find('[data-testid="stat-COMPLETED"]').trigger('click')
    await flushPromises()
    expect(purchaseApi.adminSearch).toHaveBeenLastCalledWith(
      expect.objectContaining({ status: 'COMPLETED' }),
      { page: 0, size: 25 }
    )

    // clicking the active chip clears the filter again
    await wrapper.find('[data-testid="stat-COMPLETED"]').trigger('click')
    await flushPromises()
    expect(purchaseApi.adminSearch).toHaveBeenLastCalledWith(expect.objectContaining({ status: '' }), { page: 0, size: 25 })
  })

  it('asks the server with the search box and the type filter together', async () => {
    const wrapper = mountView()
    await flushPromises()

    await wrapper.find('#po-search').setValue('0911')
    await wrapper.find('#po-search').trigger('keyup.enter')
    await wrapper.find('#po-type').setValue('CASH')
    await flushPromises()

    expect(purchaseApi.adminSearch).toHaveBeenLastCalledWith(
      expect.objectContaining({ q: '0911', purchaseType: 'CASH' }),
      { page: 0, size: 25 }
    )
  })

  it('shows the empty state and the error state', async () => {
    vi.mocked(purchaseApi.adminSearch).mockResolvedValueOnce(pageOf([]) as any)
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.text()).toContain('admin.purchaseOrders.empty')

    vi.mocked(purchaseApi.adminSearch).mockRejectedValueOnce({ response: { data: { message: 'Forbidden' } } })
    await wrapper.find('[data-testid="po-reset"]').trigger('click')
    await flushPromises()
    expect(wrapper.find('[role="alert"]').text()).toContain('Forbidden')
  })

  it('lets the admin accept an order on the seller\'s behalf from a Manage panel and refreshes the chips', async () => {
    vi.mocked(purchaseApi.accept).mockResolvedValue(order({ status: 'AWAITING_PAYMENT' }) as any)
    const wrapper = mountView()
    await flushPromises()

    // Only orders the seller could act on get a Manage button.
    expect(wrapper.find('[data-testid="manage-o1"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="manage-o2"]').exists()).toBe(false)

    await wrapper.find('[data-testid="manage-o1"]').trigger('click')
    const panel = wrapper.find('[data-testid="manage-panel-o1"]')
    expect(panel.text()).toContain('admin.purchaseOrders.onBehalf')
    await panel.find('[data-testid="accept"]').trigger('click')
    await panel.find('[data-testid="accept-confirm"]').trigger('submit')
    await flushPromises()

    expect(purchaseApi.accept).toHaveBeenCalledWith('o1', undefined)
    expect(wrapper.findAll('[data-testid="order-row"]')[0].text()).toContain('purchase.status.AWAITING_PAYMENT')
    expect(purchaseApi.adminStats).toHaveBeenCalledTimes(2)
  })

  it('under a status filter, an order that changed status leaves the list once its pop-up closes', async () => {
    vi.mocked(purchaseApi.accept).mockResolvedValue(order({ status: 'AWAITING_PAYMENT' }) as any)
    const wrapper = mountView()
    await flushPromises()
    vi.mocked(purchaseApi.adminSearch).mockResolvedValueOnce(pageOf([order()]) as any)
    await wrapper.find('[data-testid="stat-PENDING_SELLER_REVIEW"]').trigger('click')
    await flushPromises()
    const calls = vi.mocked(purchaseApi.adminSearch).mock.calls.length

    await wrapper.find('[data-testid="manage-o1"]').trigger('click')
    const panel = wrapper.find('[data-testid="manage-panel-o1"]')
    await panel.find('[data-testid="accept"]').trigger('click')
    await panel.find('[data-testid="accept-confirm"]').trigger('submit')
    await flushPromises()
    // Still the seller's to act on: the pop-up stays, showing the order as it is now.
    expect(wrapper.find('[data-testid="manage-panel-o1"]').exists()).toBe(true)
    expect(purchaseApi.adminSearch).toHaveBeenCalledTimes(calls)

    vi.mocked(purchaseApi.adminSearch).mockResolvedValueOnce(pageOf([]) as any)
    wrapper.findComponent(PopUp).vm.$emit('close')
    await flushPromises()
    expect(purchaseApi.adminSearch).toHaveBeenCalledTimes(calls + 1)
    expect(purchaseApi.adminSearch).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'PENDING_SELLER_REVIEW' }), { page: 0, size: 25 })
    expect(wrapper.findAll('[data-testid="order-row"]')).toHaveLength(0)
  })
})
