import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import AppDebugPanel from './AppDebugPanel.vue'
import { dialogs, answerDialog } from '@/shared/dialogs'

const api = vi.hoisted(() => ({
  appDebug: vi.fn(),
  setAppDebug: vi.fn(),
  appFailures: vi.fn(),
  clearAppFailures: vi.fn()
}))
vi.mock('@/features/admin/api/admin.api', () => ({ adminApi: api }))

const failure = {
  id: 'f1',
  occurredAt: '2026-12-23T12:41:00Z',
  receivedAt: '2026-12-23T12:42:00Z',
  kind: 'REQUEST',
  method: 'GET',
  path: '/api/v1/properties?page&size',
  status: null,
  durationMs: 15000,
  message: 'receiveTimeout: The server did not answer in time',
  detail: null,
  appVersion: '1.3.0-alpha.57',
  appBuild: '57',
  platform: 'android',
  osVersion: 'TP1A.220624.014',
  language: 'am',
  installId: 'a1b2c3d4e5f60718'
}

function mountPanel() {
  const i18n = createI18n({ legacy: false, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })
  return mount(AppDebugPanel, {
    global: { plugins: [i18n], mocks: { $tr: (s: string) => s }, stubs: { teleport: true } }
  })
}

describe('AppDebugPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    dialogs.open.splice(0)
    api.appDebug.mockResolvedValue({ on: false, failures: 1 })
    api.appFailures.mockResolvedValue({ content: [failure], number: 0, totalPages: 1, totalElements: 1 })
  })

  it('shows whether debugging is on and switches it', async () => {
    api.setAppDebug.mockResolvedValue({ on: true, failures: 1 })
    const w = mountPanel()
    await flushPromises()
    expect(w.get('[data-testid="app-debug-state"]').text()).toBe('Debugging is off')

    await w.get('[data-testid="app-debug-switch"]').trigger('click')
    await flushPromises()

    expect(api.setAppDebug).toHaveBeenCalledWith(true)
    expect(w.get('[data-testid="app-debug-state"]').text()).toBe('Debugging is on')
    expect(w.get('[data-testid="app-debug-switch"]').text()).toBe('Turn debugging off')
  })

  it('says so, inside the card, when the switch cannot be changed', async () => {
    api.setAppDebug.mockRejectedValueOnce({ response: { data: { message: 'Not allowed' } } })
    const w = mountPanel()
    await flushPromises()
    await w.get('[data-testid="app-debug-switch"]').trigger('click')
    await flushPromises()
    expect(w.get('[data-testid="app-debug-error"]').text()).toBe('Not allowed')
    expect(w.get('[data-testid="app-debug-state"]').text()).toBe('Debugging is off')
  })

  it('lists what phones reported, newest first, a page at a time from the server', async () => {
    const w = mountPanel()
    await flushPromises()

    expect(api.appFailures).toHaveBeenCalled()
    const params = api.appFailures.mock.calls.at(-1)![0]
    expect(params).toMatchObject({ page: 0, sort: 'occurredAt,desc' })
    const row = w.get('[data-testid="app-failure-row-f1"]')
    expect(row.text()).toContain('GET /api/v1/properties?page&size')
    expect(row.text()).toContain('No answer')
    expect(row.text()).toContain('15 s')
    expect(row.text()).toContain('1.3.0-alpha.57 · android')
  })

  it('removes every report only after the admin confirms', async () => {
    api.clearAppFailures.mockResolvedValue({ on: false, failures: 0 })
    const w = mountPanel()
    await flushPromises()

    await w.get('[data-testid="app-failures-clear"]').trigger('click')
    await flushPromises()
    expect(api.clearAppFailures).not.toHaveBeenCalled()
    expect(dialogs.open).toHaveLength(1)

    api.appFailures.mockResolvedValue({ content: [], number: 0, totalPages: 0, totalElements: 0 })
    answerDialog(dialogs.open[0].id, true)
    await flushPromises()
    expect(api.clearAppFailures).toHaveBeenCalledTimes(1)
    expect(w.find('[data-testid="app-failure-row-f1"]').exists()).toBe(false)
  })
})
