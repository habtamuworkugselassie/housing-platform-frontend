import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import AdminSeedDataView from './AdminSeedDataView.vue'
import { adminSeedApi } from '../seed.api'
import { reservationApi } from '@/features/reservation/api/reservation.api'

// The app's own confirm/prompt pop-ups, answered here through the browser spies the tests set up.
vi.mock('@/shared/dialogs', () => ({
  confirmDialog: vi.fn(async (m: string) => window.confirm(m)),
  promptDialog: vi.fn(async (m: string) => window.prompt(m)),
  notify: vi.fn()
}))

vi.mock('@/features/reservation/api/reservation.api', () => ({ reservationApi: { updateBooths: vi.fn() } }))

vi.mock('../seed.api', () => ({
  adminSeedApi: { confirmedStatus: vi.fn(), loadConfirmed: vi.fn(), loadConfirmedExcel: vi.fn(), confirmedTemplate: vi.fn(), sample: vi.fn(), addSample: vi.fn(), addDeveloperDemo: vi.fn(), removeSample: vi.fn(), organizations: vi.fn(), previewOrganization: vi.fn(), deleteOrganization: vi.fn() }
}))
const auth = { hasRole: (r: string) => r === 'SUPER_ADMIN' }
vi.mock('@/features/auth', () => ({ useAuthStore: () => auth }))

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })
const STATUS = {
  companies: 2,
  loaded: 1,
  details: [
    { key: 'merit', name: 'Merit Properties PLC', seed: true, loaded: true, organizationStatus: 'APPROVED', tier: 'PLATINUM', reservation: 'RSV-AAA111', reservationStatus: 'SIGNED', booths: ['C101', 'C102'], amount: 1700000, amountPaid: 0, application: 'PENDING' },
    { key: 'elfro', name: 'Elfro', seed: true, loaded: false, organizationStatus: null, tier: 'GOLD', reservation: null, reservationStatus: null, booths: [], amount: null, amountPaid: null, application: null }
  ]
}
const SAMPLE = {
  present: true,
  developerPresent: true,
  preview: {
    willRemove: { organizations: 5, listings: 24, quoteRequests: 3, orders: 4, tenders: 2, bids: 3 },
    kept: [{ kind: 'organization', name: 'Derba Cement', reason: '1 order(s) and 0 quote request(s) submitted by real customers' }]
  }
}

const ORG = { id: 'o1', name: 'Test Builders PLC', type: 'CONTRACTOR', status: 'PENDING_APPROVAL', sample: false, registrationNumber: null, source: 'registered', createdAt: null }
const PREVIEW = { id: 'o1', name: 'Test Builders PLC', status: 'PENDING_APPROVAL', sample: false, blocked: false, blockedReason: null, rowsDeleted: 7, affected: [{ table: 'market_listings', action: 'delete', rows: 4 }, { table: 'product_orders', action: 'delete', rows: 2 }] }

const mountView = () =>
  mount(AdminSeedDataView, { global: { plugins: [i18n], stubs: { AdminLayout: { template: '<div><slot /></div>' } } } })

