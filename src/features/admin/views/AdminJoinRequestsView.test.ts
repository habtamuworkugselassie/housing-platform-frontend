import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createI18n } from 'vue-i18n'
import AdminJoinRequestsView from './AdminJoinRequestsView.vue'
import { joinRequestsApi } from '@/features/workspace/api/joinRequests.api'
import { useAuthStore } from '@/features/auth'

vi.mock('@/features/workspace/api/joinRequests.api', async (orig) => {
  const actual: any = await orig()
  return { ...actual, joinRequestsApi: { adminPending: vi.fn(), adminDeclined: vi.fn(), approve: vi.fn(), reject: vi.fn() } }
})

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })
const pending = { id: 'j1', organizationId: 'o1', organizationName: 'Noah Homes', userId: 'u1', applicantName: 'Abel T.', applicantEmail: 'abel@example.com', requestedRole: 'REALTOR', status: 'PENDING', createdAt: '2026-12-30T09:00:00Z' }
const declined = { ...pending, id: 'j2', status: 'REJECTED', decidedAt: '2026-12-30T10:00:00Z', decisionNote: 'Not on our team' }

function mountAs(role: string) {
  const pinia = createPinia()
  setActivePinia(pinia)
  useAuthStore().user = { id: 'a1', email: 'admin@example.com', roles: [role], scopes: [] } as any
  return mount(AdminJoinRequestsView, { global: { plugins: [i18n, pinia], stubs: {
          AdminLayout: { template: '<div><slot /></div>' },
          // Runs its `action` prop on click, so approve/decline are testable without the pop-up.
          RowActionForm: { props: ['label', 'testid', 'action'], template: '<button :data-testid="testid" @click="action({ note: \'\' })">{{ label }}</button>' }
        } } })
}

/** The platform's view of company join requests. */
describe('AdminJoinRequestsView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(joinRequestsApi.adminPending).mockResolvedValue([pending] as any)
    vi.mocked(joinRequestsApi.adminDeclined).mockResolvedValue([declined] as any)
  })

  it('lets an admin decide a waiting request, and hides the declined list from a plain admin', async () => {
    vi.mocked(joinRequestsApi.approve).mockResolvedValue({ ...pending, status: 'APPROVED' } as any)
    const w = mountAs('ADMIN')
    await flushPromises()
    expect(w.find('[data-testid="join-j1"]').text()).toContain('Noah Homes')
    expect(w.find('[data-testid="tab-REJECTED"]').exists()).toBe(false)

    await w.find('[data-testid="join-approve-j1"]').trigger('click')
    await flushPromises()
    expect(joinRequestsApi.approve).toHaveBeenCalledWith('o1', 'j1')
    expect(w.find('[data-testid="join-j1"]').exists()).toBe(false)
  })

  it('shows a super admin the declined requests with the reason, to review', async () => {
    const w = mountAs('SUPER_ADMIN')
    await flushPromises()
    await w.find('[data-testid="tab-REJECTED"]').trigger('click')
    await flushPromises()
    expect(joinRequestsApi.adminDeclined).toHaveBeenCalled()
    const line = w.find('[data-testid="join-j2"]')
    expect(line.text()).toContain('Not on our team')
    expect(line.find('[data-testid="join-approve-j2"]').exists()).toBe(false)
  })
})
