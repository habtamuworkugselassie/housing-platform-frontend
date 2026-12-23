import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import ReportButton from './ReportButton.vue'
import api from '@/shared/api/client'

vi.mock('@/shared/api/client', () => ({ default: { post: vi.fn() } }))
vi.mock('@/i18n/autoText', () => ({ tr: (s: string) => s, trf: (s: string, v: Record<string, unknown> = {}) => s.replace(/\{\{(\w+)\}\}/g, (w: string, k: string) => String(v[k] ?? w)) }))

const post = api.post as unknown as ReturnType<typeof vi.fn>
const el = (id: string) => document.querySelector(`[data-testid="${id}"]`) as HTMLElement

async function open(props: Record<string, unknown> = {}) {
  const w = mount(ReportButton, {
    props: { targetType: 'LISTING', targetId: 'rebar-12', title: 'Rebar 12mm', ...props },
    attachTo: document.body,
    global: { mocks: { $tr: (s: string) => s, trf: (s: string, v: Record<string, unknown> = {}) => s.replace(/\{\{(\w+)\}\}/g, (w: string, k: string) => String(v[k] ?? w)) } }
  })
  await w.find('[data-testid="report-open"]').trigger('click')
  return w
}

/** One report form for everything a visitor can report; it feeds the admins' "Reported content". */
describe('ReportButton', () => {
  beforeEach(() => {
    post.mockReset()
    document.body.innerHTML = ''
  })

  it('needs a reason before sending', async () => {
    const w = await open()
    el('report-send').click()
    await flushPromises()
    expect(el('report-error').textContent).toContain('Choose a reason.')
    expect(post).not.toHaveBeenCalled()
    w.unmount()
  })

  it('asks what is wrong before sending "Something else", which says nothing by itself', async () => {
    const w = await open({ targetType: 'ORGANIZATION', targetId: 'o1', title: 'Abay' })
    el('report-reason-OTHER').click()
    el('report-send').click()
    await flushPromises()
    expect(post).not.toHaveBeenCalled()
    expect(el('report-error')?.textContent).toContain('Write what is wrong')
    w.unmount()
  })

  it('sends what is reported, why, and its name, then thanks the visitor', async () => {
    post.mockResolvedValue({})
    const w = await open({ targetType: 'LIVE_BROADCAST', targetId: 'b1', title: 'Site tour' })
    el('report-reason-FRAUD').click()
    const details = el('report-details') as HTMLTextAreaElement
    details.value = ' Fake offer '
    details.dispatchEvent(new Event('input'))
    el('report-send').click()
    await flushPromises()
    expect(post).toHaveBeenCalledWith('/reports', { targetType: 'LIVE_BROADCAST', targetId: 'b1', targetTitle: 'Site tour', reason: 'FRAUD', details: 'Fake offer' })
    expect(el('report-sent')).not.toBeNull()
    w.unmount()
  })

  it('shows a refusal inside the pop-up', async () => {
    post.mockRejectedValue({ response: { data: { message: 'Too many requests' } } })
    const w = await open()
    el('report-reason-SPAM').click()
    el('report-send').click()
    await flushPromises()
    expect(el('report-error').textContent).toContain('Too many requests')
    expect(el('report-popup')).not.toBeNull()
    w.unmount()
  })
})
