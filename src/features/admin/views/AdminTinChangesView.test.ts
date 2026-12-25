import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createI18n } from 'vue-i18n'
import en from '@/i18n/locales/en.json'
import AdminTinChangesView from './AdminTinChangesView.vue'
import { companyTinApi } from '@/features/workspace/api/companyTin.api'

vi.mock('@/features/workspace/api/companyTin.api', async (orig) => {
  const actual: any = await orig()
  return { ...actual, companyTinApi: { adminList: vi.fn(), adminGet: vi.fn(), adminCount: vi.fn(), act: vi.fn() } }
})

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en }, missingWarn: false, fallbackWarn: false })
const row = { id: 'c1', organizationId: 'o1', organizationName: 'Noah Homes', currentTin: '0011111111', requestedTin: '0022222222', reason: 'We merged', status: 'PENDING', etradeOutcome: 'FOUND', etradeNameMatches: false, tinUsedByOther: true, createdAt: '2026-12-20T09:00:00Z' }
const full = { ...row, requestedByName: 'Abel T.', etradeSnapshot: { tin: '0022222222', businessName: 'Somebody Else PLC', hasActiveLicense: true, businesses: [] } }

const mountView = () =>
  mount(AdminTinChangesView, { global: { plugins: [i18n, createPinia()], stubs: { AdminLayout: { template: '<div><slot /></div>' } } } })
const openCase = async (w: ReturnType<typeof mountView>) => {
  await w.find('[data-testid="review-c1"]').trigger('click')
  await flushPromises()
}

/** The admins' queue of TIN change requests. */
describe('AdminTinChangesView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(companyTinApi.adminList).mockResolvedValue({ content: [row], totalPages: 1, totalElements: 1 } as any)
    vi.mocked(companyTinApi.adminGet).mockResolvedValue(full as any)
  })

  it('asks the server for the waiting requests, oldest first, and flags what a reviewer must see', async () => {
    const w = mountView()
    await flushPromises()
    expect(companyTinApi.adminList).toHaveBeenCalledWith({ page: 0, size: 25, sort: 'createdAt,asc', status: 'PENDING' })
    const line = w.find('[data-testid="tin-change-c1"]')
    expect(line.text()).toContain('Noah Homes')
    expect(line.text()).toContain('On eTrade under another name')
    expect(line.find('[data-testid="flag-used"]').exists()).toBe(true)
  })

  it('shows the record eTrade returned when it was asked, without asking again', async () => {
    const w = mountView()
    await flushPromises()
    await openCase(w)
    expect(w.find('[data-testid="etrade-business-name"]').text()).toBe('Somebody Else PLC')
    // A stored record: no button to fetch.
    expect(w.find('[data-testid="etrade-check-button"]').exists()).toBe(false)
    expect(w.find('[data-testid="tin-change-case"]').text()).toContain('We merged')
  })

  it('approves with a note and refuses only with a reason', async () => {
    vi.mocked(companyTinApi.act).mockResolvedValueOnce({ ...full, status: 'APPROVED' } as any)
    const w = mountView()
    await flushPromises()
    await openCase(w)
    await w.find('[data-testid="case-reject-open"]').trigger('click')
    expect(w.find('[data-testid="case-reject-submit"]').attributes('disabled')).toBeDefined()

    await w.find('[data-testid="case-approve-open"]').trigger('click')
    await w.find('[data-testid="case-approve-note"]').setValue('Seen the certificate')
    await w.find('[data-testid="case-approve-form"]').trigger('submit')
    await flushPromises()
    expect(companyTinApi.act).toHaveBeenCalledWith('c1', 'approve', 'Seen the certificate')
    expect(w.find('[data-testid="case-status"]').text()).toBe('Approved')
    // Decided: nothing more to do on it.
    expect(w.find('[data-testid="case-actions"]').exists()).toBe(false)
  })

  it('says so when eTrade gave no answer, and asks again', async () => {
    vi.mocked(companyTinApi.adminGet).mockResolvedValue({ ...row, etradeOutcome: 'UNAVAILABLE', etradeNameMatches: undefined } as any)
    vi.mocked(companyTinApi.act).mockRejectedValueOnce({ response: { data: { message: 'eTrade could not be reached' } } })
    const w = mountView()
    await flushPromises()
    await openCase(w)
    expect(w.find('[data-testid="case-unavailable"]').exists()).toBe(true)
    await w.find('[data-testid="case-recheck"]').trigger('click')
    await flushPromises()
    expect(companyTinApi.act).toHaveBeenCalledWith('c1', 'recheck')
    expect(w.find('[data-testid="case-error"]').text()).toContain('could not be reached')
  })
})
