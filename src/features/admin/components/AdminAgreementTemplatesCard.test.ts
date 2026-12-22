import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import AdminAgreementTemplatesCard from './AdminAgreementTemplatesCard.vue'
import api from '@/shared/api/client'

vi.mock('@/shared/api/client', () => ({ default: { get: vi.fn(), post: vi.fn() } }))
vi.mock('@/i18n/autoText', () => ({ tr: (s: string) => s, trf: (s: string, v: Record<string, unknown> = {}) => s.replace(/\{\{(\w+)\}\}/g, (w: string, k: string) => String(v[k] ?? w)) }))

const V1 = { id: 't1', type: 'PROMISE_TO_PURCHASE', version: 1, title: 'Promise to Purchase', body: 'Old text', issueTrigger: 'ORDER_CREATION', appliesTo: 'ALL', blocksCompletion: true, active: false }
const V2 = { ...V1, id: 't2', version: 2, body: 'Text in use', active: true }
const mountCard = () => mount(AdminAgreementTemplatesCard, { global: { mocks: { $tr: (s: string) => s, trf: (s: string, v: Record<string, unknown> = {}) => s.replace(/\{\{(\w+)\}\}/g, (w: string, k: string) => String(v[k] ?? w)) } } })

/** The agreements buyers sign: versions are never edited, one of each kind is in use. */
describe('AdminAgreementTemplatesCard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(api.get).mockResolvedValue({ data: [V1, V2] })
    vi.mocked(api.post).mockResolvedValue({ data: {} })
  })

  it('lists the versions in the shared table, newest first, and marks the one in use', async () => {
    const w = mountCard()
    await flushPromises()
    expect(w.findAll('input[type="search"]')).toHaveLength(1)
    const rows = w.findAll('[data-testid="templates-table"] tbody tr')
    expect(rows.map((r) => r.attributes('data-testid'))).toEqual(['template-t2', 'template-t1'])
    expect(rows[0].text()).toContain('Promise to purchase')
    expect(rows[0].text()).toContain('In use')
    expect(rows[0].text()).toContain('When the order is placed')
    expect(rows[0].text()).toContain('Every order')
    expect(rows[0].text()).toContain('must be signed before the sale completes')
    expect(rows[1].text()).not.toContain('In use')
    // A new version starts from the one in use: its button is on that row only.
    expect(rows[0].find('[data-testid="template-version-PROMISE_TO_PURCHASE"]').exists()).toBe(true)
    expect(rows[1].find('[data-testid="template-version-PROMISE_TO_PURCHASE"]').exists()).toBe(false)
    await rows[1].find('[data-testid="template-read-t1"]').trigger('click')
    expect(w.find('[data-testid="template-read-popup"]').text()).toContain('Old text')
  })

  it('switches the version in use, and stops using one', async () => {
    const w = mountCard()
    await flushPromises()
    await w.find('[data-testid="template-use-t1"]').trigger('click')
    await flushPromises()
    expect(api.post).toHaveBeenCalledWith('/admin/agreement-templates/t1/activate')
    await w.find('[data-testid="template-stop-t2"]').trigger('click')
    await flushPromises()
    expect(api.post).toHaveBeenCalledWith('/admin/agreement-templates/t2/deactivate')
    expect(api.get).toHaveBeenCalledTimes(3) // the list is read again each time
  })

  it('writes a new version starting from the text in use, and shows a refusal in the pop-up', async () => {
    vi.mocked(api.post).mockRejectedValueOnce({ response: { data: { message: 'Title is required' } } }).mockResolvedValueOnce({ data: {} })
    const w = mountCard()
    await flushPromises()
    await w.find('[data-testid="template-version-PROMISE_TO_PURCHASE"]').trigger('click')
    const body = w.find('[data-testid="template-body"]')
    expect((body.element as HTMLTextAreaElement).value).toBe('Text in use')
    // The kind of an existing agreement cannot change.
    expect(w.find('[data-testid="template-type"]').attributes('disabled')).toBeDefined()

    await body.setValue('New text')
    await w.find('[data-testid="template-activate"]').setValue(true)
    await w.find('[data-testid="template-form"]').trigger('submit')
    await flushPromises()
    expect(api.post).toHaveBeenCalledWith('/admin/agreement-templates', { type: 'PROMISE_TO_PURCHASE', title: 'Promise to Purchase', body: 'New text', issueTrigger: 'ORDER_CREATION', appliesTo: 'ALL', blocksCompletion: true, activate: true })
    expect(w.find('[data-testid="template-save-error"]').text()).toContain('Title is required')

    await w.find('[data-testid="template-form"]').trigger('submit')
    await flushPromises()
    expect(w.find('[data-testid="template-form-popup"]').exists()).toBe(false)
  })

  it('needs a title and a text, and says so when the list cannot be loaded', async () => {
    const w = mountCard()
    await flushPromises()
    await w.find('[data-testid="template-new"]').trigger('click')
    await w.find('[data-testid="template-form"]').trigger('submit')
    await flushPromises()
    expect(w.find('[data-testid="template-save-error"]').text()).toContain('Give the agreement a title')
    expect(api.post).not.toHaveBeenCalled()

    vi.mocked(api.get).mockRejectedValue({ response: { data: { message: 'Forbidden' } } })
    const failing = mountCard()
    await flushPromises()
    expect(failing.find('[data-testid="templates-error"]').text()).toContain('Forbidden')
  })
})
