import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import PopUp from './PopUp.vue'

describe('PopUp', () => {
  it('shows its content in a modal dialog and closes by the button, the backdrop and Escape', async () => {
    const w = mount(PopUp, { props: { title: 'Edit booth' }, slots: { default: '<p>body</p>' }, attachTo: document.body })
    const dialog = w.find('[role="dialog"]')
    expect(dialog.attributes('aria-modal')).toBe('true')
    expect(dialog.text()).toContain('Edit booth')
    expect(dialog.text()).toContain('body')
    expect(document.body.style.overflow).toBe('hidden')

    await w.find('[data-testid="popup-close"]').trigger('click')
    await w.find('[data-testid="popup-overlay"]').trigger('click')
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(w.emitted('close')).toHaveLength(3)
    // A tap inside the dialog is not a tap on the backdrop.
    await dialog.trigger('click')
    expect(w.emitted('close')).toHaveLength(3)
    w.unmount()
    expect(document.body.style.overflow).toBe('')
  })

  it('cannot be closed while it is busy', async () => {
    const w = mount(PopUp, { props: { closeable: false } })
    await w.find('[data-testid="popup-close"]').trigger('click')
    await w.find('[data-testid="popup-overlay"]').trigger('click')
    expect(w.emitted('close')).toBeUndefined()
  })
})
