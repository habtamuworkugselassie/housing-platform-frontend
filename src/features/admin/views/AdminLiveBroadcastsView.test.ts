import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import en from '@/i18n/locales/en.json'
import AdminLiveBroadcastsView from './AdminLiveBroadcastsView.vue'
import { adminApi } from '../api/admin.api'

vi.mock('../api/admin.api', () => ({
  adminApi: {
    listLiveBroadcasts: vi.fn(),
    listLiveReports: vi.fn(),
    decideLiveReport: vi.fn(),
    listSimulcastTargets: vi.fn()
  }
}))
vi.mock('@/i18n/autoText', () => ({ tr: (s: string) => s }))
const confirmDialog = vi.fn()
vi.mock('@/shared/dialogs', () => ({ confirmDialog: (m: string) => confirmDialog(m) }))

const api = adminApi as unknown as Record<string, ReturnType<typeof vi.fn>>
const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en } })

const BROADCAST = { id: 'b1', title: 'Site tour', room: 'r1', broadcasterName: 'Abebe', status: 'ENDED', openReports: 2 }
const REPORT = { id: 'p1', broadcastId: 'b1', broadcastTitle: 'Site tour', broadcasterName: 'Abebe', broadcastStatus: 'ENDED', reason: 'HARASSMENT', details: 'Insults a buyer', status: 'OPEN', createdAt: '2026-12-18T09:00:00' }

async function mountView() {
  const wrapper = mount(AdminLiveBroadcastsView, {
    global: {
      plugins: [i18n],
      mocks: { $tr: (s: string) => s },
      stubs: { AdminLayout: { template: '<div><slot /></div>' } }
    }
  })
  await flushPromises()
  return wrapper
}

describe('AdminLiveBroadcastsView: reports from viewers', () => {
  beforeEach(() => {
    Object.values(api).forEach((f) => f.mockReset())
    confirmDialog.mockReset()
    api.listLiveBroadcasts.mockResolvedValue({ content: [BROADCAST] })
    api.listLiveReports.mockResolvedValue([REPORT])
  })

  it('shows how many reports are open and lists them', async () => {
    const w = await mountView()
    expect(w.find('[data-testid="open-reports"]').text()).toContain('(2)')
    expect(w.find('[data-testid="reported-b1"]').text()).toContain('2 reports from viewers')

    await w.find('[data-testid="open-reports"]').trigger('click')
    await flushPromises()
    expect(api.listLiveReports).toHaveBeenCalledWith(true)
    const row = w.find('[data-testid="report-p1"]')
    expect(row.text()).toContain('Harassment or hate')
    expect(row.text()).toContain('Insults a buyer')
  })

  it('takes a broadcast down only after the admin confirms', async () => {
    const w = await mountView()
    await w.find('[data-testid="open-reports"]').trigger('click')
    await flushPromises()

    confirmDialog.mockResolvedValue(false)
    await w.find('[data-testid="takedown-p1"]').trigger('click')
    await flushPromises()
    expect(api.decideLiveReport).not.toHaveBeenCalled()

    confirmDialog.mockResolvedValue(true)
    api.decideLiveReport.mockResolvedValue({})
    await w.find('[data-testid="takedown-p1"]').trigger('click')
    await flushPromises()
    expect(api.decideLiveReport).toHaveBeenCalledWith('p1', true)
  })

  it('dismisses without asking, and shows a failure inside the pop-up', async () => {
    const w = await mountView()
    await w.find('[data-testid="open-reports"]').trigger('click')
    await flushPromises()
    api.decideLiveReport.mockRejectedValue({ response: { data: { message: 'This report has already been closed.' } } })
    await w.find('[data-testid="dismiss-p1"]').trigger('click')
    await flushPromises()
    expect(confirmDialog).not.toHaveBeenCalled()
    expect(api.decideLiveReport).toHaveBeenCalledWith('p1', false)
    expect(w.find('[data-testid="reports-popup"] [data-testid="report-error"]').text()).toContain('already been closed')
  })
})
