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
    // A required choice starts at a disabled "Choose…", not at an empty box.
    expect(w.find('[data-testid="task-phaseId"]').findAll('option').map((o) => o.text())).toEqual(['Choose…', 'Foundation'])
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

  const mountFields = (fields: any[]) =>
    mount(RowActionForm, { props: { label: 'Save', testid: 'f', action: vi.fn().mockResolvedValue(undefined), fields }, global: { plugins: [i18n] } })

  it('marks a required field, says why Save waits, and a required list starts at Choose', async () => {
    const w = mountFields([{ key: 'kind', label: 'Kind', type: 'select', required: true, options: [{ value: 'A', label: 'A' }] }])
    await w.find('[data-testid="f-open"]').trigger('click')
    expect(w.find('label').text()).toContain('*')
    expect(w.find('[data-testid="f-kind"]').attributes('aria-required')).toBe('true')
    const first = w.find('[data-testid="f-kind"] option')
    expect(first.text()).toBe('Choose…')
    expect(first.attributes('disabled')).toBeDefined()
    expect(w.find('[data-testid="f-missing"]').exists()).toBe(true)
  })

  it('refuses a half-typed date and a day after the last one allowed, instead of sending it as blank', async () => {
    const w = mountFields([{ key: 'day', label: 'Day', type: 'date', max: '2027-01-02' }])
    await w.find('[data-testid="f-open"]').trigger('click')
    const box = w.find('[data-testid="f-day"]')
    Object.defineProperty(box.element, 'validity', { value: { badInput: true }, configurable: true })
    await box.trigger('input')
    expect(w.find('[data-testid="f-day-error"]').text()).toBe('Enter the whole date.')
    expect(w.find('[data-testid="f-submit"]').attributes('disabled')).toBeDefined()
    Object.defineProperty(box.element, 'validity', { value: { badInput: false }, configurable: true })
    await box.setValue('2027-01-05')
    expect(w.find('[data-testid="f-day-error"]').text()).toBe('Choose 2027-01-02 or earlier.')
  })

  it('takes whole numbers only in a field with step 1', async () => {
    const w = mountFields([{ key: 'workers', label: 'Workers', type: 'number', step: 1 }])
    await w.find('[data-testid="f-open"]').trigger('click')
    await w.find('[data-testid="f-workers"]').setValue('2.5')
    expect(w.find('[data-testid="f-workers-error"]').text()).toBe('Enter a whole number.')
  })
})
