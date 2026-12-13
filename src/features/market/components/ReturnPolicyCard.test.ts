import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import ReturnPolicyCard from './ReturnPolicyCard.vue'
import { sellerApi } from '../api/market.api'

vi.mock('../api/market.api', () => ({ sellerApi: { returnPolicy: vi.fn(), saveReturnPolicy: vi.fn() } }))
const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', missingWarn: false, fallbackWarn: false, messages: { en: {} } })

describe('ReturnPolicyCard', () => {
  beforeEach(() => {
    vi.mocked(sellerApi.returnPolicy).mockResolvedValue({ type: 'NOT_PERMITTED', windowDays: null, fees: null, notes: null })
    vi.mocked(sellerApi.saveReturnPolicy).mockImplementation(async (b) => b as never)
  })

  it('starts at no returns and saves a return window with who pays', async () => {
    const w = mount(ReturnPolicyCard, { global: { plugins: [i18n] } })
    await flushPromises()
    // The card shows the saved policy as text; the form opens in a pop-up.
    expect(w.find('[data-testid="returns-summary"]').text()).toBe('market.returnsNone')
    expect(w.find('form').exists()).toBe(false)
    await w.find('[data-testid="returns-edit-open"]').trigger('click')
    expect((w.find('[data-testid="returns-NOT_PERMITTED"]').element as HTMLInputElement).checked).toBe(true)
    expect(w.find('[data-testid="returns-days"]').exists()).toBe(false)

    await w.find('[data-testid="returns-FINITE_WINDOW"]').setValue(true)
    await w.find('[data-testid="returns-days"]').setValue(7)
    await w.find('select').setValue('FREE')
    await w.find('form').trigger('submit.prevent')
    await flushPromises()
    expect(sellerApi.saveReturnPolicy).toHaveBeenCalledWith({ type: 'FINITE_WINDOW', windowDays: 7, fees: 'FREE', notes: null })
    expect(w.find('[data-testid="returns-summary"]').text()).toBe('market.returnsFree')
  })

  it('sends no window or fees when returns are not accepted', async () => {
    const w = mount(ReturnPolicyCard, { global: { plugins: [i18n] } })
    await flushPromises()
    await w.find('[data-testid="returns-edit-open"]').trigger('click')
    await w.find('form').trigger('submit.prevent')
    await flushPromises()
    expect(sellerApi.saveReturnPolicy).toHaveBeenCalledWith({ type: 'NOT_PERMITTED', windowDays: null, fees: null, notes: null })
  })

  it('shows a failed save inside the pop-up, which stays open', async () => {
    vi.mocked(sellerApi.saveReturnPolicy).mockRejectedValue({ response: { data: { message: 'Not allowed' } } })
    const w = mount(ReturnPolicyCard, { global: { plugins: [i18n] } })
    await flushPromises()
    await w.find('[data-testid="returns-edit-open"]').trigger('click')
    await w.find('form').trigger('submit.prevent')
    await flushPromises()
    expect(w.find('[data-testid="returns-edit-popup"] [role="alert"]').text()).toBe('Not allowed')
  })
})
