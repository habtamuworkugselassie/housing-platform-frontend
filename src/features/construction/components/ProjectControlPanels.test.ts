import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

const work = vi.hoisted(() => ({
  dailyLogs: vi.fn(),
  saveDailyLog: vi.fn(),
  changeOrders: vi.fn(),
  saveChangeOrder: vi.fn(),
  decideChangeOrder: vi.fn(),
  cancelChangeOrder: vi.fn(),
  budget: vi.fn(),
  tasks: vi.fn(),
  milestones: vi.fn()
}))
vi.mock('../api/construction.api', async (orig) => ({ ...(await orig<object>()), projectWorkApi: work }))

import ProjectDailyLogPanel from './ProjectDailyLogPanel.vue'
import ProjectChangeOrdersPanel from './ProjectChangeOrdersPanel.vue'
import ProjectBudgetPanel from './ProjectBudgetPanel.vue'
import ProjectSchedulePanel from './ProjectSchedulePanel.vue'

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', missingWarn: false, fallbackWarn: false, messages: { en: {} } })
const choices = { weatherConditions: ['SUNNY', 'RAINY'], changeOrderReasons: ['CLIENT_REQUEST', 'OTHER'], changeOrderStatuses: [] } as any
const phases = [{ id: 'ph1', name: 'Foundation', sequence: 1, startDate: '2026-11-01', plannedEndDate: '2026-12-01', status: 'IN_PROGRESS', completionPercentage: 40 }]
const mountPanel = (c: any, props: object = {}) =>
  mount(c, { props: { projectId: 'p1', phases, choices, ...props }, global: { plugins: [i18n], mocks: { $tr: (v: string) => v, $trv: (v: string) => v } } })

beforeEach(() => {
  Object.values(work).forEach((f) => f.mockReset().mockResolvedValue(undefined))
  work.dailyLogs.mockResolvedValue([{ id: 'l1', logDate: '2027-01-02', weather: 'RAINY', workersOnSite: 18, workDone: 'Poured the slab', incidents: 'A worker slipped', authorName: 'Abebe Tesfaye', canEdit: true },
    { id: 'l2', logDate: '2027-01-01', weather: 'SUNNY', workDone: 'Formwork', authorName: 'Sara Bekele', canEdit: false }])
  work.changeOrders.mockResolvedValue([
    { id: 'c1', number: 1, title: 'Extra floor', description: 'x', costImpact: 250000, timeImpactDays: 30, status: 'PROPOSED', canDecide: true, canEdit: false },
    { id: 'c2', number: 2, title: 'Cheaper tiles', description: 'y', costImpact: -20000, timeImpactDays: 0, status: 'PROPOSED', canDecide: false, canEdit: true },
    { id: 'c3', number: 3, title: 'Old', description: 'z', costImpact: 1, timeImpactDays: 0, status: 'APPROVED', canDecide: false, canEdit: false }
  ])
  work.budget.mockResolvedValue({
    currency: 'ETB', originalBudget: 1000000, approvedChanges: 250000, pendingChanges: 0, revisedBudget: 1250000, spent: 1300000, committed: 80000,
    remaining: -50000, overBudget: true, plannedEndDate: '2027-06-30', approvedDays: 30, revisedEndDate: '2027-07-30',
    phases: [{ phaseId: 'ph1', name: 'Foundation', budget: 400000, approvedChanges: 0, revisedBudget: 400000, actualCost: 450000, variance: -50000, overBudget: true }]
  })
  work.tasks.mockResolvedValue([{ id: 't1', phaseId: 'ph1', name: 'Rebar', startDate: '2026-11-05', dueDate: '2026-11-20', overdue: true, completionPercentage: 0 }])
  work.milestones.mockResolvedValue([{ id: 'm1', name: 'Slab done', targetDate: '2026-12-01', overdue: false }])
})