describe('AdminSeedDataView', () => {
  beforeEach(() => {
    Object.values(adminSeedApi).forEach((f) => vi.mocked(f).mockReset())
    vi.mocked(adminSeedApi.confirmedStatus).mockResolvedValue(STATUS as any)
    vi.mocked(adminSeedApi.sample).mockResolvedValue(SAMPLE as any)
    vi.mocked(adminSeedApi.organizations).mockResolvedValue([ORG] as any)
    auth.hasRole = (r: string) => r === 'SUPER_ADMIN'
    vi.spyOn(window, 'confirm').mockReturnValue(true)
  })

  it('shows which confirmed sponsors are loaded and loads them on request', async () => {
    vi.mocked(adminSeedApi.loadConfirmed).mockResolvedValue({ companies: 2, organizationsCreated: 1, details: [] })
    const w = mountView()
    await flushPromises()
    expect(w.find('[data-testid="company-merit"]').text()).toContain('RSV-AAA111')
    expect(w.find('[data-testid="company-merit"]').text()).toContain('C101, C102')
    expect(w.find('[data-testid="company-merit"]').text()).toContain('1,700,000')
    expect(w.find('[data-testid="company-merit"]').text()).toContain('PENDING')
    await w.find('[data-testid="confirmed-load"]').trigger('click')
    await flushPromises()
    expect(adminSeedApi.loadConfirmed).toHaveBeenCalledWith(false)
    expect(adminSeedApi.confirmedStatus).toHaveBeenCalledTimes(2) // refreshed
  })

  it('previews what removal deletes and what it keeps, then removes only after confirmation', async () => {
    vi.mocked(adminSeedApi.removeSample).mockResolvedValue({ organizations: 5, listings: 24, quoteRequests: 3, orders: 4, tenders: 2, bids: 3 })
    const w = mountView()
    await flushPromises()
    expect(w.find('[data-testid="sample-preview"]').text()).toContain('24')
    expect(w.find('[data-testid="sample-kept"]').text()).toContain('Derba Cement')
    vi.mocked(window.confirm).mockReturnValueOnce(false)
    await w.find('[data-testid="sample-remove"]').trigger('click')
    expect(adminSeedApi.removeSample).not.toHaveBeenCalled()
    await w.find('[data-testid="sample-remove"]').trigger('click')
    await flushPromises()
    expect(adminSeedApi.removeSample).toHaveBeenCalledTimes(1)
  })

  it('offers the removal to a super admin only', async () => {
    auth.hasRole = () => false
    const w = mountView()
    await flushPromises()
    expect(w.find('[data-testid="sample-remove"]').exists()).toBe(false)
  })

  it('offers to add sample data when there is none', async () => {
    vi.mocked(adminSeedApi.sample).mockResolvedValue({ present: false, developerPresent: false, preview: null })
    vi.mocked(adminSeedApi.addSample).mockResolvedValue()
    const w = mountView()
    await flushPromises()
    expect(w.find('[data-testid="sample-remove"]').exists()).toBe(false)
    await w.find('[data-testid="sample-add"]').trigger('click')
    await flushPromises()
    expect(adminSeedApi.addSample).toHaveBeenCalled()
  })

  it('deletes an organization only after the preview and its exact name are confirmed', async () => {
    vi.mocked(adminSeedApi.previewOrganization).mockResolvedValue(PREVIEW as any)
    vi.mocked(adminSeedApi.deleteOrganization).mockResolvedValue({ name: 'Test Builders PLC', rowsDeleted: 7, rowsUnlinked: 1, affected: [] })
    const w = mountView()
    await flushPromises()
    // The organizations are the shared table; the server's search is its only search box.
    const list = w.find('[data-testid="purge-list"]')
    expect(list.find('[data-testid="org-o1"]').element.tagName).toBe('TR')
    expect(list.find('[data-testid="purge-search"]').exists()).toBe(true)
    expect(list.find('[data-testid="table-search"]').exists()).toBe(false)
    await w.find('[data-testid="org-o1"] [data-testid="purge-choose"]').trigger('click')
    await flushPromises()
    const box = w.find('[data-testid="purge-preview"]')
    expect(box.text()).toContain('market listings')
    expect(box.text()).toContain('4')
    // Wrong name: the button stays off and nothing is sent.
    await w.find('[data-testid="purge-name"]').setValue('Test Builders')
    expect(w.find('[data-testid="purge-confirm"]').attributes('disabled')).toBeDefined()
    await w.find('[data-testid="purge-name"]').setValue('Test Builders PLC')
    await w.find('[data-testid="purge-confirm"]').trigger('click')
    await flushPromises()
    expect(adminSeedApi.deleteOrganization).toHaveBeenCalledWith('o1', 'Test Builders PLC')
    expect(w.find('[data-testid="purge-preview"]').exists()).toBe(false)
    expect(adminSeedApi.organizations).toHaveBeenCalledTimes(2) // the list is refreshed
  })

  it('does not offer a blocked organization for deletion, and hides the list from other admins', async () => {
    vi.mocked(adminSeedApi.previewOrganization).mockResolvedValue({ ...PREVIEW, blocked: true, blockedReason: 'This is the organizer' } as any)
    const w = mountView()
    await flushPromises()
    await w.find('[data-testid="purge-choose"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="purge-confirm"]').exists()).toBe(false)
    expect(w.find('[data-testid="purge-preview"]').text()).toContain('This is the organizer')

    auth.hasRole = () => false
    const other = mountView()
    await flushPromises()
    expect(other.find('[data-testid="purge-search"]').exists()).toBe(false)
  })

  it('loads an uploaded workbook, approving the organizations when asked', async () => {
    vi.mocked(adminSeedApi.loadConfirmedExcel).mockResolvedValue({ companies: 3, organizationsCreated: 3, details: [{ key: 'a', name: 'Abay', organization: 'created', buildingsAdded: 0, listingsAdded: 0, reservation: null, booths: [], notes: ['Approved (was pending approval)'], amount: null, application: null }] })
    const w = mountView()
    await flushPromises()
    expect(w.find('[data-testid="confirmed-upload"]').attributes('disabled')).toBeDefined() // no file yet
    const file = new File(['x'], 'list.xlsx')
    const input = w.find('[data-testid="confirmed-file"]')
    Object.defineProperty(input.element, 'files', { value: [file] })
    await input.trigger('change')
    await w.find('[data-testid="confirmed-approve"]').setValue(true)
    await w.find('[data-testid="confirmed-upload"]').trigger('click')
    await flushPromises()
    expect(adminSeedApi.loadConfirmedExcel).toHaveBeenCalledWith(file, true)
    expect(w.find('[data-testid="confirmed-report"]').text()).toContain('Approved (was pending approval)')
  })

  it('releases an occupied booth with the floor plan update and loads again', async () => {
    const blockedReport = { companies: 1, organizationsCreated: 0, details: [{ key: 'blue', name: 'Blue Power', organization: 'existing', buildingsAdded: 0, listingsAdded: 0, reservation: 'RSV-BBB222', booths: [], notes: [], amount: 250000, application: 'PENDING', blockedBooths: [{ code: 'A105', status: 'HELD', heldBy: 'RSV-ZZZ999', heldByCompany: 'Other Co' }] }] }
    const cleanReport = { ...blockedReport, details: [{ ...blockedReport.details[0], booths: ['A105'], blockedBooths: [] }] }
    vi.mocked(adminSeedApi.loadConfirmed).mockResolvedValueOnce(blockedReport as any).mockResolvedValueOnce(cleanReport as any)
    vi.mocked(reservationApi.updateBooths).mockResolvedValue([] as any)
    const w = mountView()
    await flushPromises()
    await w.find('[data-testid="confirmed-load"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="blocked-A105"]').exists()).toBe(true)
    await w.find('[data-testid="release-one"]').trigger('click')
    await flushPromises()
    expect(reservationApi.updateBooths).toHaveBeenCalledWith({ codes: ['A105'], status: 'AVAILABLE' })
    expect(adminSeedApi.loadConfirmed).toHaveBeenCalledTimes(2)
    expect(w.find('[data-testid="confirmed-blocked"]').exists()).toBe(false)
  })

  it('opens the delete confirmation as a pop-up at once, closeable, and forgives case and spacing in the name', async () => {
    let answer: (v: unknown) => void = () => {}
    vi.mocked(adminSeedApi.previewOrganization).mockReturnValue(new Promise((r) => (answer = r)) as any)
    vi.mocked(adminSeedApi.deleteOrganization).mockResolvedValue({ name: 'Test Builders PLC', rowsDeleted: 7, rowsUnlinked: 0, affected: [] })
    const w = mountView()
    await flushPromises()
    await w.find('[data-testid="purge-choose"]').trigger('click')
    // Before the server answers the pop-up is already on screen.
    expect(w.find('[data-testid="purge-overlay"]').exists()).toBe(true)
    expect(w.find('[data-testid="purge-loading"]').exists()).toBe(true)
    expect(w.find('[data-testid="purge-preview"]').attributes('aria-modal')).toBe('true')
    answer(PREVIEW)
    await flushPromises()
    await w.find('[data-testid="purge-cancel"]').trigger('click')
    expect(w.find('[data-testid="purge-overlay"]').exists()).toBe(false)

    vi.mocked(adminSeedApi.previewOrganization).mockResolvedValue(PREVIEW as any)
    await w.find('[data-testid="purge-choose"]').trigger('click')
    await flushPromises()
    await w.find('[data-testid="purge-name"]').setValue('  test builders  plc ')
    await w.find('[data-testid="purge-confirm"]').trigger('click')
    await flushPromises()
    expect(adminSeedApi.deleteOrganization).toHaveBeenCalledWith('o1', 'Test Builders PLC')
  })

  it('shows a failed delete inside the pop-up', async () => {
    vi.mocked(adminSeedApi.previewOrganization).mockResolvedValue(PREVIEW as any)
    vi.mocked(adminSeedApi.deleteOrganization).mockRejectedValue({ response: { data: { message: 'Shared records are linked to it' } } })
    const w = mountView()
    await flushPromises()
    await w.find('[data-testid="purge-choose"]').trigger('click')
    await flushPromises()
    await w.find('[data-testid="purge-name"]').setValue('Test Builders PLC')
    await w.find('[data-testid="purge-confirm"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="purge-error"]').text()).toContain('Shared records')
    expect(w.find('[data-testid="purge-overlay"]').exists()).toBe(true)
  })
})
