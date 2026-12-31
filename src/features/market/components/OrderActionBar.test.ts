import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import en from '@/i18n/locales/en.json'
import OrderActionBar from './OrderActionBar.vue'
import { orderApi, sellerOrderApi } from '../api/market.api'

// Not waiting to join a company: the workspace frame that asks the server is not part of this test.
vi.mock('@/features/workspace/pendingMembership', async (orig) => ({ ...(await orig<object>()), membershipReadOnly: (await import('vue')).ref(false) }))

vi.mock('../api/market.api', () => ({
  orderApi: { uploadSlip: vi.fn(), checkout: vi.fn(), one: vi.fn(), cancel: vi.fn(), cancellationPreview: vi.fn(), confirmDelivery: vi.fn(), requestReturn: vi.fn() },
  sellerOrderApi: { accept: vi.fn(), reject: vi.fn(), dispatch: vi.fn(), confirmPayment: vi.fn(), approveReturn: vi.fn(), declineReturn: vi.fn(), returnReceived: vi.fn(), slipUrl: vi.fn(() => '/slip') },
  adminOrderApi: { confirmPayment: vi.fn(), cancel: vi.fn() },
  money: (v: number, c: string) => `${c} ${v}`
}))

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en } })
const ORDER = { id: 'o1', total: 1000, currency: 'ETB', transferReference: 'MO-1', returnReason: 'Wrong size', actions: [] as string[] }
const mountBar = (actions: string[]) => mount(OrderActionBar, { props: { order: { ...ORDER, actions } }, global: { plugins: [i18n], mocks: { $tr: (t: string) => t } } })
const failure = (message: string) => ({ response: { data: { message } } })

describe('OrderActionBar', () => {
  beforeEach(() => vi.clearAllMocks())

  it('uploads the receipt from a pop-up and shows a failure inside it', async () => {
    vi.mocked(orderApi.uploadSlip).mockRejectedValueOnce(failure('File type not allowed')).mockResolvedValueOnce({ ...ORDER, actions: ['uploadSlip'] })
    const w = mountBar(['uploadSlip'])
    expect(w.find('[data-testid="slip-file"]').exists()).toBe(false)
    await w.find('[data-testid="slip-open"]').trigger('click')
    const file = new File(['%PDF'], 'receipt.pdf', { type: 'application/pdf' })
    const input = w.find('[data-testid="slip-file"]')
    Object.defineProperty(input.element, 'files', { value: [file] })
    await input.trigger('change')
    await w.find('[data-testid="slip-reference"]').setValue('FT1')
    await w.find('[data-testid="slip-upload"]').trigger('submit')
    await flushPromises()
    expect(w.find('[data-testid="slip-popup"] [data-testid="slip-error"]').text()).toBe('File type not allowed')
    expect(w.findAll('[role="alert"]')).toHaveLength(1)
    await w.find('[data-testid="slip-upload"]').trigger('submit')
    await flushPromises()
    // Nothing said about where it went: it is taken as sent to the seller.
    expect(orderApi.uploadSlip).toHaveBeenLastCalledWith('o1', file, 'FT1', 'SELLER')
    expect(w.emitted('updated')).toHaveLength(1)
    expect(w.find('[data-testid="slip-popup"]').exists()).toBe(false)
  })

  it('decides a return from a pop-up and shows a failure inside it', async () => {
    vi.mocked(sellerOrderApi.declineReturn).mockRejectedValue(failure('Too late to decline'))
    vi.mocked(sellerOrderApi.approveReturn).mockResolvedValue({ ...ORDER, actions: [] })
    const w = mountBar(['decideReturn'])
    expect(w.text()).toContain('Wrong size')
    expect(w.find('[data-testid="return-note"]').exists()).toBe(false)
    await w.find('[data-testid="return-decide-open"]').trigger('click')
    expect(w.find('[data-testid="return-decline"]').attributes('disabled')).toBeDefined()
    await w.find('[data-testid="return-note"]').setValue('Used goods')
    await w.find('[data-testid="return-decline"]').trigger('click')
    await flushPromises()
    expect(sellerOrderApi.declineReturn).toHaveBeenCalledWith('o1', 'Used goods')
    expect(w.find('[data-testid="return-decide-popup"] [data-testid="return-decide-error"]').text()).toBe('Too late to decline')
    expect(w.findAll('[role="alert"]')).toHaveLength(1)
    await w.find('[data-testid="return-approve"]').trigger('click')
    await flushPromises()
    expect(sellerOrderApi.approveReturn).toHaveBeenCalledWith('o1', 'Used goods')
    expect(w.find('[data-testid="return-decide-popup"]').exists()).toBe(false)
  })

  it('writes the seller note in a pop-up and sends it with the one-click action', async () => {
    vi.mocked(sellerOrderApi.accept).mockResolvedValue({ ...ORDER, actions: [] })
    const w = mountBar(['accept', 'reject'])
    expect(w.find('[data-testid="action-note"]').exists()).toBe(false)
    await w.find('[data-testid="action-note-open"]').trigger('click')
    await w.find('[data-testid="action-note"]').setValue('Ready on Monday')
    await w.find('[data-testid="action-note-save"]').trigger('submit')
    expect(w.find('[data-testid="action-note-popup"]').exists()).toBe(false)
    expect(w.find('[data-testid="action-note-text"]').text()).toBe('Ready on Monday')
    await w.find('[data-testid="accept"]').trigger('click')
    await flushPromises()
    expect(sellerOrderApi.accept).toHaveBeenCalledWith('o1', 'Ready on Monday')
  })
})
