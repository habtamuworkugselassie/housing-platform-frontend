import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const api = vi.hoisted(() => ({
  contentSettings: vi.fn(),
  saveContentSettings: vi.fn(),
  contentFields: vi.fn(),
  setContentField: vi.fn(),
  runContentTranslation: vi.fn(),
  contentProgress: vi.fn()
}))
vi.mock('../../translations.api', () => ({ translationsApi: api }))

import ContentTranslationSettingsCard from './ContentTranslationSettingsCard.vue'
import { contentProgress, stopContentProgress } from '../../contentTranslationProgress'

const settings = () => ({ languages: [{ code: 'am', name: 'Amharic' }], translateOnSave: true, translateOnRead: true })

describe('Settings > Translations: how content is translated', () => {
  beforeEach(() => {
    Object.values(api).forEach((f) => f.mockReset())
    stopContentProgress()
    Object.assign(contentProgress, { waiting: null, translated: 0, failed: 0 })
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
    await w.find('[data-testid="content-field-Tender.title"]').trigger('click')
    await flushPromises()
    expect(api.setContentField).toHaveBeenCalledWith('Tender.title', true)
    expect(w.find('[data-testid="content-record-Tender"]').text()).toContain('1 / 1')
  })

  it('narrows the list by a search and to what is switched on', async () => {
    const w = mount(ContentTranslationSettingsCard)
    await flushPromises()
    await w.find('[data-testid="table-filters"]').trigger('click')
    await w.find('[data-testid="table-filter-state"]').setValue('on')
    expect(w.find('[data-testid="content-record-Tender"]').exists()).toBe(false)
    expect(w.find('[data-testid="content-field-Property.zipCode"]').exists()).toBe(false)
    await w.find('[data-testid="table-filter-state"]').setValue('')
    // The table's own search, and its filter by record.
    await w.find('[data-testid="table-search"]').setValue('tender')
    expect(w.find('[data-testid="content-record-Property"]').exists()).toBe(false)
    expect(w.find('[data-testid="content-record-Tender"]').exists()).toBe(true)
    await w.find('[data-testid="table-search"]').setValue('')
    await w.find('[data-testid="table-filter-record"]').setValue('Property')
    expect(w.find('[data-testid="content-field-row-Property.title"]').exists()).toBe(true)
    expect(w.find('[data-testid="content-field-row-Tender.title"]').exists()).toBe(false)
  })

  it('asks the machine for what waits and keeps the counts up to date by itself', async () => {
    vi.useFakeTimers()
    try {
      api.contentProgress.mockResolvedValue({ waiting: 0, translated: 6, failed: 0 })
      api.runContentTranslation.mockResolvedValue(212)
      const w = mount(ContentTranslationSettingsCard)
      await flushPromises()
      expect(w.find('[data-testid="content-progress"]').text()).toContain('6')

      api.contentProgress.mockResolvedValue({ waiting: 212, translated: 6, failed: 0 })
      await w.find('[data-testid="content-run"]').trigger('click')
      await flushPromises()
      expect(api.runContentTranslation).toHaveBeenCalled()
      expect(w.find('[data-testid="content-progress"]').text()).toContain('212')
      expect(w.find('[data-testid="content-run-note"]').text()).toContain('keeps translating')

      // The machine gets further: the counts follow without a press.
      api.contentProgress.mockResolvedValue({ waiting: 150, translated: 68, failed: 0 })
      await vi.advanceTimersByTimeAsync(5000)
      expect(w.find('[data-testid="content-progress"]').text()).toContain('150')
      expect(w.find('[data-testid="content-progress"]').text()).toContain('68')

      api.contentProgress.mockResolvedValue({ waiting: 0, translated: 217, failed: 1 })
      await vi.advanceTimersByTimeAsync(5000)
      expect(w.find('[data-testid="content-progress"]').text()).toContain('217')
      expect(w.find('[data-testid="content-run-note"]').text()).toContain('Nothing is waiting')

      // With nothing left it stops asking, after the minute it allows for the queue to fill.
      await vi.advanceTimersByTimeAsync(70000)
      const calls = api.contentProgress.mock.calls.length
      await vi.advanceTimersByTimeAsync(30000)
      expect(api.contentProgress.mock.calls.length).toBe(calls)
      w.unmount()
    } finally {
      vi.useRealTimers()
    }
  })

  it('says that it works by itself, with or without a field switched on', async () => {
    api.contentFields.mockResolvedValue([{ name: 'Property.title', enabled: false, sample: null }])
    api.contentProgress.mockResolvedValue({ waiting: 3, translated: 6, failed: 0 })
    const w = mount(ContentTranslationSettingsCard)
    await flushPromises()
    expect(w.find('[data-testid="content-automatic"]').text()).toContain('by itself')
    expect(w.find('[data-testid="content-progress"]').text()).toContain('3')
    w.unmount()
  })
})
