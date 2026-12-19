import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const api = vi.hoisted(() => ({
  contentSettings: vi.fn(),
  saveContentSettings: vi.fn(),
  contentFields: vi.fn(),
  setContentField: vi.fn(),
  runContentTranslation: vi.fn()
}))
vi.mock('../../translations.api', () => ({ translationsApi: api }))

import ContentTranslationSettingsCard from './ContentTranslationSettingsCard.vue'

const settings = () => ({ languages: [{ code: 'am', name: 'Amharic' }], translateOnSave: true, translateOnRead: true })

describe('Settings > Translations: how content is translated', () => {
  beforeEach(() => {
    Object.values(api).forEach((f) => f.mockReset())
    api.contentSettings.mockResolvedValue(settings())
    api.contentFields.mockResolvedValue([
      { name: 'title', enabled: true, sample: 'Third-floor shop' },
      { name: 'companyName', enabled: false, sample: 'Merit Properties PLC' }
    ])
  })

  it('adds a language and saves when the machine translates', async () => {
    api.saveContentSettings.mockImplementation(async (s) => s)
    const w = mount(ContentTranslationSettingsCard)
    await flushPromises()
    await w.find('[data-testid="content-language-add"]').trigger('click')
    await w.find('[data-testid="content-language-code-1"]').setValue('om')
    await w.find('[data-testid="content-language-name-1"]').setValue('Afaan Oromo')
    await w.find('[data-testid="content-on-read"]').setValue(false)
    await w.find('form').trigger('submit')
    await flushPromises()
    expect(api.saveContentSettings).toHaveBeenCalledWith({
      languages: [{ code: 'am', name: 'Amharic' }, { code: 'om', name: 'Afaan Oromo' }],
      translateOnSave: true,
      translateOnRead: false
    })
    expect(w.find('[data-testid="content-settings-saved"]').exists()).toBe(true)
  })

  it('shows a refused change in the card', async () => {
    api.saveContentSettings.mockRejectedValue({ response: { data: { message: 'The language om is listed twice.' } } })
    const w = mount(ContentTranslationSettingsCard)
    await flushPromises()
    await w.find('form').trigger('submit')
    await flushPromises()
    expect(w.find('[data-testid="content-settings-error"]').text()).toContain('listed twice')
  })

  it('lists the kinds of text found and switches one off', async () => {
    api.setContentField.mockResolvedValue({ name: 'title', enabled: false, sample: 'Third-floor shop' })
    const w = mount(ContentTranslationSettingsCard)
    await flushPromises()
    const list = w.find('[data-testid="content-fields"]').text()
    expect(list).toContain('title')
    expect(list).toContain('companyName')
    expect(list).toContain('Left as written')
    await w.find('[data-testid="content-field-title"]').setValue(false)
    await flushPromises()
    expect(api.setContentField).toHaveBeenCalledWith('title', false)
  })

  it('asks the machine for what waits', async () => {
    api.runContentTranslation.mockResolvedValue(undefined)
    const w = mount(ContentTranslationSettingsCard)
    await flushPromises()
    await w.find('[data-testid="content-run"]').trigger('click')
    await flushPromises()
    expect(api.runContentTranslation).toHaveBeenCalled()
    expect(w.find('[data-testid="content-run-note"]').exists()).toBe(true)
  })
})