describe('ProjectDailyLogPanel', () => {
  it('lists the days with an incident flag and writes a day with today as the date', async () => {
    const w = mountPanel(ProjectDailyLogPanel)
    await flushPromises()
    expect(w.find('[data-testid="log-incident-l1"]').exists()).toBe(true)
    await w.find('[data-testid="log-add-open"]').trigger('click')
    expect((w.find('[data-testid="log-add-logDate"]').element as HTMLInputElement).value).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    await w.find('[data-testid="log-add-workDone"]').setValue('Set the formwork')
    await w.find('[data-testid="log-add-weather"]').setValue('SUNNY')
    await w.find('[data-testid="log-add-form"]').trigger('submit')
    await flushPromises()
    expect(work.saveDailyLog).toHaveBeenCalledWith('p1', null, expect.objectContaining({ workDone: 'Set the formwork', weather: 'SUNNY', delays: null }))
  })

  it('offers Edit only on the entries the reader wrote, and never Delete', async () => {
    const w = mountPanel(ProjectDailyLogPanel)
    await flushPromises()
    expect(w.find('[data-testid="log-edit-l1-open"]').exists()).toBe(true)
    expect(w.find('[data-testid="log-edit-l2-open"]').exists()).toBe(false)
    expect(w.find('[data-testid^="log-delete-"]').exists()).toBe(false)
  })

  it('shows the server\'s refusal inside the pop-up when a day already has an entry', async () => {
    work.saveDailyLog.mockRejectedValueOnce({ response: { data: { message: 'There is already a site log for this day. Edit that one instead.' } } })
    const w = mountPanel(ProjectDailyLogPanel)
    await flushPromises()
    await w.find('[data-testid="log-add-open"]').trigger('click')
    await w.find('[data-testid="log-add-workDone"]').setValue('Again')
    await w.find('[data-testid="log-add-form"]').trigger('submit')
    await flushPromises()
    expect(w.find('[data-testid="log-add-error"]').text()).toContain('already a site log')
  })
})

describe('ProjectChangeOrdersPanel', () => {
  it('offers approve and reject only where the server allows it, and tells the page after a decision', async () => {
    const w = mountPanel(ProjectChangeOrdersPanel, { currency: 'ETB' })
    await flushPromises()
    expect(w.find('[data-testid="change-approve-c1-open"]').exists()).toBe(true)
    // The person who asked cannot decide; a decided change offers nothing.
    expect(w.find('[data-testid="change-approve-c2-open"]').exists()).toBe(false)
    expect(w.find('[data-testid="change-edit-c2-open"]').exists()).toBe(true)
    expect(w.find('[data-testid="change-edit-c3-open"]').exists()).toBe(false)
    await w.find('[data-testid="change-approve-c1-open"]').trigger('click')
    await w.find('[data-testid="change-approve-c1-note"]').setValue('Agreed')
    await w.find('[data-testid="change-approve-c1-form"]').trigger('submit')
    await flushPromises()
    expect(work.decideChangeOrder).toHaveBeenCalledWith('p1', 'c1', true, 'Agreed')
    expect(w.emitted('changed')).toHaveLength(1)
  })

  it('offers Edit and Withdraw only to who asked (the server\'s canEdit), and withdraws', async () => {
    const w = mountPanel(ProjectChangeOrdersPanel, { currency: 'ETB' })
    await flushPromises()
    expect(w.find('[data-testid="change-edit-c1-open"]').exists()).toBe(false)
    expect(w.find('[data-testid="change-cancel-c1-open"]').exists()).toBe(false)
    await w.find('[data-testid="change-cancel-c2-open"]').trigger('click')
    await w.find('[data-testid="change-cancel-c2-form"]').trigger('submit')
    await flushPromises()
    expect(work.cancelChangeOrder).toHaveBeenCalledWith('p1', 'c2')
    expect(w.emitted('changed')).toHaveLength(1)
  })

  it('rejects with a note', async () => {
    const w = mountPanel(ProjectChangeOrdersPanel, { currency: 'ETB' })
    await flushPromises()
    await w.find('[data-testid="change-reject-c1-open"]').trigger('click')
    await w.find('[data-testid="change-reject-c1-note"]').setValue('Too dear')
    await w.find('[data-testid="change-reject-c1-form"]').trigger('submit')
    await flushPromises()
    expect(work.decideChangeOrder).toHaveBeenCalledWith('p1', 'c1', false, 'Too dear')
  })
})

