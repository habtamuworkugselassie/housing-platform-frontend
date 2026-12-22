import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createI18n } from 'vue-i18n'
import LivePlayer from './LivePlayer.vue'
import { exhibitionApi } from '@/features/exhibition/api/exhibition.api'

vi.mock('livekit-client', () => ({ createLocalTracks: vi.fn(async () => []) }))
vi.mock('@/features/exhibition/composables/useLiveRoom', async () => {
  const { ref } = await import('vue')
  return {
    useLiveRoom: () => ({
      connected: ref(false), viewerCount: ref(0), messages: ref([]), reactions: ref([]), remoteVideos: ref([]), error: ref(''),
      connect: vi.fn(async () => {}), disconnect: vi.fn(async () => {}), publishTracks: vi.fn(), setAudioMuted: vi.fn(), sendChat: vi.fn(), sendReaction: vi.fn()
    })
  }
})
vi.mock('@/features/exhibition/api/exhibition.api', () => ({
  exhibitionApi: { getViewerToken: vi.fn(async () => ({ url: 'wss://x', token: 't' })), requestCohost: vi.fn(), getCohostToken: vi.fn(async () => { throw new Error('pending') }) }
}))

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', missingWarn: false, fallbackWarn: false, messages: { en: { live: { cohost: { ask: 'Ask to join', waiting: 'Waiting for the host' } } } } })

describe('LivePlayer asking to join', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    vi.mocked(exhibitionApi.requestCohost).mockReset()
  })

  it('says the request was not sent and lets the viewer ask again without reloading', async () => {
    const w = mount(LivePlayer, {
      props: { broadcast: { id: 'b1', title: 'Site tour', broadcasterName: 'Sara' } },
      global: { plugins: [createPinia(), i18n], mocks: { $tr: (s: string) => s }, stubs: { LiveChatPanel: true, LiveReactions: true, LiveVideoTile: true } }
    })
    await flushPromises()

    vi.mocked(exhibitionApi.requestCohost).mockRejectedValueOnce({ response: { data: { message: 'The host is not taking requests' } } })
    await w.find('[data-testid="cohost-ask"]').trigger('click')
    await flushPromises()
    expect(w.text()).toContain('The host is not taking requests')
    expect(w.find('[data-testid="cohost-ask"]').exists()).toBe(true)

    vi.mocked(exhibitionApi.requestCohost).mockResolvedValueOnce({ id: 'c1' } as never)
    await w.find('[data-testid="cohost-ask"]').trigger('click')
    await flushPromises()
    expect(exhibitionApi.requestCohost).toHaveBeenCalledTimes(2)
    expect(w.text()).toContain('Waiting for the host')
    expect(w.text()).not.toContain('The host is not taking requests')
    w.unmount()
  })
})
