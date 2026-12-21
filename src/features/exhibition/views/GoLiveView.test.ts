import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createI18n } from 'vue-i18n'
import GoLiveView from './GoLiveView.vue'
import { exhibitionApi } from '@/features/exhibition/api/exhibition.api'

const track = (kind: string) => ({ kind, attach: vi.fn(), detach: vi.fn(), stop: vi.fn(), mediaStreamTrack: { getSettings: () => ({}) } })
vi.mock('livekit-client', () => ({
  Room: class {
    localParticipant = { publishTrack: vi.fn(async () => ({ trackSid: 's' })) }
    connect = vi.fn(async () => {})
    disconnect = vi.fn(async () => {})
  },
  createLocalTracks: vi.fn(async () => [track('video'), track('audio')]),
  createLocalVideoTrack: vi.fn(async () => track('video'))
}))
vi.mock('@/features/exhibition/composables/useLiveRoom', async () => {
  const { ref } = await import('vue')
  return { useLiveRoom: () => ({ viewerCount: ref(0), messages: ref([]), reactions: ref([]), remoteVideos: ref([]), attach: vi.fn(), disconnect: vi.fn(), sendChat: vi.fn(), sendReaction: vi.fn() }) }
})
vi.mock('@/features/exhibition/api/exhibition.api', () => ({
  exhibitionApi: {
    requestGoLive: vi.fn(async () => ({ id: 'b1', status: 'APPROVED' })),
    getPublishToken: vi.fn(async () => ({ url: 'wss://x', token: 't' })),
    startRecording: vi.fn(async () => ({})),
    listCohostRequests: vi.fn(async () => [{ id: 'c1', displayName: 'Abebe' }]),
    approveCohost: vi.fn(),
    denyCohost: vi.fn(),
    endBroadcast: vi.fn(async () => ({})),
    endBroadcastBeacon: vi.fn()
  }
}))

const i18n = createI18n({
  legacy: false, globalInjection: true, locale: 'en', missingWarn: false, fallbackWarn: false,
  messages: { en: { auth: { somethingWentWrong: 'Something went wrong. Please try again.' } } }
})

/** On air, with one viewer asking to join. */
async function live() {
  const w = mount(GoLiveView, {
    global: { plugins: [createPinia(), i18n], mocks: { $tr: (s: string) => s }, stubs: { LiveChatPanel: true, LiveReactions: true, LiveVideoTile: true, RouterLink: true } }
  })
  await w.find('form').trigger('submit')
  await flushPromises()
  await vi.advanceTimersByTimeAsync(4000)
  await flushPromises()
  return w
}

describe('GoLiveView requests to join', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    localStorage.clear()
    setActivePinia(createPinia())
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { enumerateDevices: async () => [] } })
    vi.mocked(exhibitionApi.approveCohost).mockReset()
    vi.mocked(exhibitionApi.denyCohost).mockReset()
  })
  afterEach(() => vi.useRealTimers())

  it('says so beside the requests when an approval does not go through, and keeps the request to answer again', async () => {
    const w = await live()
    expect(w.text()).toContain('Abebe')
    vi.mocked(exhibitionApi.approveCohost).mockRejectedValueOnce(new Error('network'))
    await w.find('[data-testid="cohost-approve"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="cohost-error"]').text()).toBe('Something went wrong. Please try again.')
    expect(w.text()).toContain('Abebe')

    vi.mocked(exhibitionApi.approveCohost).mockResolvedValueOnce({} as never)
    await w.find('[data-testid="cohost-approve"]').trigger('click')
    await flushPromises()
    expect(exhibitionApi.approveCohost).toHaveBeenLastCalledWith('b1', 'c1')
    expect(w.find('[data-testid="cohost-error"]').exists()).toBe(false)
    expect(w.text()).not.toContain('Abebe')
    w.unmount()
  })

  it('shows the server\'s reason when a refusal fails', async () => {
    const w = await live()
    vi.mocked(exhibitionApi.denyCohost).mockRejectedValueOnce({ response: { data: { message: 'The request was already answered' } } })
    await w.find('[data-testid="cohost-deny"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="cohost-error"]').text()).toBe('The request was already answered')
    w.unmount()
  })
})
