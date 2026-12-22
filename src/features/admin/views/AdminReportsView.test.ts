import { describe, expect, it, vi, beforeEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

vi.mock('@/shared/api/client', () => ({ default: { get: vi.fn(), put: vi.fn() } }))
import api from '@/shared/api/client'
import AdminReportsView from './AdminReportsView.vue'
import DataTable from '@/shared/components/DataTable.vue'
import { adminBadgesChanged } from '../composables/useAdmin'

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })
const stubs = {
  AdminLayout: { template: '<div><slot /></div>' },
  AdminFilterBar: true,
  'router-link': { props: ['to'], template: '<a :href="to"><slot /></a>' }
}
const REPORT = { id: 'r1', targetType: 'LISTING', targetId: 'rebar-12', targetTitle: 'Rebar 12mm', reason: 'FRAUD', details: 'Asks for payment outside the site.', reporterName: null, status: 'OPEN', createdAt: '2026-12-17T10:00:00' }

describe('admin: reported content', () => {
  beforeEach(() => vi.clearAllMocks())

  it('lists the open reports with what, why and a link to the record', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { content: [REPORT], totalPages: 1 } })
    const w = mount(AdminReportsView, { global: { plugins: [i18n], stubs } })
    await flushPromises()
    expect(api.get).toHaveBeenCalledWith('/admin/reports', { params: { status: 'OPEN', page: 0, size: 25 } })
    const row = w.find('[data-testid="report-r1"]')
    expect(row.text()).toContain('Rebar 12mm')
    expect(row.text()).toContain('Scam or fraud')
    expect(row.text()).toContain('Asks for payment outside the site.')
    expect(row.text()).toContain('A visitor')
    expect(w.find('[data-testid="report-open-r1"]').attributes('href')).toBe('/marketplace/listings/rebar-12')
    // A plain button to the record as well: on a phone the name alone does not look like a link.
    expect(w.find('[data-testid="report-view-r1"]').attributes('href')).toBe('/marketplace/listings/rebar-12')
    expect(w.find('[data-testid="report-no-details-r1"]').exists()).toBe(false)
  })

  it('says so when the reporter wrote nothing, so the admin is not left looking for it', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { content: [{ ...REPORT, details: null }], totalPages: 1 } })
    const w = mount(AdminReportsView, { global: { plugins: [i18n], stubs } })
    await flushPromises()
    expect(w.find('[data-testid="report-no-details-r1"]').text()).toContain('wrote nothing more')
  })

  it('resolves a report with a note, in a pop-up, and shows a failure inside it', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { content: [REPORT], totalPages: 1 } })
    vi.mocked(api.put).mockRejectedValueOnce({ response: { data: { message: 'Report not found' } } }).mockResolvedValueOnce({ data: { ...REPORT, status: 'RESOLVED' } })
    const w = mount(AdminReportsView, { global: { plugins: [i18n], stubs }, attachTo: document.body })
    await flushPromises()
    await w.find('[data-testid="report-resolve-r1"]').trigger('click')
    const form = () => document.querySelector('[data-testid="report-resolve-form"]') as HTMLFormElement
    expect(form()).not.toBeNull()
    const note = form().querySelector('textarea') as HTMLTextAreaElement
    note.value = 'Listing removed.'
    note.dispatchEvent(new Event('input'))
    form().dispatchEvent(new Event('submit'))
    await flushPromises()
    expect(form().textContent).toContain('Report not found')
    form().dispatchEvent(new Event('submit'))
    await flushPromises()
    expect(api.put).toHaveBeenLastCalledWith('/admin/reports/r1/resolve', { note: 'Listing removed.' })
    expect(form()).toBeNull()
    w.unmount()
  })

  it('after a report is resolved, reads the open list again and tells the menu its count changed', async () => {
    const before = adminBadgesChanged.value
    // A copy: the view writes the answer into the row it was given.
    const open = { ...REPORT, status: 'OPEN' }
    vi.mocked(api.get)
      .mockResolvedValueOnce({ data: { content: [open], totalPages: 1 } })
      .mockResolvedValueOnce({ data: { content: [], totalPages: 0 } })
    vi.mocked(api.put).mockResolvedValueOnce({ data: { ...REPORT, status: 'RESOLVED' } })
    const w = mount(AdminReportsView, { global: { plugins: [i18n], stubs }, attachTo: document.body })
    await flushPromises()
    await w.find('[data-testid="report-resolve-r1"]').trigger('click')
    ;(document.querySelector('[data-testid="report-resolve-form"]') as HTMLFormElement).dispatchEvent(new Event('submit'))
    await flushPromises()
    expect(w.find('[data-testid="report-r1"]').exists()).toBe(false)
    expect(w.text()).toContain('No open reports.')
    expect(adminBadgesChanged.value).toBe(before + 1)
    w.unmount()
  })

  it('goes back a page when the last open report of the last page is resolved', async () => {
    const other = { ...REPORT, id: 'r0', targetTitle: 'Cement', status: 'OPEN' }
    const open = { ...REPORT, status: 'OPEN' }
    vi.mocked(api.get)
      .mockResolvedValueOnce({ data: { content: [other], totalPages: 2 } })
      .mockResolvedValueOnce({ data: { content: [open], totalPages: 2 } })
      .mockResolvedValueOnce({ data: { content: [], totalPages: 1 } })
      .mockResolvedValueOnce({ data: { content: [other], totalPages: 1 } })
    vi.mocked(api.put).mockResolvedValueOnce({ data: { ...REPORT, status: 'RESOLVED' } })
    const w = mount(AdminReportsView, { global: { plugins: [i18n], stubs }, attachTo: document.body })
    await flushPromises()
    w.findComponent(DataTable).vm.$emit('page', 1)
    await flushPromises()
    await w.find('[data-testid="report-resolve-r1"]').trigger('click')
    ;(document.querySelector('[data-testid="report-resolve-form"]') as HTMLFormElement).dispatchEvent(new Event('submit'))
    await flushPromises()
    expect(vi.mocked(api.get).mock.calls.map((c: any) => c[1].params.page)).toEqual([0, 1, 1, 0])
    expect(w.find('[data-testid="report-r0"]').exists()).toBe(true)
    w.unmount()
  })

  it('takes a reported broadcast down before resolving, when the admin ticks it', async () => {
    const live = { ...REPORT, id: 'r2', targetType: 'LIVE_BROADCAST', targetId: 'b1', targetTitle: 'Site tour', status: 'OPEN' }
    vi.mocked(api.get).mockResolvedValue({ data: { content: [live], totalPages: 1 } })
    vi.mocked(api.put).mockResolvedValue({ data: { ...live, status: 'RESOLVED' } })
    const w = mount(AdminReportsView, { global: { plugins: [i18n], stubs }, attachTo: document.body })
    await flushPromises()

    await w.find('[data-testid="report-resolve-r2"]').trigger('click')
    const box = document.querySelector('[data-testid="report-take-down"]') as HTMLInputElement
    box.click()
    ;(document.querySelector('[data-testid="report-resolve-form"]') as HTMLFormElement).dispatchEvent(new Event('submit'))
    await flushPromises()
    expect(vi.mocked(api.put).mock.calls.map((c) => c[0])).toEqual(['/admin/exhibition/live/b1/take-down', '/admin/reports/r2/resolve'])
    w.unmount()
  })

  it('says so when there is nothing open, and when the list cannot be loaded', async () => {
    vi.mocked(api.get).mockResolvedValueOnce({ data: { content: [], totalPages: 0 } })
    let w = mount(AdminReportsView, { global: { plugins: [i18n], stubs } })
    await flushPromises()
    expect(w.text()).toContain('No open reports.')
    vi.mocked(api.get).mockRejectedValueOnce(new Error('offline'))
    w = mount(AdminReportsView, { global: { plugins: [i18n], stubs } })
    await flushPromises()
    expect(w.find('[role="alert"]').text()).toContain('The reports could not be loaded.')
  })
})
