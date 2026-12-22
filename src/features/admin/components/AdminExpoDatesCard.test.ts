import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import AdminExpoDatesCard from './AdminExpoDatesCard.vue'
import { adminApi } from '@/features/admin/api/admin.api'
import { applyExpoDates, expoDates } from '@/shared/expoDates'
import shipped from '@/shared/expoDates.default.js'

vi.mock('@/features/admin/api/admin.api', () => ({ adminApi: { updateExpoDates: vi.fn() } }))
vi.mock('@/shared/api/client', () => ({ default: { get: vi.fn().mockResolvedValue({ data: {} }) } }))
const auth = { hasRole: (r: string) => r === 'SUPER_ADMIN' }
vi.mock('@/features/auth', () => ({ useAuthStore: () => auth }))

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })
const mountCard = () => mount(AdminExpoDatesCard, { global: { plugins: [i18n], mocks: { $tr: (s: string) => s } } })
const FEBRUARY = { startDate: '2027-02-20', endDate: '2027-02-24', texts: { ...shipped.texts, expo_dates: '20–24 February 2027' } }

describe('Expo dates card', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    auth.hasRole = (r: string) => r === 'SUPER_ADMIN'
    applyExpoDates(shipped)
  })

  it('a super admin moves the Expo and the site says the new date at once', async () => {
    vi.mocked(adminApi.updateExpoDates).mockResolvedValue({ expo: FEBRUARY } as any)
    const w = mountCard()
    await flushPromises()
    expect((w.find('[data-testid="expo-start"]').element as HTMLInputElement).value).toBe('2027-01-09')
    expect(w.find('[data-testid="expo-dates-save"]').attributes('disabled')).toBeDefined()
    await w.find('[data-testid="expo-start"]').setValue('2027-02-20')
    await w.find('[data-testid="expo-end"]').setValue('2027-02-24')
    await w.find('[data-testid="expo-dates-save"]').trigger('click')
    await flushPromises()
    expect(adminApi.updateExpoDates).toHaveBeenCalledWith({ startDate: '2027-02-20', endDate: '2027-02-24' })
    expect(expoDates.texts.expo_dates).toBe('20–24 February 2027')
    expect(w.find('[data-testid="expo-dates-now"]').text()).toContain('20–24 February 2027')
    expect(w.find('[data-testid="expo-dates-saved"]').exists()).toBe(true)
  })

  it('refuses a last day before the first, and shows a failure in the card', async () => {
    const w = mountCard()
    await flushPromises()
    await w.find('[data-testid="expo-start"]').setValue('2027-02-24')
    await w.find('[data-testid="expo-end"]').setValue('2027-02-20')
    expect(w.find('[data-testid="expo-dates-save"]').attributes('disabled')).toBeDefined()
    await w.find('[data-testid="expo-end"]').setValue('2027-02-26')
    vi.mocked(adminApi.updateExpoDates).mockRejectedValueOnce({ response: { data: { message: 'Not allowed' } } })
    await w.find('[data-testid="expo-dates-save"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="expo-dates-error"]').text()).toBe('Not allowed')
    expect(expoDates.startDate).toBe('2027-01-09')
  })

  it('another admin reads the dates and cannot change them', async () => {
    auth.hasRole = (r: string) => r === 'ADMIN'
    const w = mountCard()
    await flushPromises()
    expect(w.find('[data-testid="expo-dates-save"]').exists()).toBe(false)
    expect(w.find('[data-testid="expo-start"]').attributes('disabled')).toBeDefined()
  })
})
