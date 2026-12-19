import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const content = vi.fn()
const saveContent = vi.fn()
vi.mock('../../translations.api', () => ({ translationsApi: { content: (...a: unknown[]) => content(...a), saveContent: (...a: unknown[]) => saveContent(...a) } }))

import ContentTranslationsPanel from './ContentTranslationsPanel.vue'

const row = (over = {}) => ({ id: 'r1', locale: 'am', source: 'Two lifts', translation: 'ሁለት ሊፍት', status: 'DONE', origin: 'MACHINE', updatedAt: '2026-12-19T10:00:00', ...over })
const PopUp = { props: ['title'], emits: ['close'], template: '<div data-testid="content-translation-popup"><slot /></div>' }
const mountPanel = () => mount(ContentTranslationsPanel, { global: { stubs: { PopUp }, mocks: { $t: (k: string) => k } } })

describe('Settings > Translations: what people typed', () => {
  beforeEach(() => {
    content.mockReset()
    saveContent.mockReset()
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

  it('says so when the server has no translation service', async () => {
    content.mockResolvedValue({ entries: [], pending: 4, failed: 0, machineConfigured: false })
    const w = mountPanel()
    await flushPromises()
    expect(w.find('[data-testid="content-translations-no-machine"]').exists()).toBe(true)
  })

  it('saves a correction and shows it in the list', async () => {
    content.mockResolvedValue({ entries: [row()], pending: 0, failed: 0, machineConfigured: true })
    saveContent.mockResolvedValue(row({ translation: 'ሁለት ሊፍቶች', origin: 'ADMIN' }))
    const w = mountPanel()
    await flushPromises()
    await w.find('[data-testid="content-translation-edit-0"]').trigger('click')
    await w.find('[data-testid="content-translation-input"]').setValue('ሁለት ሊፍቶች')
    await w.find('form').trigger('submit')
    await flushPromises()
    expect(saveContent).toHaveBeenCalledWith('r1', 'ሁለት ሊፍቶች')
    expect(w.find('[data-testid="content-translations-list"]').text()).toContain('Typed here')
    expect(w.find('[data-testid="content-translation-popup"]').exists()).toBe(false)
  })

  it('shows a failed save inside the pop-up', async () => {
    content.mockResolvedValue({ entries: [row()], pending: 0, failed: 0, machineConfigured: true })
    saveContent.mockRejectedValue({ response: { data: { message: 'The translation is too long.' } } })
    const w = mountPanel()
    await flushPromises()
    await w.find('[data-testid="content-translation-edit-0"]').trigger('click')
    await w.find('form').trigger('submit')
    await flushPromises()
    expect(w.find('[data-testid="content-translation-error"]').text()).toContain('too long')
    expect(w.find('[data-testid="content-translation-popup"]').exists()).toBe(true)
  })
})
