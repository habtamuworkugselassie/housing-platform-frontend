import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import AdminExhibitionInterestsView from './AdminExhibitionInterestsView.vue'
import { adminApi } from '../api/admin.api'
import { adminBadgesChanged } from '../composables/useAdmin'

vi.mock('../api/admin.api', () => ({
  adminApi: { getExhibitionInterests: vi.fn(), getPendingSponsorshipApplications: vi.fn(), inviteLeadToReserve: vi.fn(), approveOrganization: vi.fn() }
}))

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })
const lead = (o: Record<string, unknown> = {}) => ({ id: 'x1', email: 'sara@noah.et', company: 'Noah Real Estate', interestType: 'exhibitor', createdAt: '2026-12-01T10:00:00', reservations: [], reserveInvitedAt: null, organizationId: null, ...o })
const pageOf = (content: unknown[]) => ({ data: { content, totalPages: 1, totalElements: content.length } })

const mountView = () =>
  mount(AdminExhibitionInterestsView, {
    global: { plugins: [i18n], stubs: { AdminLayout: { template: '<div><slot /></div>' }, ExpoWorkspaceBar: true, ProvisionPrimaryUserModal: true, RouterLink: { props: ['to'], template: '<a><slot /></a>' } } }
  })

describe('AdminExhibitionInterestsView', () => {
  beforeEach(() => {
    Object.values(adminApi).forEach((f) => vi.mocked(f).mockReset())
    vi.mocked(adminApi.getPendingSponsorshipApplications).mockResolvedValue([] as any)
  })

  it('shows the invitation on the row as soon as a lead is invited to reserve', async () => {
    vi.mocked(adminApi.getExhibitionInterests).mockResolvedValue(pageOf([lead()]) as any)
    vi.mocked(adminApi.inviteLeadToReserve).mockResolvedValue({ data: lead({ reserveInvitedAt: '2026-12-21T09:00:00' }) } as any)
    const w = mountView()
    await flushPromises()
    const row = () => w.find('[data-testid="lead-x1"]')
    expect(row().text()).toContain('admin.exhibitionInterests.inviteToReserve')
    expect(row().text()).not.toContain('admin.exhibitionInterests.invitedAt')
    const reads = vi.mocked(adminApi.getExhibitionInterests).mock.calls.length

    await w.find('[data-testid="invite-x1"]').trigger('click')
    await flushPromises()
    expect(adminApi.inviteLeadToReserve).toHaveBeenCalledWith('x1')
    // Not read again from the server: the answer itself is shown on the row.
    expect(adminApi.getExhibitionInterests).toHaveBeenCalledTimes(reads)
    expect(row().text()).toContain('admin.exhibitionInterests.inviteAgain')
    expect(row().text()).toContain('admin.exhibitionInterests.invitedAt')
  })

  it('tells the menu its count of organizations to approve changed, after one is approved here', async () => {
    const pending = lead({ organizationId: 'o1', organizationStatus: 'PENDING_APPROVAL', contactVerifiedAt: '2026-12-02T10:00:00', primaryContactUserId: 'u1' })
    vi.mocked(adminApi.getExhibitionInterests).mockResolvedValue(pageOf([pending]) as any)
    vi.mocked(adminApi.approveOrganization).mockResolvedValue({} as any)
    const before = adminBadgesChanged.value
    const w = mountView()
    await flushPromises()
    const approve = w.find('[data-testid="lead-x1"]').findAll('button').find((b) => b.text().includes('admin.exhibitionInterests.verifyApproveOrganization'))
    expect(approve).toBeTruthy()
    await approve!.trigger('click')
    await flushPromises()
    expect(adminApi.approveOrganization).toHaveBeenCalledWith('o1')
    expect(adminBadgesChanged.value).toBe(before + 1)
  })
})
