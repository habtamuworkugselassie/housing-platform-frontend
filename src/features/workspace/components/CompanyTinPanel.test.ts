import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import en from '@/i18n/locales/en.json'
import CompanyTinPanel from './CompanyTinPanel.vue'
import { companyTinApi } from '../api/companyTin.api'

vi.mock('../api/companyTin.api', async (orig) => {
  const actual: any = await orig()
  return { ...actual, companyTinApi: { status: vi.fn(), setTin: vi.fn(), request: vi.fn(), cancel: vi.fn(), documentsFromEtrade: vi.fn() } }
})
vi.mock('@/i18n/autoText', () => ({
  tr: (s: string) => s,
  trv: (s: string) => s,
  trf: (s: string, v: Record<string, unknown> = {}) => s.replace(/\{\{(\w+)\}\}/g, (w: string, k: string) => String(v[k] ?? w))
}))

const pending = { id: 'c1', organizationId: 'o1', currentTin: '0011111111', requestedTin: '0022222222', status: 'PENDING', etradeOutcome: 'UNAVAILABLE', tinUsedByOther: false, createdAt: '2026-12-20T09:00:00Z' }
const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en }, missingWarn: false, fallbackWarn: false })
const mountPanel = () => mount(CompanyTinPanel, { props: { organizationId: 'o1' }, global: { plugins: [i18n], stubs: { EtradeCheck: true } } })

/** A company's TIN on its profile: written freely until it is relied on, then changed by request. */
describe('CompanyTinPanel', () => {
  beforeEach(() => vi.clearAllMocks())

  it('lets a company that is not verified yet write its TIN directly', async () => {
    vi.mocked(companyTinApi.status).mockResolvedValue({ tin: null, locked: false, pending: null, history: [] })
    vi.mocked(companyTinApi.setTin).mockResolvedValue({ tin: '0011111111', locked: false, pending: null, history: [] })
    const w = mountPanel()
    await flushPromises()
    expect(w.find('[data-testid="tin-request-open"]').exists()).toBe(false)
    await w.find('[data-testid="tin-set-open"]').trigger('click')
    await w.find('[data-testid="tin-set-tin"]').setValue('0011111111')
    await w.find('[data-testid="tin-set-form"]').trigger('submit')
    await flushPromises()
    expect(companyTinApi.setTin).toHaveBeenCalledWith('o1', '0011111111')
    expect(w.find('[data-testid="tin-current"]').text()).toBe('0011111111')
    expect(w.emitted('changed')).toBeTruthy()
  })

  it('makes a verified company ask for a change, and shows the refusal in the form', async () => {
    vi.mocked(companyTinApi.status).mockResolvedValue({ tin: '0011111111', locked: true, pending: null, history: [] })
    vi.mocked(companyTinApi.request).mockRejectedValueOnce({ response: { data: { message: 'TIN must be exactly 10 digits, e.g. 0081723672' } } })
    const w = mountPanel()
    await flushPromises()
    expect(w.emitted('locked')?.[0]).toEqual([true])
    expect(w.find('[data-testid="tin-set-open"]').exists()).toBe(false)
    await w.find('[data-testid="tin-request-open"]').trigger('click')
    await w.find('[data-testid="tin-request-tin"]').setValue('12')
    await w.find('[data-testid="tin-request-reason"]').setValue('We merged')
    await w.find('[data-testid="tin-request-form"]').trigger('submit')
    await flushPromises()
    expect(companyTinApi.request).toHaveBeenCalledWith('o1', '12', 'We merged')
    expect(w.find('[data-testid="tin-request-error"]').text()).toContain('10 digits')
  })

  it('shows a waiting request with what eTrade said, and withdraws it', async () => {
    vi.mocked(companyTinApi.status)
      .mockResolvedValueOnce({ tin: '0011111111', locked: true, pending, history: [pending] } as any)
      .mockResolvedValueOnce({ tin: '0011111111', locked: true, pending: null, history: [{ ...pending, status: 'CANCELLED' }] } as any)
    vi.mocked(companyTinApi.cancel).mockResolvedValue({ ...pending, status: 'CANCELLED' } as any)
    const w = mountPanel()
    await flushPromises()
    const box = w.find('[data-testid="tin-pending"]')
    expect(box.text()).toContain('0022222222')
    expect(box.text()).toContain('eTrade could not be asked')
    // One request at a time: no second one while this waits.
    expect(w.find('[data-testid="tin-request-open"]').exists()).toBe(false)
    await w.find('[data-testid="tin-cancel"]').trigger('click')
    await flushPromises()
    expect(companyTinApi.cancel).toHaveBeenCalledWith('o1', 'c1')
    expect(w.find('[data-testid="tin-pending"]').exists()).toBe(false)
  })

  it('adds documents from eTrade, and says to upload by hand when eTrade is down', async () => {
    vi.mocked(companyTinApi.status).mockResolvedValue({ tin: '0011111111', locked: true, pending: null, history: [] })
    vi.mocked(companyTinApi.documentsFromEtrade).mockResolvedValueOnce({ added: ['BUSINESS_REGISTRATION', 'LICENSE'], notOnEtrade: ['VAT_REGISTRATION', 'TIN_REGISTRATION'] })
    const w = mountPanel()
    await flushPromises()
    await w.find('[data-testid="tin-documents"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="tin-note"]').text()).toContain('TIN and VAT certificates are not on eTrade')
    expect(w.emitted('changed')).toBeTruthy()

    vi.mocked(companyTinApi.documentsFromEtrade).mockRejectedValueOnce({ response: { status: 502 } })
    await w.find('[data-testid="tin-documents"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="tin-error"]').text()).toContain('Upload the documents yourself')
  })
})
