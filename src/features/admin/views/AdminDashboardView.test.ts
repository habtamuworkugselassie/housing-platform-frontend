import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { ref } from 'vue'
import { createI18n } from 'vue-i18n'
import AdminDashboardView from './AdminDashboardView.vue'
import api from '@/shared/api/client'
import { salesAdminApi } from '@/features/sales/sales.api'

vi.mock('@/shared/api/client', () => ({ default: { get: vi.fn() } }))
vi.mock('@/features/sales/sales.api', () => ({ salesAdminApi: { refunds: vi.fn(), disputes: vi.fn() } }))
vi.mock('@/i18n/autoText', () => ({ tr: (s: string) => s, trf: (s: string, v: Record<string, unknown> = {}) => s.replace(/\{\{(\w+)\}\}/g, (w: string, k: string) => String(v[k] ?? w)) }))
vi.mock('../composables/useAdmin', () => ({
  useAdmin: () => ({ stats: ref({}), loading: ref(false), error: ref(null), loadStats: vi.fn() })
}))

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })
const stubs = {
  AdminLayout: { template: '<div><slot /></div>' },
  'router-link': { props: ['to'], template: '<a :href="to"><slot /></a>' }
}

/** The dashboard says what is waiting: money owed back, disputes, and reported content. */
describe('admin dashboard: what is waiting', () => {
  beforeEach(() => vi.clearAllMocks())

  it('counts refunds, disputes and reports, each linking to where it is dealt with', async () => {
    vi.mocked(salesAdminApi.refunds).mockResolvedValue([{}, {}] as any)
    vi.mocked(salesAdminApi.disputes).mockResolvedValue([{}] as any)
    vi.mocked(api.get).mockResolvedValue({ data: { openCount: 4 } })
    const w = mount(AdminDashboardView, { global: { plugins: [i18n], stubs } })
    await flushPromises()
    expect(w.find('[data-testid="waiting-refunds"]').text()).toContain('2')
    expect(w.find('[data-testid="waiting-refunds"]').attributes('href')).toBe('/admin/refunds')
    expect(w.find('[data-testid="waiting-disputes"]').text()).toContain('1')
    expect(w.find('[data-testid="waiting-reports"]').text()).toContain('4')
    expect(w.find('[data-testid="waiting-reports"]').attributes('href')).toBe('/admin/reports')
  })

  it('shows a dash for a count that cannot be read, and still shows the others', async () => {
    vi.mocked(salesAdminApi.refunds).mockRejectedValue(new Error('offline'))
    vi.mocked(salesAdminApi.disputes).mockResolvedValue([] as any)
    vi.mocked(api.get).mockResolvedValue({ data: { openCount: 0 } })
    const w = mount(AdminDashboardView, { global: { plugins: [i18n], stubs } })
    await flushPromises()
    expect(w.find('[data-testid="waiting-refunds"]').text()).toContain('—')
    expect(w.find('[data-testid="waiting-disputes"]').text()).toContain('0')
  })
})
