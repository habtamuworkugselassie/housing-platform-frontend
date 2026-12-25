import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import AdminRefundsView from './AdminRefundsView.vue'
import { salesAdminApi } from '@/features/sales/sales.api'

vi.mock('@/features/sales/sales.api', () => ({
  salesAdminApi: { terms: vi.fn(), setTerms: vi.fn(), refunds: vi.fn(), disputes: vi.fn(), refundSent: vi.fn(), resolveDispute: vi.fn() }
}))
const auth = { isAdmin: true, hasRole: (r: string) => r === 'SUPER_ADMIN' }
vi.mock('@/features/auth', () => ({ useAuthStore: () => auth }))

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })
const REFUND = { kind: 'MARKET_ORDER', orderId: 'o1', orderNumber: 'PO-1', paymentId: null, amount: 8050, currency: 'ETB', buyerContact: '+251911000000', refundAccount: 'CBE 1000', since: '2026-12-12T10:00:00' }
const DISPUTE = { kind: 'MARKET_ORDER', orderId: 'o2', orderNumber: 'PO-2', openedBy: 'BUYER', reason: 'Bags arrived wet', openedAt: '2026-12-12T10:00:00' }

const mountView = () =>
  mount(AdminRefundsView, { global: { plugins: [i18n], stubs: { AdminLayout: { template: '<div><slot /></div>' }, RouterLink: { props: ['to'], template: '<a :href="to"><slot /></a>' } } } })

describe('AdminRefundsView', () => {
  beforeEach(() => {
    Object.values(salesAdminApi).forEach((f) => vi.mocked(f).mockReset())
    vi.mocked(salesAdminApi.terms).mockResolvedValue({ buyerRefundPercent: 90, coolingOffDays: 3 })
    vi.mocked(salesAdminApi.refunds).mockResolvedValue([REFUND] as any)
    vi.mocked(salesAdminApi.disputes).mockResolvedValue([DISPUTE] as any)
    auth.hasRole = (r: string) => r === 'SUPER_ADMIN'
    auth.isAdmin = true
  })

  it('a finance admin sends refunds but is not shown disputes or links to the orders', async () => {
    auth.isAdmin = false
    auth.hasRole = (r: string) => r === 'FINANCE_ADMIN'
    const w = mountView()
    await flushPromises()
    const row = w.find('[data-testid="refund-PO-1"]')
    expect(row.text()).toContain('PO-1')
    expect(row.find('a').exists()).toBe(false)
    expect(row.find('[data-testid="refund-sent-open"]').exists()).toBe(true)
    expect(w.find('[data-testid="disputes"]').exists()).toBe(false)
    expect(w.find('[data-testid="terms-link"]').exists()).toBe(false)
    expect(salesAdminApi.disputes).not.toHaveBeenCalled()
  })

  it('lists what is owed and records a refund as sent with its reference', async () => {
    vi.mocked(salesAdminApi.refundSent).mockResolvedValue()
    const w = mountView()
    await flushPromises()
    const row = w.find('[data-testid="refund-PO-1"]')
    expect(row.text()).toContain('CBE 1000')
    expect(row.text()).toContain('8,050')
    // The reference is typed in a pop-up: the row holds no input, and no reference, no send.
    expect(row.find('input').exists()).toBe(false)
    await row.find('[data-testid="refund-sent-open"]').trigger('click')
    expect(row.find('[data-testid="refund-sent-submit"]').attributes('disabled')).toBeDefined()
    await row.find('[data-testid="refund-sent-reference"]').setValue(' RF-778 ')
    await row.find('[data-testid="refund-sent-form"]').trigger('submit')
    await flushPromises()
    expect(salesAdminApi.refundSent).toHaveBeenCalledWith(REFUND, 'RF-778')
    expect(salesAdminApi.refunds).toHaveBeenCalledTimes(2) // the list is refreshed
  })

  it('records the decision on a dispute, with a refund for a marketplace order', async () => {
    vi.mocked(salesAdminApi.resolveDispute).mockResolvedValue()
    const w = mountView()
    await flushPromises()
    const row = w.find('[data-testid="dispute-PO-2"]')
    expect(row.text()).toContain('Bags arrived wet')
    // The form is not in the row until the admin opens it.
    expect(row.find('textarea').exists()).toBe(false)
    await row.find('[data-testid="dispute-resolve-open"]').trigger('click')
    await row.find('textarea').setValue('Half refunded by agreement')
    await row.find('input[type="number"]').setValue(4000)
    await row.find('[data-testid="dispute-resolve"]').trigger('submit')
    await flushPromises()
    expect(salesAdminApi.resolveDispute).toHaveBeenCalledWith(DISPUTE, 'Half refunded by agreement', 4000)
    expect(salesAdminApi.disputes).toHaveBeenCalledTimes(2) // the list is refreshed
    expect(w.find('[data-testid="dispute-resolve-popup"]').exists()).toBe(false)
  })

  it('shows a failed decision inside the pop-up, which stays open', async () => {
    vi.mocked(salesAdminApi.resolveDispute).mockRejectedValue({ response: { data: { message: 'Refund exceeds what was paid' } } })
    const w = mountView()
    await flushPromises()
    const row = w.find('[data-testid="dispute-PO-2"]')
    await row.find('[data-testid="dispute-resolve-open"]').trigger('click')
    await row.find('textarea').setValue('Refund everything')
    await row.find('[data-testid="dispute-resolve"]').trigger('submit')
    await flushPromises()
    const popup = w.find('[data-testid="dispute-resolve-popup"]')
    expect(popup.find('[data-testid="dispute-resolve-error"]').text()).toBe('Refund exceeds what was paid')
    expect(w.findAll('[role="alert"]')).toHaveLength(1)
  })

  it('points to the central Settings page for the cancellation terms', async () => {
    const w = mountView()
    await flushPromises()
    expect(w.find('[data-testid="terms-link"]').exists()).toBe(true)
    expect(w.find('[data-testid="terms-save"]').exists()).toBe(false)
    expect(salesAdminApi.terms).not.toHaveBeenCalled()
  })
})
