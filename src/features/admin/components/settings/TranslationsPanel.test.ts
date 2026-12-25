import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import en from '@/i18n/locales/en.json'
import TranslationsPanel from './TranslationsPanel.vue'
import { translationsApi } from '../../translations.api'
import { applySavedTranslation } from '@/i18n/autoText'

vi.mock('../../translations.api', () => ({ translationsApi: { saved: vi.fn(), save: vi.fn(), sentences: vi.fn(), translateMissing: vi.fn() } }))
vi.mock('@/i18n/autoText', () => ({ applySavedTranslation: vi.fn(), shippedTranslations: vi.fn(async () => ({ Back: 'ተመለስ' })), tr: (s: string) => s, trf: (s: string, v: Record<string, unknown> = {}) => s.replace(/\{\{(\w+)\}\}/g, (w: string, k: string) => String(v[k] ?? w)) }))

const i18n = createI18n({ legacy: false, locale: 'en', messages: { en } })
const show = async () => {
  const w = mount(TranslationsPanel, { global: { plugins: [i18n] }, attachTo: document.body })
  await flushPromises()
  return w
}

describe('Settings > Translations', () => {
  beforeEach(() => {
    vi.mocked(translationsApi.sentences).mockResolvedValue([{ text: 'Back', files: ['src/a.vue'] }, { text: 'Contact Channels', files: ['src/b.vue'] }, { text: 'Phone Lines', files: [] }])
    vi.mocked(translationsApi.saved).mockResolvedValue([{ locale: 'am', source: 'Phone Lines', translation: 'የስልክ መስመሮች', origin: 'ADMIN', updatedAt: '' }])
    vi.mocked(translationsApi.translateMissing).mockReset().mockResolvedValue({ queued: 0, machineConfigured: true })
  })

  it('lists the sentences with no Amharic first, and counts them', async () => {
    const w = await show()
    expect(w.find('[data-testid="translations-count"]').text().replace(/\s+/g, ' ')).toBe('1 missing of 3')
    expect(w.find('[data-testid="translations-list"]').text()).toContain('Contact Channels')
    expect(w.find('[data-testid="translations-list"]').text()).not.toContain('Phone Lines')
    await w.find('[data-testid="table-filters"]').trigger('click')
    await w.find('[data-testid="table-filter-state"]').setValue('')
    expect(w.find('[data-testid="translations-list"]').text()).toContain('የስልክ መስመሮች')
    expect(w.find('[data-testid="translations-list"]').text()).toContain('ተመለስ')
    // The one typed here says so; the table's own search narrows the list.
    expect(w.find('[data-testid="translation-row-2"]').text()).toContain('An admin')
    expect(w.find('[data-testid="translation-row-0"]').text()).toContain('Built in')
    await w.find('[data-testid="table-search"]').setValue('phone')
    expect(w.find('[data-testid="translation-row-2"]').exists()).toBe(true)
    expect(w.find('[data-testid="translation-row-0"]').exists()).toBe(false)
    w.unmount()
  })

  it('sends the sentences with no Amharic to the AI by itself, and shows them as they are done', async () => {
    vi.useFakeTimers()
    vi.mocked(translationsApi.translateMissing).mockResolvedValue({ queued: 1, machineConfigured: true })
    const w = await show()
    expect(translationsApi.translateMissing).toHaveBeenCalledWith('am', ['Contact Channels'])
    expect(w.find('[data-testid="translations-ai-working"]').text()).toContain('1')
    vi.mocked(translationsApi.saved).mockResolvedValue([
      { locale: 'am', source: 'Phone Lines', translation: 'የስልክ መስመሮች', origin: 'ADMIN', updatedAt: '' },
      { locale: 'am', source: 'Contact Channels', translation: 'የመገናኛ መንገዶች', origin: 'MACHINE', updatedAt: '' }
    ])
    await vi.advanceTimersByTimeAsync(8100)
    await flushPromises()
    expect(applySavedTranslation).toHaveBeenCalledWith('am', 'Contact Channels', 'የመገናኛ መንገዶች')
    expect(w.find('[data-testid="translations-count"]').text().replace(/\s+/g, ' ')).toBe('0 missing of 3')
    expect(w.find('[data-testid="translations-ai-working"]').exists()).toBe(false)
    await w.find('[data-testid="table-filters"]').trigger('click')
    await w.find('[data-testid="table-filter-state"]').setValue('')
    expect(w.find('[data-testid="translation-row-1"]').text()).toContain('AI')
    w.unmount()
    vi.useRealTimers()
  })

  it('says so when the server has no AI service, and the sentence can still be typed', async () => {
    vi.mocked(translationsApi.translateMissing).mockResolvedValue({ queued: 0, machineConfigured: false })
    const w = await show()
    expect(w.find('[data-testid="translations-no-ai"]').exists()).toBe(true)
    expect(w.find('[data-testid="translation-edit-1"]').exists()).toBe(true)
    w.unmount()
  })

  it('saves a translation from the pop-up, and the site shows it at once', async () => {
    vi.mocked(translationsApi.save).mockResolvedValue({ locale: 'am', source: 'Contact Channels', translation: 'የመገናኛ መንገዶች', updatedAt: '' })
    const w = await show()
    await w.find('[data-testid="translation-edit-1"]').trigger('click')
    const popup = document.querySelector('[data-testid="translation-popup"]')!
    expect(popup.querySelector('[data-testid="translation-source"]')!.textContent).toBe('Contact Channels')
    const input = popup.querySelector('[data-testid="translation-input"]') as HTMLTextAreaElement
    input.value = 'የመገናኛ መንገዶች'
    input.dispatchEvent(new Event('input'))
    popup.querySelector('form')!.dispatchEvent(new Event('submit'))
    await flushPromises()
    expect(translationsApi.save).toHaveBeenCalledWith('am', 'Contact Channels', 'የመገናኛ መንገዶች')
    expect(applySavedTranslation).toHaveBeenCalledWith('am', 'Contact Channels', 'የመገናኛ መንገዶች')
    expect(document.querySelector('[data-testid="translation-popup"]')).toBeNull()
    expect(w.find('[data-testid="translations-count"]').text().replace(/\s+/g, ' ')).toBe('0 missing of 3')
    w.unmount()
  })

  it('shows a failed save inside the pop-up, which stays open', async () => {
    vi.mocked(translationsApi.save).mockRejectedValue({ response: { data: { message: 'The translation is too long' } } })
    const w = await show()
    await w.find('[data-testid="translation-edit-1"]').trigger('click')
    const popup = document.querySelector('[data-testid="translation-popup"]')!
    const input = popup.querySelector('[data-testid="translation-input"]') as HTMLTextAreaElement
    input.value = 'x'
    input.dispatchEvent(new Event('input'))
    popup.querySelector('form')!.dispatchEvent(new Event('submit'))
    await flushPromises()
    expect(document.querySelector('[data-testid="translation-error"]')!.textContent).toBe('The translation is too long')
    expect(document.querySelector('[data-testid="translation-popup"]')).not.toBeNull()
    w.unmount()
  })

  it('a mobile app sentence with values asks to keep {1}, and will not save without it', async () => {
    vi.mocked(translationsApi.sentences).mockResolvedValue([{ text: '{1} new orders to accept', files: ['mobile app: lib/w.dart'] }])
    vi.mocked(translationsApi.saved).mockResolvedValue([])
    vi.mocked(translationsApi.save).mockClear()
    const w = await show()
    await w.find('[data-testid="translation-edit-0"]').trigger('click')
    const popup = document.querySelector('[data-testid="translation-popup"]')!
    expect(popup.querySelector('[data-testid="translation-slots"]')!.textContent).toContain('{1}')
    const input = popup.querySelector('[data-testid="translation-input"]') as HTMLTextAreaElement
    input.value = 'አዲስ ትዕዛዞች'
    input.dispatchEvent(new Event('input'))
    popup.querySelector('form')!.dispatchEvent(new Event('submit'))
    await flushPromises()
    expect(translationsApi.save).not.toHaveBeenCalled()
    expect(document.querySelector('[data-testid="translation-error"]')!.textContent).toContain('{1}')
    w.unmount()
  })
})
