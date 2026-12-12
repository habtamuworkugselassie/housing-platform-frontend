import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import AdminRefundsView from './AdminRefundsView.vue'
import { salesAdminApi } from '@/features/sales/sales.api'

vi.mock('@/features/sales/sales.api', () => ({
  salesAdminApi: { terms: vi.fn(), setTerms: vi.fn(), refunds: vi.fn(), disputes: vi.fn(), refundSent: vi.fn(), resolveDispute: vi.fn() }
}))
const auth = { hasRole: (r: string) => r === 'SUPER_ADMIN' }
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
  })

  it('lists what is owed and records a refund as sent with its reference', async () => {
    vi.mocked(salesAdminApi.refundSent).mockResolvedValue()
    const w = mountView()
    await flushPromises()
    const row = w.find('[data-testid="refund-PO-1"]')
    expect(row.text()).toContain('CBE 1000')
    expect(row.text()).toContain('8,050')
    // No reference, no button.
    expect(row.find('[data-testid="refund-sent"]').attributes('disabled')).toBeDefined()
    await row.find('input').setValue(' RF-778 ')
    await row.find('[data-testid="refund-sent"]').trigger('click')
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
    await row.find('textarea').setValue('Half refunded by agreement')
    await row.find('input[type="number"]').setValue(4000)
    await row.find('[data-testid="dispute-resolve"]').trigger('click')
    await flushPromises()
    expect(salesAdminApi.resolveDispute).toHaveBeenCalledWith(DISPUTE, 'Half refunded by agreement', 4000)
  })

  it('lets only a super admin change the cancellation terms', async () => {
    vi.mocked(salesAdminApi.setTerms).mockResolvedValue({ buyerRefundPercent: 70, coolingOffDays: 5 })
    const w = mountView()
    await flushPromises()
    await w.find('[data-testid="terms-percent"]').setValue(70)
    await w.find('[data-testid="terms-days"]').setValue(5)
    await w.find('[data-testid="terms-save"]').trigger('click')
    await flushPromises()
    expect(salesAdminApi.setTerms).toHaveBeenCalledWith({ buyerRefundPercent: 70, coolingOffDays: 5 })

    auth.hasRole = (r: string) => r === 'ADMIN'
    const plain = mountView()
    await flushPromises()
    expect(plain.find('[data-testid="terms-save"]').exists()).toBe(false)
    expect(plain.find('[data-testid="terms-percent"]').attributes('disabled')).toBeDefined()
    expect(plain.text()).toContain('sales.admin.terms.superOnly')
  })
})
