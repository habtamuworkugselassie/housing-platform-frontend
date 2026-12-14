import { describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import CancelOrderDialog from './CancelOrderDialog.vue'

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })
const outcome = (o: Record<string, unknown>) => ({ paid: 1200, refundAmount: 1200, retainedAmount: 0, refundPercent: 100, basis: 'COOLING_OFF', coolingOffEndsAt: '2026-12-15T10:00:00', ...o })

function mountDialog(preview: Record<string, unknown>, cancel = vi.fn().mockResolvedValue(undefined), extra: Record<string, unknown> = {}) {
  const wrapper = mount(CancelOrderDialog, {
    props: { loadPreview: () => Promise.resolve(outcome(preview) as any), cancel, currency: 'ETB', ...extra },
    global: { plugins: [i18n] }
  })
  return { wrapper, cancel }
}

/** The buyer sees what comes back before confirming a cancellation. */
describe('CancelOrderDialog', () => {
  it('states the amount kept when the terms do not refund everything, then cancels with the reason', async () => {
    const { wrapper, cancel } = mountDialog({ refundAmount: 840, retainedAmount: 360, refundPercent: 70, basis: 'AFTER_COOLING_OFF' })
    await flushPromises()

    expect(wrapper.find('[data-testid="cancel-outcome"]').text()).toContain('sales.cancel.basis.AFTER_COOLING_OFF')
    expect(wrapper.find('[data-testid="cancel-refund"]').text()).toContain('840')
    expect(wrapper.find('[data-testid="cancel-retained"]').text()).toContain('360')
    // Nothing is cancelled by opening the dialog.
    expect(cancel).not.toHaveBeenCalled()

    await wrapper.find('#cancel-reason').setValue(' Found another unit ')
    await wrapper.find('[data-testid="cancel-confirm"]').trigger('click')
    await flushPromises()
    expect(cancel).toHaveBeenCalledWith('Found another unit')
    expect(wrapper.emitted('cancelled')).toHaveLength(1)
    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('shows a full refund without a "not refunded" line', async () => {
    const { wrapper } = mountDialog({})
    await flushPromises()
    expect(wrapper.find('[data-testid="cancel-refund"]').text()).toContain('1,200')
    expect(wrapper.find('[data-testid="cancel-retained"]').exists()).toBe(false)
  })

  it('adds the balance payments that go back in full, next to the deposit rule', async () => {
    const { wrapper } = mountDialog({ refundAmount: 840, retainedAmount: 360, refundPercent: 70, basis: 'AFTER_COOLING_OFF' }, undefined, { alsoRefunded: 1_000_000 })
    await flushPromises()
    expect(wrapper.find('[data-testid="cancel-also-refunded"]').text()).toContain('1,000,000')
    expect(wrapper.find('[data-testid="cancel-retained"]').text()).toContain('360')
  })

  it('has no balance line when no balance was paid', async () => {
    const { wrapper } = mountDialog({})
    await flushPromises()
    expect(wrapper.find('[data-testid="cancel-also-refunded"]').exists()).toBe(false)
  })

  it('stays open and shows the reason when the cancellation is refused', async () => {
    const cancel = vi.fn().mockRejectedValue({ response: { data: { message: 'The order is already on its way' } } })
    const { wrapper } = mountDialog({}, cancel)
    await flushPromises()
    await wrapper.find('[data-testid="cancel-confirm"]').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('already on its way')
    expect(wrapper.emitted('close')).toBeUndefined()
  })
})
