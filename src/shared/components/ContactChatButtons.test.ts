import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import ContactChatButtons from './ContactChatButtons.vue'

const mountIt = (props: Record<string, unknown>) =>
  mount(ContactChatButtons, { props, global: { mocks: { $tr: (s: string) => s } } })

const hrefs = (w: ReturnType<typeof mount>) => w.findAll('a').map((a) => a.attributes('href'))

describe('ContactChatButtons', () => {
  it('builds both WhatsApp and Telegram from the phone when no Telegram is stored', () => {
    const w = mountIt({ phone: '+251 911 971 336' })
    expect(hrefs(w)).toEqual(['https://wa.me/251911971336', 'https://t.me/+251911971336'])
  })

  it('prefers a stored Telegram handle over the phone, and still builds WhatsApp from the phone', () => {
    const w = mountIt({ phone: '+251911971336', telegramUrl: '@meritproperties' })
    expect(hrefs(w)).toEqual(['https://wa.me/251911971336', 'https://t.me/meritproperties'])
  })

  it('uses a stored full t.me URL as-is', () => {
    const w = mountIt({ phone: '', telegramUrl: 'https://t.me/meritproperties' })
    expect(hrefs(w)).toEqual(['https://t.me/meritproperties'])
  })

  it('shows nothing when there is neither a usable phone nor a Telegram link', () => {
    const w = mountIt({ phone: '123' })
    expect(w.findAll('a')).toHaveLength(0)
  })
})
