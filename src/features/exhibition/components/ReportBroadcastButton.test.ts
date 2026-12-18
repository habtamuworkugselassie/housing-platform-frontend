import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import ReportBroadcastButton from './ReportBroadcastButton.vue'
import { exhibitionApi } from '../api/exhibition.api'

vi.mock('../api/exhibition.api', () => ({ exhibitionApi: { reportBroadcast: vi.fn() } }))
vi.mock('@/i18n/autoText', () => ({ tr: (s: string) => s }))

const report = exhibitionApi.reportBroadcast as ReturnType<typeof vi.fn>

function open() {
  const wrapper = mount(ReportBroadcastButton, {
    props: { broadcast: { id: 'b1', title: 'Site tour' } },
    attachTo: document.body,
    global: { mocks: { $tr: (s: string) => s } }
  })
  return wrapper
}
const el = (id: string) => document.querySelector(`[data-testid="${id}"]`) as HTMLElement

describe('ReportBroadcastButton', () => {
  beforeEach(() => {
    report.mockReset()
    document.body.innerHTML = ''
  })

  it('needs a reason, and an explanation for "something else", before sending', async () => {
    const w = open()
    await w.find('[data-testid="report-broadcast"]').trigger('click')
    el('report-send').click()
    await flushPromises()
    expect(el('report-error').textContent).toContain('Choose a reason.')

    el('report-reason-OTHER').click()
    el('report-send').click()
    await flushPromises()
    expect(el('report-error').textContent).toContain('Tell us what is wrong')
    expect(report).not.toHaveBeenCalled()
    w.unmount()
  })

  it('sends the report and thanks the viewer', async () => {
    report.mockResolvedValue(undefined)
    const w = open()
    await w.find('[data-testid="report-broadcast"]').trigger('click')
    el('report-reason-HARASSMENT').click()
    el('report-send').click()
    await flushPromises()
    expect(report).toHaveBeenCalledWith('b1', 'HARASSMENT', '')
    expect(el('report-sent')).not.toBeNull()
    w.unmount()
  })

  it('shows a refusal inside the pop-up', async () => {
    report.mockRejectedValue({ response: { data: { message: 'You have sent several reports already.' } } })
    const w = open()
    await w.find('[data-testid="report-broadcast"]').trigger('click')
    el('report-reason-ILLEGAL').click()
    el('report-send').click()
    await flushPromises()
    expect(el('report-error').textContent).toContain('several reports already')
    expect(el('report-popup')).not.toBeNull()
    w.unmount()
  })
})
