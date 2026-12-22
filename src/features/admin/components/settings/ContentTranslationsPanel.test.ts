import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const content = vi.fn()
const saveContent = vi.fn()
const retryContent = vi.fn()
const retryAllContent = vi.fn()
vi.mock('../../translations.api', () => ({ translationsApi: { content: (...a: unknown[]) => content(...a), saveContent: (...a: unknown[]) => saveContent(...a), retryContent: (...a: unknown[]) => retryContent(...a), retryAllContent: (...a: unknown[]) => retryAllContent(...a), contentProgress: () => Promise.resolve(undefined) } }))

import ContentTranslationsPanel from './ContentTranslationsPanel.vue'
import { contentProgress } from '../../contentTranslationProgress'

const row = (over = {}) => ({ id: 'r1', locale: 'am', source: 'Two lifts', translation: 'ሁለት ሊፍት', status: 'DONE', origin: 'MACHINE', updatedAt: '2026-12-19T10:00:00', ...over })
const PopUp = { props: ['title'], emits: ['close'], template: '<div data-testid="content-translation-popup"><slot /></div>' }
const mounted: { unmount: () => void }[] = []
const mountPanel = () => {
  const w = mount(ContentTranslationsPanel, { global: { stubs: { PopUp }, mocks: { $t: (k: string) => k, $tr: (s: string) => s } } })
  mounted.push(w)
  return w
}

