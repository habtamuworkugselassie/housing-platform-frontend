import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import en from '@/i18n/locales/en.json'
import AdminLiveBroadcastsView from './AdminLiveBroadcastsView.vue'
import { adminApi } from '../api/admin.api'

vi.mock('../api/admin.api', () => ({
  adminApi: { listLiveBroadcasts: vi.fn(), takeDownLiveBroadcast: vi.fn(), listSimulcastTargets: vi.fn() }
}))
vi.mock('@/i18n/autoText', () => ({ tr: (s: string) => s }))
const confirmDialog = vi.fn()
vi.mock('@/shared/dialogs', () => ({ confirmDialog: (m: string) => confirmDialog(m) }))

const api = adminApi as unknown as Record<string, ReturnType<typeof vi.fn>>
const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en } })

const REPLAY = { id: 'b1', title: 'Site tour', room: 'r1', broadcasterName: 'Abebe', status: 'ENDED', recordingUrl: '/api/v1/uploads/live/b1.mp4' }
const NO_RECORDING = { id: 'b2', title: 'Short test', room: 'r2', broadcasterName: 'Sara', status: 'ENDED', recordingUrl: null }

async function mountView() {
  const wrapper = mount(AdminLiveBroadcastsView, {
    global: { plugins: [i18n], mocks: { $tr: (s: string) => s }, stubs: { AdminLayout: { template: '<div><slot /></div>' } } }
  })
  await flushPromises()
  return wrapper
}

/** Reports of broadcasts arrive in "Reported content"; here an admin removes a replay. */
describe('AdminLiveBroadcastsView: removing a replay', () => {
  beforeEach(() => {
    Object.values(api).forEach((f) => f.mockReset())
    confirmDialog.mockReset()
    api.listLiveBroadcasts.mockResolvedValue({ content: [REPLAY, NO_RECORDING] })
  })

  it('offers it only for an ended broadcast that has a replay, and asks first', async () => {
    const w = await mountView()
    expect(w.find('[data-testid="remove-replay-b2"]').exists()).toBe(false)

    confirmDialog.mockResolvedValue(false)
    await w.find('[data-testid="remove-replay-b1"]').trigger('click')
    await flushPromises()
    expect(api.takeDownLiveBroadcast).not.toHaveBeenCalled()

    confirmDialog.mockResolvedValue(true)
    api.takeDownLiveBroadcast.mockResolvedValue({})
    await w.find('[data-testid="remove-replay-b1"]').trigger('click')
    await flushPromises()
    expect(api.takeDownLiveBroadcast).toHaveBeenCalledWith('b1')
    expect(api.listLiveBroadcasts).toHaveBeenCalledTimes(2)
  })

  it('shows why a replay could not be removed', async () => {
    const w = await mountView()
    confirmDialog.mockResolvedValue(true)
    api.takeDownLiveBroadcast.mockRejectedValue({ response: { data: { message: 'Live broadcast not found' } } })
    await w.find('[data-testid="remove-replay-b1"]').trigger('click')
    await flushPromises()
    expect(w.text()).toContain('Live broadcast not found')
  })
})
