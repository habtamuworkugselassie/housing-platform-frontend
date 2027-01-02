import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import MaterialOrderDetail from './MaterialOrderDetail.vue'
import { createI18n } from 'vue-i18n'
import api from '@/shared/api/client'

// Not waiting to join a company: the workspace frame that asks the server is not part of this test.
vi.mock('@/features/workspace/pendingMembership', async (orig) => ({ ...(await orig<object>()), membershipReadOnly: (await import('vue')).ref(false) }))

vi.mock('@/shared/api/client', () => ({ default: { get: vi.fn(), put: vi.fn() } }))
vi.mock('@/i18n/autoText', () => ({ tr: (s: string) => s, trf: (s: string, v: Record<string, unknown> = {}) => s.replace(/\{\{(\w+)\}\}/g, (w: string, k: string) => String(v[k] ?? w)) }))
const confirmDialog = vi.fn()
vi.mock('@/shared/dialogs', () => ({ confirmDialog: (m: string) => confirmDialog(m) }))

const order = (o: Record<string, unknown> = {}) => ({
  id: 'o1',
  orderNumber: 'MO-1',
  supplierId: 's1',
  supplierName: 'Abay Cement',
  projectName: 'Bole G+7',
  status: 'PENDING',
  totalAmount: 50000,
  currency: 'ETB',
  items: [{ id: 'i1', materialName: 'Cement', quantity: 100, unit: 'bag', receivedQuantity: 0 }],
  ...o
})

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', missingWarn: false, fallbackWarn: false, messages: { en: {} } })
const mountDetail = (props: Record<string, unknown> = {}) => mount(MaterialOrderDetail, { props: { orderId: 'o1', ...props }, global: { plugins: [i18n] } })

/** A material order can be opened, moved on by the supplier, and received by the ordering side. */
describe('MaterialOrderDetail', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    confirmDialog.mockResolvedValue(true)
  })

  it('the supplier confirms a waiting order; the ordering side is not offered that', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: order() })
    vi.mocked(api.put).mockResolvedValue({ data: order({ status: 'CONFIRMED' }) })
    const supplier = mountDetail({ mySupplierId: 's1' })
    await flushPromises()
    await supplier.find('[data-testid="order-step-CONFIRMED"]').trigger('click')
    await flushPromises()
    expect(api.put).toHaveBeenCalledWith('/material-orders/o1/status', null, { params: { status: 'CONFIRMED' } })
    expect(supplier.find('[data-testid="order-status"]').text()).toBe('Confirmed')
    expect(supplier.emitted('changed')).toHaveLength(1)

    const buyer = mountDetail()
    await flushPromises()
    expect(buyer.find('[data-testid="order-step-CONFIRMED"]').exists()).toBe(false)
    expect(buyer.find('[data-testid="order-step-CANCELLED"]').exists()).toBe(true)
  })

  it('cancelling asks first, and a refusal is shown in the pop-up', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: order() })
    const w = mountDetail()
    await flushPromises()
    confirmDialog.mockResolvedValue(false)
    await w.find('[data-testid="order-step-CANCELLED"]').trigger('click')
    await flushPromises()
    expect(api.put).not.toHaveBeenCalled()

    confirmDialog.mockResolvedValue(true)
    vi.mocked(api.put).mockRejectedValue({ response: { data: { message: 'You are not allowed to set this order to CANCELLED' } } })
    await w.find('[data-testid="order-step-CANCELLED"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="order-error"]').text()).toContain('not allowed')
  })

  it('goods on their way are marked delivered with a date, and the ordering side records what arrived', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: order({ status: 'SHIPPED' }) })
    vi.mocked(api.put).mockResolvedValue({ data: order({ status: 'DELIVERED', actualDeliveryDate: '2026-12-20' }) })
    const w = mountDetail()
    await flushPromises()
    await w.find('[data-testid="delivered-on"]').setValue('2026-12-20')
    await w.find('[data-testid="mark-delivered"]').trigger('click')
    await flushPromises()
    expect(api.put).toHaveBeenCalledWith('/material-orders/o1/delivery', null, { params: { deliveryDate: '2026-12-20' } })

    // What arrived is typed in a pop-up: the row holds no input.
    expect(w.find('[data-testid="order-item-i1"] input').exists()).toBe(false)
    await w.find('[data-testid="receive-i1-open"]').trigger('click')
    // More than was ordered is refused before it is sent, and said in the pop-up.
    await w.find('[data-testid="receive-i1-quantity"]').setValue(150)
    await w.find('[data-testid="receive-i1-form"]').trigger('submit')
    await flushPromises()
    expect(w.find('[data-testid="receive-i1-quantity-error"]').text()).toBe('Enter 100 or less.')
    expect(api.put).not.toHaveBeenCalledWith('/material-orders/o1/items/i1/receive', expect.anything(), expect.anything())

    await w.find('[data-testid="receive-i1-quantity"]').setValue(80)
    await w.find('[data-testid="receive-i1-form"]').trigger('submit')
    await flushPromises()
    expect(api.put).toHaveBeenLastCalledWith('/material-orders/o1/items/i1/receive', null, { params: { receivedQuantity: 80 } })
  })

  it('the supplier does not record what arrived, and a missing order says so', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: order({ status: 'DELIVERED' }) })
    const supplier = mountDetail({ mySupplierId: 's1' })
    await flushPromises()
    expect(supplier.find('[data-testid="receive-i1-open"]').exists()).toBe(false)

    vi.mocked(api.get).mockRejectedValue({ response: { data: { message: 'Material order not found' } } })
    const missing = mountDetail()
    await flushPromises()
    expect(missing.find('[data-testid="order-load-error"]').text()).toContain('not found')
  })
})
