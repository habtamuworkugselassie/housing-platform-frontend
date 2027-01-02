import { describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import RowActionForm from './RowActionForm.vue'

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', missingWarn: false, fallbackWarn: false, messages: { en: {} } })
const mountForm = (action: (v: Record<string, unknown>) => Promise<unknown>) =>
  mount(RowActionForm, {
    props: {
      label: 'Mark sent',
      testid: 'sent',
      action,
      fields: [
        { key: 'reference', label: 'Reference', required: true },
        { key: 'amount', label: 'Amount', type: 'number', value: 5 }
      ]
    },
    global: { plugins: [i18n] }
  })

describe('RowActionForm', () => {
  it('keeps the row to a button and opens the fields in a pop-up', async () => {
    const action = vi.fn().mockResolvedValue(undefined)
    const w = mountForm(action)
    expect(w.find('input').exists()).toBe(false)
    await w.find('[data-testid="sent-open"]').trigger('click')
    // A required field left empty: nothing is sent.
    expect(w.find('[data-testid="sent-submit"]').attributes('disabled')).toBeDefined()
    await w.find('[data-testid="sent-reference"]').setValue('  RF-1 ')
    await w.find('[data-testid="sent-form"]').trigger('submit')
    await flushPromises()
    expect(action).toHaveBeenCalledWith({ reference: 'RF-1', amount: 5 })
    expect(w.find('[data-testid="sent-popup"]').exists()).toBe(false)
  })

  it('shows a failure in the pop-up, which stays open', async () => {
    const action = vi.fn().mockRejectedValueOnce({ response: { data: { message: 'Already sent' } } })
    const w = mountForm(action)
    await w.find('[data-testid="sent-open"]').trigger('click')
    await w.find('[data-testid="sent-reference"]').setValue('RF-1')
    await w.find('[data-testid="sent-form"]').trigger('submit')
    await flushPromises()
    expect(w.find('[data-testid="sent-error"]').text()).toBe('Already sent')
    expect(w.find('[data-testid="sent-popup"]').exists()).toBe(true)
  })

  it('offers a choice and a date, and sends what was picked', async () => {
    const action = vi.fn().mockResolvedValue(undefined)
    const w = mount(RowActionForm, {
      props: {
        label: 'Add task',
        testid: 'task',
        action,
        fields: [
          { key: 'phaseId', label: 'Phase', type: 'select', required: true, options: [{ value: 'p1', label: 'Foundation' }] },
          { key: 'assignedTo', label: 'Assigned to', type: 'select', options: [{ value: 'u1', label: 'Abebe' }] },
          { key: 'dueDate', label: 'Due date', type: 'date' }
        ]
      },
      global: { plugins: [i18n] }
    })
    await w.find('[data-testid="task-open"]').trigger('click')
    // An optional choice can be left empty; a required one cannot.
    expect(w.find('[data-testid="task-assignedTo"]').findAll('option').map((o) => o.text())).toEqual(['—', 'Abebe'])
    expect(w.find('[data-testid="task-phaseId"]').findAll('option')).toHaveLength(1)
    await w.find('[data-testid="task-phaseId"]').setValue('p1')
    await w.find('[data-testid="task-dueDate"]').setValue('2027-02-01')
    await w.find('[data-testid="task-form"]').trigger('submit')
    await flushPromises()
    expect(action).toHaveBeenCalledWith({ phaseId: 'p1', assignedTo: '', dueDate: '2027-02-01' })
  })

  it('refuses a number the browser cannot read or one out of range, instead of sending it as blank', async () => {
    const action = vi.fn().mockResolvedValue(undefined)
    const w = mount(RowActionForm, {
      props: { label: 'Edit task', testid: 'task', action, fields: [{ key: 'actualHours', label: 'Actual hours', type: 'number', min: 0, value: 8 }] },
      global: { plugins: [i18n] }
    })
    await w.find('[data-testid="task-open"]').trigger('click')
    const box = w.find('[data-testid="task-actualHours"]')
    // "3,5h": the browser reports the box empty and its input unreadable.
    Object.defineProperty(box.element, 'validity', { value: { badInput: true }, configurable: true })
    await box.setValue('')
    expect(w.find('[data-testid="task-actualHours-error"]').text()).toBe('Enter a number.')
    expect(w.find('[data-testid="task-submit"]').attributes('disabled')).toBeDefined()
    await w.find('[data-testid="task-form"]').trigger('submit')
    await flushPromises()
    expect(action).not.toHaveBeenCalled()

    Object.defineProperty(box.element, 'validity', { value: { badInput: false }, configurable: true })
    await box.setValue('-2')
    expect(w.find('[data-testid="task-actualHours-error"]').text()).toBe('Enter 0 or more.')
    await box.setValue('7.5')
    expect(w.find('[data-testid="task-actualHours-error"]').exists()).toBe(false)
    await w.find('[data-testid="task-form"]').trigger('submit')
    await flushPromises()
    expect(action).toHaveBeenCalledWith({ actualHours: 7.5 })
  })

  it('an empty number box is still allowed, to clear the value on purpose', async () => {
    const action = vi.fn().mockResolvedValue(undefined)
    const w = mount(RowActionForm, {
      props: { label: 'Edit task', testid: 'task', action, fields: [{ key: 'actualHours', label: 'Actual hours', type: 'number', min: 0, value: 8 }] },
      global: { plugins: [i18n] }
    })
    await w.find('[data-testid="task-open"]').trigger('click')
    await w.find('[data-testid="task-actualHours"]').setValue('')
    await w.find('[data-testid="task-form"]').trigger('submit')
    await flushPromises()
    expect(action).toHaveBeenCalledWith({ actualHours: '' })
  })
})
