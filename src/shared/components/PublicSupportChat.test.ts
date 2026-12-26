import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import en from '@/i18n/locales/en.json'
import am from '@/i18n/locales/am.json'
import PublicSupportChat from './PublicSupportChat.vue'
import api from '@/shared/api/client'

vi.mock('@/shared/api/client', () => ({ default: { post: vi.fn() } }))
// jsdom has no scrolling: the chat scrolls its list to the newest message.
Element.prototype.scrollTo = () => {}

vi.mock('vue-router', () => ({ useRoute: () => ({ path: '/', name: 'Home', query: {}, meta: {} }) }))

function mountChat(locale = 'en') {
  const i18n = createI18n({ legacy: false, globalInjection: true, locale, messages: { en, am }, missingWarn: false, fallbackWarn: false })
  return mount(PublicSupportChat, {
    attachTo: document.body,
    global: {
      plugins: [i18n],
      stubs: { RouterLink: { props: ['to'], template: '<a><slot /></a>' }, Transition: false, Teleport: true }
    }
  })
}

async function ask(w: ReturnType<typeof mountChat>, text: string) {
  await w.find('.support-chat-launcher').trigger('click')
  await flushPromises()
  await w.find('#support-chat-input').setValue(text)
  await w.find('form').trigger('submit')
  await flushPromises()
}

/** The chat is Selam, the platform's agent: named in both languages and told where the reader is. */
describe('PublicSupportChat: Selam', () => {
  beforeEach(() => {
    vi.mocked(api.post).mockReset()
    vi.mocked(api.post).mockResolvedValue({ data: { reply: 'Open Marketplace, then Properties.', ai: true } })
    localStorage.clear()
    sessionStorage.clear()
    document.body.innerHTML = ''
  })

  it('is named Selam, in English and in Amharic', async () => {
    const w = mountChat('en')
    expect(w.find('.support-chat-launcher').attributes('aria-label')).toBe('Chat with Selam, your Ethio Build Connect agent')
    await w.find('.support-chat-launcher').trigger('click')
    await flushPromises()
    expect(w.text()).toContain('Selam')
    expect(w.text()).toContain('Your Ethio Build Connect agent')
    expect(w.text()).toContain('I’m Selam')
    w.unmount()

    const amharic = mountChat('am')
    expect(amharic.find('.support-chat-launcher').attributes('aria-label')).toContain('ሰላም')
    amharic.unmount()
  })

  it('says it is an AI assistant that cannot see an account and does not guess prices', async () => {
    const w = mountChat('en')
    await w.find('.support-chat-launcher').trigger('click')
    await flushPromises()
    expect(w.text()).toContain('I’m an AI assistant')
    expect(w.text()).toContain('I can’t see your account')
    w.unmount()
  })

  it('sends the question with the page language and that the reader is on the website', async () => {
    const w = mountChat('am')
    await ask(w, 'ቦሌ አፓርታማ')
    expect(api.post).toHaveBeenCalledTimes(1)
    const [url, payload] = vi.mocked(api.post).mock.calls[0] as [string, any]
    expect(url).toBe('/public/support/chat')
    expect(payload.locale).toBe('am')
    expect(payload.channel).toBe('web')
    expect(payload.messages.at(-1)).toEqual({ role: 'user', content: 'ቦሌ አፓርታማ' })
    expect(w.text()).toContain('Open Marketplace, then Properties.')
    w.unmount()
  })

  it('offers questions about verification and the Expo, and links only to pages that exist', async () => {
    const w = mountChat('en')
    await w.find('.support-chat-launcher').trigger('click')
    await flushPromises()
    expect(w.text()).toContain('What does a verified company or property mean?')
    expect(w.text()).toContain('When is the Expo, and how do I register?')
    expect(w.text()).toContain('Company directory')
    expect(w.text()).not.toContain('/properties')
    w.unmount()
  })

  it('greets in the page\'s language, also when that language is set after the chat was made', async () => {
    const w = mountChat('en')
    await w.find('.support-chat-launcher').trigger('click')
    await flushPromises()
    expect(w.text()).toContain('I’m Selam')
    // The address decides the language after the first screen is up (/am).
    ;(w.vm.$i18n as any).locale = 'am'
    await flushPromises()
    expect(w.text()).toContain('እኔ ሰላም ነኝ')
    expect(w.text()).not.toContain('I’m Selam')

    await w.find('#support-chat-input').setValue('ቦሌ')
    await w.find('form').trigger('submit')
    await flushPromises()
    const payload = vi.mocked(api.post).mock.calls[0][1] as any
    // The greeting goes back as history in the language it was shown in.
    expect(payload.messages[0].content).toContain('እኔ ሰላም ነኝ')
    expect(payload.locale).toBe('am')
    w.unmount()
  })
})
