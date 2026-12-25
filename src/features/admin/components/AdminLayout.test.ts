import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import AdminLayout from './AdminLayout.vue'
import api from '@/shared/api/client'
import { adminApi } from '../api/admin.api'
import { enquiryApi } from '@/features/enquiry/api/enquiry.api'
import { refreshAdminBadges } from '../composables/useAdmin'

vi.mock('@/shared/api/client', () => ({ default: { get: vi.fn() }, mediaUrl: (u: string) => u }))
vi.mock('../api/admin.api', () => ({ adminApi: { getStats: vi.fn() } }))
vi.mock('@/features/property/api/documents.api', () => ({ documentsApi: { adminList: vi.fn().mockResolvedValue({ content: [], totalElements: 4 }) } }))
vi.mock('@/features/workspace/api/companyTin.api', () => ({ companyTinApi: { adminCount: vi.fn().mockResolvedValue(2) } }))
vi.mock('@/features/property/api/verification.api', () => ({ verificationApi: { adminCount: vi.fn().mockResolvedValue(6) } }))
vi.mock('@/shared/api/notifications.api', () => ({ notificationsApi: { list: vi.fn().mockResolvedValue([]), unreadCount: vi.fn().mockResolvedValue(0), markRead: vi.fn(), markAllRead: vi.fn() } }))
vi.mock('@/features/enquiry/api/enquiry.api', () => ({ enquiryApi: { adminCountNew: vi.fn() } }))
vi.mock('@/features/auth', () => ({ useAuthStore: () => ({ isAdmin: true, hasRole: () => true, user: null }) }))
vi.mock('vue-router', () => ({ useRoute: () => ({ path: '/admin/reports' }), useRouter: () => ({ push: vi.fn() }) }))
vi.mock('@/i18n/autoText', () => ({ tr: (s: string) => s, trf: (s: string, v: Record<string, unknown> = {}) => s.replace(/\{\{(\w+)\}\}/g, (w: string, k: string) => String(v[k] ?? w)) }))

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })
const mountLayout = () =>
  mount(AdminLayout, {
    global: {
      plugins: [i18n],
      stubs: { LocaleSwitcher: true, UserDropdown: true, AdminVersionFooter: true, RouterLink: { props: ['to'], template: '<a :data-nav="to"><slot /></a>' } }
    }
  })
const badge = (w: ReturnType<typeof mountLayout>, path: string) => w.find(`[data-nav="${path}"]`).text()

/** The counts in the menu are read when the layout opens, and again when a screen says one changed. */
describe('AdminLayout: the counts beside the menu entries', () => {
  beforeEach(() => vi.clearAllMocks())

  it('reads them again after a screen changed what is waiting', async () => {
    vi.mocked(api.get).mockResolvedValueOnce({ data: { openCount: 3 } })
    vi.mocked(enquiryApi.adminCountNew).mockResolvedValueOnce(5)
    vi.mocked(adminApi.getStats).mockResolvedValueOnce({ data: { pendingApprovals: 2 } } as any)
    const w = mountLayout()
    await flushPromises()
    expect(badge(w, '/admin/reports')).toContain('3')
    expect(badge(w, '/admin/enquiries')).toContain('5')
    expect(badge(w, '/admin/organizations')).toContain('2')

    // The bell lists the same things that wait, each leading to its own page.
    expect(w.find('[data-testid="bell-dot"]').exists()).toBe(true)
    await w.find('[data-testid="portal-bell"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="bell-waiting-organizations"]').attributes('data-nav')).toBe('/admin/organizations')
    expect(w.find('[data-testid="bell-waiting-organizations"]').text()).toContain('2')
    expect(w.find('[data-testid="bell-waiting-enquiries"]').attributes('data-nav')).toBe('/admin/enquiries')
    expect(w.find('[data-testid="bell-waiting-documents"]').attributes('data-nav')).toBe('/admin/property-documents')
    expect(w.find('[data-testid="bell-waiting-documents"]').text()).toContain('4')
    expect(w.find('[data-testid="bell-waiting-verifications"]').attributes('data-nav')).toBe('/admin/property-verifications')
    expect(w.find('[data-testid="bell-waiting-verifications"]').text()).toContain('6')
    expect(w.find('[data-testid="bell-waiting-tinChanges"]').attributes('data-nav')).toBe('/admin/organization-tin-changes')
    expect(w.find('[data-testid="bell-waiting-reports"]').attributes('data-nav')).toBe('/admin/reports')

    vi.mocked(api.get).mockResolvedValueOnce({ data: { openCount: 2 } })
    vi.mocked(enquiryApi.adminCountNew).mockResolvedValueOnce(4)
    vi.mocked(adminApi.getStats).mockResolvedValueOnce({ data: { pendingApprovals: 1 } } as any)
    refreshAdminBadges()
    await flushPromises()
    expect(api.get).toHaveBeenCalledTimes(2)
    expect(badge(w, '/admin/reports')).toContain('2')
    expect(badge(w, '/admin/enquiries')).toContain('4')
    expect(badge(w, '/admin/organizations')).toContain('1')
  })
})
