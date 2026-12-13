import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import AdminCancellationTermsCard from './AdminCancellationTermsCard.vue'
import AdminOutreachSettingsCard from './AdminOutreachSettingsCard.vue'
import AdminBoothPricesCard from './AdminBoothPricesCard.vue'
import { salesAdminApi } from '@/features/sales/sales.api'
import { outreachApi } from '@/features/outreach/api/outreach.api'
import { reservationApi } from '@/features/reservation/api/reservation.api'

vi.mock('@/features/sales/sales.api', () => ({ salesAdminApi: { terms: vi.fn(), setTerms: vi.fn() } }))
vi.mock('@/features/outreach/api/outreach.api', () => ({ outreachApi: { stats: vi.fn(), updateSettings: vi.fn() } }))
vi.mock('@/features/reservation/api/reservation.api', () => ({ reservationApi: { adminBooths: vi.fn(), setBoothPrices: vi.fn() } }))
const auth = { hasRole: (r: string) => r === 'SUPER_ADMIN' }
vi.mock('@/features/auth', () => ({ useAuthStore: () => auth }))

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })
const mountCard = (c: any) => mount(c, { global: { plugins: [i18n] } })
const STATS = { dailyCap: 30, hourlyCap: 8, sendWindowStart: 9, sendWindowEnd: 17, followUpAfterDays: 5, autoQueueNew: true, timezone: 'Africa/Addis_Ababa' }

describe('settings cards', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    auth.hasRole = (r: string) => r === 'SUPER_ADMIN'
  })

  it('cancellation terms: a super admin changes them, other admins only read them', async () => {
    vi.mocked(salesAdminApi.terms).mockResolvedValue({ buyerRefundPercent: 90, coolingOffDays: 3 })
    vi.mocked(salesAdminApi.setTerms).mockResolvedValue({ buyerRefundPercent: 70, coolingOffDays: 5 })
    const w = mountCard(AdminCancellationTermsCard)
    await flushPromises()
    await w.find('[data-testid="terms-percent"]').setValue(70)
    await w.find('[data-testid="terms-days"]').setValue(5)
    await w.find('[data-testid="terms-save"]').trigger('click')
    await flushPromises()
    expect(salesAdminApi.setTerms).toHaveBeenCalledWith({ buyerRefundPercent: 70, coolingOffDays: 5 })

    auth.hasRole = (r: string) => r === 'ADMIN'
    const plain = mountCard(AdminCancellationTermsCard)
    await flushPromises()
    expect(plain.find('[data-testid="terms-save"]').exists()).toBe(false)
    expect(plain.find('[data-testid="terms-percent"]').attributes('disabled')).toBeDefined()
    expect(plain.text()).toContain('sales.admin.terms.superOnly')
  })

  it('outreach: shows the current caps and saves a change', async () => {
    vi.mocked(outreachApi.stats).mockResolvedValue(STATS as any)
    vi.mocked(outreachApi.updateSettings).mockResolvedValue({ ...STATS, dailyCap: 12 } as any)
    const w = mountCard(AdminOutreachSettingsCard)
    await flushPromises()
    const daily = w.find('[data-testid="settings-form"] input')
    expect((daily.element as HTMLInputElement).value).toBe('30')
    await daily.setValue('12')
    await w.find('[data-testid="settings-form"]').trigger('submit')
    await flushPromises()
    expect(outreachApi.updateSettings).toHaveBeenCalledWith(expect.objectContaining({ dailyCap: 12, hourlyCap: 8, sendWindowStart: 9, sendWindowEnd: 17, followUpAfterDays: 5, autoQueueNew: true }))
  })

  it('booth prices: starts from the current price of each type and sets the ones filled in', async () => {
    vi.mocked(reservationApi.adminBooths).mockResolvedValue([
      { code: 'A1', boothType: 'STANDARD', priceEtb: 250000 },
      { code: 'A2', boothType: 'CORNER', priceEtb: 400000 },
      { code: 'A3', boothType: 'PREMIUM', priceEtb: 600000 }
    ] as any)
    vi.mocked(reservationApi.setBoothPrices).mockResolvedValue({ STANDARD: 80, CORNER: 0, PREMIUM: 0 })
    const w = mountCard(AdminBoothPricesCard)
    await flushPromises()
    expect((w.find('[data-testid="price-CORNER"]').element as HTMLInputElement).value).toBe('400000')
    await w.find('[data-testid="price-STANDARD"]').setValue(260000)
    await w.find('[data-testid="price-form"]').trigger('submit')
    await flushPromises()
    expect(reservationApi.setBoothPrices).toHaveBeenCalledWith({ STANDARD: 260000, CORNER: 400000, PREMIUM: 600000 })
  })
})