describe('ProjectBudgetPanel', () => {
  it('shows the revised budget, warns when spending is over it, and marks the phase', async () => {
    const w = mountPanel(ProjectBudgetPanel)
    await flushPromises()
    expect(w.find('[data-testid="budget-over"]').exists()).toBe(true)
    expect(w.find('[data-testid="budget-revised"]').text()).toContain('1,250,000')
    expect(w.find('[data-testid="budget-end"]').text()).toContain('30 days')
    expect(w.find('[data-testid="budget-phase-over-ph1"]').exists()).toBe(true)
  })

  it('says so when the project has no budget', async () => {
    work.budget.mockResolvedValueOnce({ currency: 'ETB', originalBudget: null, approvedChanges: 0, pendingChanges: 0, revisedBudget: null, spent: 0, committed: 0, remaining: null, overBudget: false, plannedEndDate: null, approvedDays: 0, revisedEndDate: null, phases: [] })
    const w = mountPanel(ProjectBudgetPanel)
    await flushPromises()
    expect(w.find('[data-testid="budget-over"]').exists()).toBe(false)
    expect(w.text()).toContain('—')
  })
})

describe('ProjectSchedulePanel', () => {
  afterEach(() => vi.useRealTimers())
  const leftOf = (el: any) => parseFloat(el.attributes('style').match(/left:\s*([\d.]+)%/)[1])
  const widthOf = (el: any) => parseFloat(el.attributes('style').match(/width:\s*([\d.]+)%/)[1])

  it('places each bar by its days and today inside the span', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 10, 15, 12))
    const w = mountPanel(ProjectSchedulePanel)
    await flushPromises()
    // The span runs from 29 Oct to 4 Dec: 36 days, three on each side of what is dated.
    const phase = w.find('[data-testid="schedule-phase-ph1"] .rounded')
    expect(leftOf(phase)).toBeCloseTo((3 / 36) * 100, 1)
    expect(widthOf(phase)).toBeCloseTo((31 / 36) * 100, 1)
    const task = w.find('[data-testid="schedule-late-task-t1"]')
    expect(leftOf(task)).toBeCloseTo((7 / 36) * 100, 1)
    expect(widthOf(task)).toBeCloseTo((16 / 36) * 100, 1)
    expect(w.find('[data-testid="schedule-milestone-m1"]').exists()).toBe(true)
    expect(w.find('[data-testid="schedule-today"]').attributes('style')).toContain(String(17 / 36).slice(0, 6))
  })

  it('draws a phase with no dates as its own row, so its tasks are not under the phase above', async () => {
    const undated = [...phases, { id: 'ph2', name: 'Roof', sequence: 2, status: 'NOT_STARTED' }]
    work.tasks.mockResolvedValueOnce([
      { id: 't1', phaseId: 'ph1', name: 'Rebar', startDate: '2026-11-05', dueDate: '2026-11-20', overdue: false, completionPercentage: 0 },
      { id: 't9', phaseId: 'ph2', name: 'Tiles', startDate: '2026-11-21', dueDate: '2026-11-25', overdue: false, completionPercentage: 0 }
    ])
    const w = mountPanel(ProjectSchedulePanel, { phases: undated })
    await flushPromises()
    const keys = w.findAll('[data-testid^="schedule-"]').map((e) => e.attributes('data-testid'))
    expect(keys.indexOf('schedule-phase-ph2')).toBeGreaterThan(keys.indexOf('schedule-task-t1'))
    expect(keys.indexOf('schedule-task-t9')).toBeGreaterThan(keys.indexOf('schedule-phase-ph2'))
  })

  it('marks a phase late when the server says so', async () => {
    const w = mountPanel(ProjectSchedulePanel, { phases: [{ ...phases[0], overdue: true }] })
    await flushPromises()
    expect(w.find('[data-testid="schedule-late-phase-ph1"]').exists()).toBe(true)
  })
})