describe('Settings > Translations: what people typed', () => {
  beforeEach(() => {
    mounted.splice(0).forEach((w) => w.unmount())
    Object.assign(contentProgress, { waiting: null, translated: 0, failed: 0 })
    content.mockReset()
    saveContent.mockReset()
    retryContent.mockReset()
    retryAllContent.mockReset()
  })

  it('lists typed text with its machine translation and how many wait', async () => {
    content.mockResolvedValue({ entries: [row(), row({ id: 'r2', source: 'Parking', translation: null, status: 'PENDING' })], pending: 1, failed: 0, machineConfigured: true })
    const w = mountPanel()
    await flushPromises()
    const text = w.find('[data-testid="content-translations-list"]').text()
    expect(text).toContain('Two lifts')
    expect(text).toContain('ሁለት ሊፍት')
    expect(text).toContain('By machine')
    expect(text).toContain('Waiting for the machine')
    expect(w.find('[data-testid="content-translations-count"]').text()).toContain('1')
    expect(w.find('[data-testid="content-translations-no-machine"]').exists()).toBe(false)
  })

  it('shows everything that has no translation with one click, a page at a time from the server', async () => {
    content.mockResolvedValue({ entries: [row()], page: 0, total: 1, pending: 3, failed: 2, machineConfigured: true })
    const w = mountPanel()
    await flushPromises()
    content.mockResolvedValue({ entries: [row({ id: 'r2', source: 'Parking', translation: null, status: 'PENDING' })], page: 0, total: 60, pending: 3, failed: 2, machineConfigured: true })
    await w.find('[data-testid="content-translations-show-missing"]').trigger('click')
    await flushPromises()
    expect(content).toHaveBeenLastCalledWith('am', expect.objectContaining({ status: 'MISSING', page: 0 }))
    expect((w.find('[data-testid="content-translations-status"]').element as HTMLSelectElement).value).toBe('MISSING')
    expect(w.find('[data-testid="content-translations-list"]').text()).toContain('Parking')
    // The table's pager asks the server for the next page of the same filter.
    w.findComponent({ name: 'DataTable' }).vm.$emit('query', { page: 1, size: 25, sort: 'source', dir: 'asc', filters: { origin: 'MACHINE' } })
    await flushPromises()
    expect(content).toHaveBeenLastCalledWith('am', expect.objectContaining({ status: 'MISSING', page: 1, size: 25, sort: 'source,asc', origin: 'MACHINE' }))
  })

  it('says so when the server has no translation service', async () => {
    content.mockResolvedValue({ entries: [], pending: 4, failed: 0, machineConfigured: false })
    const w = mountPanel()
    await flushPromises()
    expect(w.find('[data-testid="content-translations-no-machine"]').exists()).toBe(true)
  })

  it('saves a correction and shows it in the list', async () => {
    const saved = row({ translation: 'ሁለት ሊፍቶች', origin: 'ADMIN' })
    content.mockResolvedValueOnce({ entries: [row()], pending: 0, failed: 0, machineConfigured: true }).mockResolvedValue({ entries: [saved], pending: 0, failed: 0, machineConfigured: true })
    saveContent.mockResolvedValue(saved)
    const w = mountPanel()
    await flushPromises()
    await w.find('[data-testid="content-translation-edit-r1"]').trigger('click')
    await w.find('[data-testid="content-translation-input"]').setValue('ሁለት ሊፍቶች')
    await w.find('form').trigger('submit')
    await flushPromises()
    expect(saveContent).toHaveBeenCalledWith('r1', 'ሁለት ሊፍቶች')
    expect(w.find('[data-testid="content-translations-list"]').text()).toContain('Typed here')
    expect(w.find('[data-testid="content-translation-popup"]').exists()).toBe(false)
  })

  it('counts again after an admin types the Amharic of a text the machine could not translate', async () => {
    const failedRow = row({ translation: null, status: 'FAILED' })
    const saved = row({ translation: 'ሁለት ሊፍቶች', origin: 'ADMIN', status: 'DONE' })
    content.mockResolvedValueOnce({ entries: [failedRow], pending: 0, failed: 1, machineConfigured: true })
    saveContent.mockResolvedValue(saved)
    const w = mountPanel()
    await flushPromises()
    content.mockResolvedValueOnce({ entries: [failedRow], pending: 0, failed: 1, machineConfigured: true })
    await w.find('[data-testid="content-translations-status"]').setValue('FAILED')
    await flushPromises()
    expect(w.find('[data-testid="content-translations-count"]').text()).toContain('1 could not be translated')

    content.mockResolvedValueOnce({ entries: [], pending: 0, failed: 0, machineConfigured: true })
    await w.find('[data-testid="content-translation-edit-r1"]').trigger('click')
    await w.find('[data-testid="content-translation-input"]').setValue('ሁለት ሊፍቶች')
    await w.find('form').trigger('submit')
    await flushPromises()
    // The list was read again with the filter that is on: the text left it and nothing has failed.
    expect(content).toHaveBeenLastCalledWith('am', expect.objectContaining({ status: 'FAILED', q: '', page: 0 }))
    expect(w.find('[data-testid="content-translations-count"]').text()).toContain('0 could not be translated')
    expect(w.find('[data-testid="content-translation-row-r1"]').exists()).toBe(false)
  })

  it('shows a failed save inside the pop-up', async () => {
    content.mockResolvedValue({ entries: [row()], pending: 0, failed: 0, machineConfigured: true })
    saveContent.mockRejectedValue({ response: { data: { message: 'The translation is too long.' } } })
    const w = mountPanel()
    await flushPromises()
    await w.find('[data-testid="content-translation-edit-r1"]').trigger('click')
    await w.find('form').trigger('submit')
    await flushPromises()
    expect(w.find('[data-testid="content-translation-error"]').text()).toContain('too long')
    expect(w.find('[data-testid="content-translation-popup"]').exists()).toBe(true)
  })

  it('asks the machine again for one waiting text and shows why it could not', async () => {
    content.mockResolvedValue({ entries: [row({ translation: null, status: 'PENDING' })], pending: 1, failed: 0, machineConfigured: true })
    retryContent.mockRejectedValueOnce({ response: { data: { message: 'The machine changed the placeholders (missing: {{buyerName}}).' } } })
    const wrapper = mountPanel()
    await flushPromises()
    await wrapper.get('[data-testid="content-translation-retry-r1"]').trigger('click')
    await flushPromises()
    expect(wrapper.get('[data-testid="content-translation-retry-error-r1"]').text()).toContain('{{buyerName}}')

    retryContent.mockResolvedValueOnce(row({ translation: 'ሁለት ሊፍቶች' }))
    await wrapper.get('[data-testid="content-translation-retry-r1"]').trigger('click')
    await flushPromises()
    expect(retryContent).toHaveBeenLastCalledWith('r1')
    expect(wrapper.text()).toContain('ሁለት ሊፍቶች')
    expect(wrapper.find('[data-testid="content-translation-retry-r1"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="content-translation-retry-error-r1"]').exists()).toBe(false)
  })

  it('sends everything that waits or failed back to the machine', async () => {
    content.mockResolvedValue({ entries: [row({ translation: null, status: 'FAILED' })], pending: 0, failed: 1, machineConfigured: true })
    retryAllContent.mockResolvedValue(undefined)
    const wrapper = mountPanel()
    await flushPromises()
    await wrapper.get('[data-testid="content-translations-retry-all"]').trigger('click')
    await flushPromises()
    expect(retryAllContent).toHaveBeenCalled()
    expect(content).toHaveBeenCalledTimes(2)
    expect(wrapper.get('[data-testid="content-translations-retry-all-note"]').text()).toContain('working on them')
  })

  it('tries a selected batch again, one text after another', async () => {
    content.mockResolvedValue({
      entries: [row({ id: 'a', translation: null, status: 'PENDING' }), row({ id: 'b', translation: null, status: 'FAILED' }), row({ id: 'c', translation: null, status: 'PENDING' }), row({ id: 'd' })],
      pending: 2,
      failed: 1,
      machineConfigured: true,
    })
    retryContent.mockResolvedValueOnce(row({ id: 'a', translation: 'ሀ' }))
    retryContent.mockRejectedValueOnce({ response: { data: { message: 'The machine gave no translation for this text.' } } })
    const wrapper = mountPanel()
    await flushPromises()
    const tick = (id: string) => wrapper.get(`[data-testid="content-translation-row-${id}"] input[type="checkbox"]`).setValue(true)
    expect(wrapper.find('[data-testid="content-translations-retry-selected"]').exists()).toBe(false)
    // A text that already has a translation is not sent back, ticked or not.
    await tick('d')
    expect(wrapper.find('[data-testid="content-translations-retry-selected"]').exists()).toBe(false)

    await tick('a')
    await tick('b')
    expect(wrapper.get('[data-testid="content-translations-retry-selected"]').text()).toContain('(2)')
    await wrapper.get('[data-testid="content-translations-retry-selected"]').trigger('click')
    await flushPromises()

    expect(retryContent.mock.calls.map((c) => c[0])).toEqual(['a', 'b'])
    expect(wrapper.text()).toContain('ሀ')
    expect(wrapper.get('[data-testid="content-translation-retry-error-b"]').text()).toContain('no translation')
    // The one that failed stays ticked for another try.
    expect(wrapper.get('[data-testid="content-translations-retry-selected"]').text()).toContain('(1)')

    // The table's "select all" ticks every row shown; the two without a translation are sent.
    await wrapper.get('[data-testid="select-all"]').setValue(true)
    expect(wrapper.get('[data-testid="content-translations-retry-selected"]').text()).toContain('(2)')
    retryContent.mockReset()
    retryContent.mockResolvedValueOnce(row({ id: 'b', translation: 'ለ' })).mockResolvedValueOnce(row({ id: 'c', translation: 'ሐ' }))
    await wrapper.get('[data-testid="content-translations-retry-selected"]').trigger('click')
    await flushPromises()
    expect(retryContent.mock.calls.map((c) => c[0])).toEqual(['b', 'c'])
  })

  it('refreshes the list by itself when the machine got further', async () => {
    content.mockResolvedValue({ entries: [row({ translation: null, status: 'PENDING' })], pending: 1, failed: 0, machineConfigured: true })
    const wrapper = mountPanel()
    await flushPromises()
    expect(content).toHaveBeenCalledTimes(1)

    content.mockResolvedValue({ entries: [row()], pending: 0, failed: 0, machineConfigured: true })
    Object.assign(contentProgress, { waiting: 0, translated: 1, failed: 0 })
    await flushPromises()
    expect(content).toHaveBeenCalledTimes(2)
    expect(wrapper.text()).toContain('ሁለት ሊፍት')
    expect(wrapper.get('[data-testid="content-translations-count"]').text()).toContain('0')
  })
})
