import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createI18n } from 'vue-i18n'
import en from '@/i18n/locales/en.json'
import AdminPropertyVerificationsView from './AdminPropertyVerificationsView.vue'
import { verificationApi } from '@/features/property/api/verification.api'

vi.mock('@/features/property/api/verification.api', async (orig) => {
  const actual: any = await orig()
  return { ...actual, verificationApi: { adminList: vi.fn(), adminGet: vi.fn(), adminCount: vi.fn(), act: vi.fn(), saveNotes: vi.fn() } }
})
let superAdmin = false
vi.mock('@/features/auth', () => ({ useAuthStore: () => ({ hasRole: (r: string) => r === 'SUPER_ADMIN' && superAdmin }) }))

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en }, missingWarn: false, fallbackWarn: false })
const row = { id: 'v1', propertyId: 'p1', propertyTitle: 'Shop on Bole road', status: 'PENDING', parcelUpic: 'AA/BOLE/1', ownerName: 'Abebe', method: 'MANUAL', duplicateParcel: true, editable: false }
const full = {
  ...row,
  sellerKind: 'INDIVIDUAL',
  sameParcel: [{ verificationId: 'v0', propertyId: 'p0', propertyTitle: 'First listing', status: 'VERIFIED' }],
  documents: [{ document: { id: 'd1', documentType: 'TITLE_DEED', documentTypeLabel: 'Title deed', fileName: 'deed.pdf', status: 'PENDING', sha256: 'ab' }, changedSinceSubmitted: true }],
  auditLog: [{ fromStatus: 'DRAFT', toStatus: 'PENDING', actorName: 'Seller One', actorRole: 'SELLER', notes: 'Sent', createdAt: '2026-12-20T09:00:00Z' }]
}

const mountView = () =>
  mount(AdminPropertyVerificationsView, {
    global: { plugins: [i18n, createPinia()], stubs: { AdminLayout: { template: '<div><slot /></div>' }, EtradeCheck: true } }
  })

async function openCase(w: ReturnType<typeof mountView>) {
  await w.find('[data-testid="review-v1"]').trigger('click')
  await flushPromises()
}

/** The reviewers' queue of property verifications and the case a row opens. */
describe('AdminPropertyVerificationsView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    superAdmin = false
    vi.mocked(verificationApi.adminList).mockResolvedValue({ content: [row], totalPages: 1, totalElements: 1 } as any)
    vi.mocked(verificationApi.adminGet).mockResolvedValue(full as any)
  })

  it('asks the server for the waiting cases, oldest first, and flags a parcel listed twice', async () => {
    const w = mountView()
    await flushPromises()
    expect(verificationApi.adminList).toHaveBeenCalledWith({ page: 0, size: 25, sort: 'submittedAt,asc', status: 'PENDING' })
    expect(w.find('[data-testid="verification-v1"]').text()).toContain('Shop on Bole road')
    expect(w.find('[data-testid="flag-duplicate"]').exists()).toBe(true)

    await w.find('[data-testid="tab-VERIFIED"]').trigger('click')
    await flushPromises()
    expect(verificationApi.adminList).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'VERIFIED', page: 0 }))
  })

  it('opens the case with the other listing on the parcel, a changed file and its history', async () => {
    const w = mountView()
    await flushPromises()
    await openCase(w)
    expect(w.find('[data-testid="case-same-parcel"]').text()).toContain('First listing')
    expect(w.find('[data-testid="doc-changed"]').exists()).toBe(true)
    expect(w.find('[data-testid="verification-case"]').text()).toContain('Seller One')
    expect(w.find('[data-testid="case-seller"]').text()).toContain('optional for now')
  })

  it('verifies with the checklist that was ticked', async () => {
    vi.mocked(verificationApi.act).mockResolvedValue({ ...full, status: 'VERIFIED' } as any)
    const w = mountView()
    await flushPromises()
    await openCase(w)
    await w.find('[data-testid="case-verify-open"]').trigger('click')
    for (const k of ['ownerMatch', 'parcelMatch', 'encumbranceChecked']) await w.find(`[data-testid="case-verify-${k}"]`).setValue(true)
    await w.find('[data-testid="case-verify-form"]').trigger('submit')
    await flushPromises()
    expect(verificationApi.act).toHaveBeenCalledWith('v1', 'verify', expect.objectContaining({ ownerMatch: true, parcelMatch: true, encumbranceChecked: true, validMonths: 12 }))
    expect(w.find('[data-testid="case-status"]').text()).toBe('Verified')
  })

  it('shows the reason a step was refused inside its own pop-up', async () => {
    vi.mocked(verificationApi.act).mockRejectedValueOnce({ response: { data: { message: 'Confirm every point of the checklist first' } } })
    const w = mountView()
    await flushPromises()
    await openCase(w)
    await w.find('[data-testid="case-verify-open"]').trigger('click')
    await w.find('[data-testid="case-verify-form"]').trigger('submit')
    await flushPromises()
    expect(w.find('[data-testid="case-verify-error"]').text()).toContain('Confirm every point')
  })

  it('offers verifying without the checklist and withdrawing only to a super admin', async () => {
    const w = mountView()
    await flushPromises()
    await openCase(w)
    expect(w.find('[data-testid="case-override-form-open"]').exists()).toBe(false)
    w.unmount()

    superAdmin = true
    vi.mocked(verificationApi.adminGet).mockResolvedValue({ ...full, status: 'VERIFIED' } as any)
    const s = mountView()
    await flushPromises()
    await openCase(s)
    expect(s.find('[data-testid="case-revoke-open"]').exists()).toBe(true)
    expect(s.find('[data-testid="case-verify-open"]').exists()).toBe(false)
  })
})
