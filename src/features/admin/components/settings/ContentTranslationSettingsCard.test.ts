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
      { name: 'Property.title', enabled: true, sample: null },
      { name: 'Property.zipCode', enabled: false, sample: null },
      { name: 'Tender.title', enabled: false, sample: null }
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

  it('lists the fields by kind of record and switches one on', async () => {
    api.setContentField.mockResolvedValue({ name: 'Tender.title', enabled: true, sample: null })
    const w = mount(ContentTranslationSettingsCard)
    await flushPromises()
    // One switch per record type: the title of a property and of a tender are separate.
    expect(w.find('[data-testid="content-record-Property"]').text()).toContain('1 / 2')
    expect(w.find('[data-testid="content-record-Tender"]').text()).toContain('0 / 1')
    await w.find('[data-testid="content-field-Tender.title"]').setValue(true)
    await flushPromises()
    expect(api.setContentField).toHaveBeenCalledWith('Tender.title', true)
    expect(w.find('[data-testid="content-record-Tender"]').text()).toContain('1 / 1')
  })

  it('narrows the list by a search and to what is switched on', async () => {
    const w = mount(ContentTranslationSettingsCard)
    await flushPromises()
    await w.find('[data-testid="content-fields-only-on"]').setValue(true)
    expect(w.find('[data-testid="content-record-Tender"]').exists()).toBe(false)
    expect(w.find('[data-testid="content-field-Property.zipCode"]').exists()).toBe(false)
    await w.find('[data-testid="content-fields-only-on"]').setValue(false)
    await w.find('[data-testid="content-fields-search"]').setValue('tender')
    expect(w.find('[data-testid="content-record-Property"]').exists()).toBe(false)
    expect(w.find('[data-testid="content-record-Tender"]').exists()).toBe(true)
  })

  it('asks the machine for what waits', async () => {
    api.runContentTranslation.mockResolvedValue(212)
    const w = mount(ContentTranslationSettingsCard)
    await flushPromises()
    await w.find('[data-testid="content-run"]').trigger('click')
    await flushPromises()
    expect(api.runContentTranslation).toHaveBeenCalled()
    expect(w.find('[data-testid="content-run-note"]').text()).toContain('212')
    expect(w.find('[data-testid="content-run-note"]').text()).toContain('keeps translating')

    api.runContentTranslation.mockResolvedValue(0)
    await w.find('[data-testid="content-run"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="content-run-note"]').text()).toContain('Nothing is waiting')
  })
})
