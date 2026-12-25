import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import PropertyVerificationPanel from './PropertyVerificationPanel.vue'
import { verificationApi } from '../api/verification.api'

vi.mock('../api/verification.api', async (orig) => {
  const actual: any = await orig()
  return { ...actual, verificationApi: { current: vi.fn(), save: vi.fn(), submit: vi.fn() } }
})
vi.mock('@/i18n/autoText', () => ({ tr: (s: string) => s, trf: (s: string, v: Record<string, unknown> = {}) => s.replace(/\{\{(\w+)\}\}/g, (w: string, k: string) => String(v[k] ?? w)) }))

const draft = { id: null, propertyId: 'p1', status: 'DRAFT', editable: true, sellerKind: 'INDIVIDUAL', missing: ['Write the parcel number from the title deed.'] }
const mountPanel = () => mount(PropertyVerificationPanel, { props: { propertyId: 'p1' }, global: { mocks: { $trv: (s: string) => s } } })

/** The seller's side of a listing's verification. */
describe('PropertyVerificationPanel', () => {
  beforeEach(() => vi.clearAllMocks())

  it('shows what is still needed and keeps the Fayda number optional for a person', async () => {
    vi.mocked(verificationApi.current).mockResolvedValue(draft as any)
    const w = mountPanel()
    await flushPromises()
    expect(w.find('[data-testid="verification-missing"]').text()).toContain('parcel number')
    expect(w.find('[data-testid="verification-ownerFaydaNumber"]').exists()).toBe(true)
    expect(w.text()).toContain('Optional for now.')
  })

  it('does not ask a company for a Fayda number: it is checked by its TIN', async () => {
    vi.mocked(verificationApi.current).mockResolvedValue({ ...draft, sellerKind: 'COMPANY' } as any)
    const w = mountPanel()
    await flushPromises()
    expect(w.find('[data-testid="verification-ownerFaydaNumber"]').exists()).toBe(false)
    // A company that lists it for its owner: the owner is a person, so Fayda is offered.
    await w.find('[data-testid="verification-representative"]').setValue(true)
    expect(w.find('[data-testid="verification-ownerFaydaNumber"]').exists()).toBe(true)
  })

  it('saves what is typed and then sends it', async () => {
    vi.mocked(verificationApi.current).mockResolvedValue(draft as any)
    vi.mocked(verificationApi.save).mockResolvedValue({ ...draft, id: 'v1', parcelUpic: 'AA/1', missing: [] } as any)
    vi.mocked(verificationApi.submit).mockResolvedValue({ ...draft, id: 'v1', status: 'PENDING', editable: false } as any)
    const w = mountPanel()
    await flushPromises()
    await w.find('[data-testid="verification-parcelUpic"]').setValue('AA/1')
    await w.find('[data-testid="verification-submit"]').trigger('click')
    await flushPromises()
    expect(verificationApi.save).toHaveBeenCalledWith('p1', expect.objectContaining({ parcelUpic: 'AA/1', listedByRepresentative: false }))
    expect(verificationApi.submit).toHaveBeenCalledWith('p1')
    expect(w.find('[data-testid="verification-status"]').text()).toBe('Pending')
    // Being reviewed: nothing can be changed or sent again.
    expect(w.find('[data-testid="verification-submit"]').exists()).toBe(false)
  })

  it('shows why it could not be sent and what the reviewers asked for', async () => {
    vi.mocked(verificationApi.current).mockResolvedValue({ ...draft, id: 'v1', status: 'NEEDS_INFO', infoRequest: 'The seal is not readable.' } as any)
    vi.mocked(verificationApi.save).mockResolvedValue({ ...draft, id: 'v1', status: 'NEEDS_INFO' } as any)
    vi.mocked(verificationApi.submit).mockRejectedValueOnce({ response: { data: { message: 'Upload the title deed.' } } })
    const w = mountPanel()
    await flushPromises()
    expect(w.find('[data-testid="verification-info-request"]').text()).toContain('seal is not readable')
    await w.find('[data-testid="verification-submit"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="verification-error"]').text()).toContain('Upload the title deed.')
  })
})
