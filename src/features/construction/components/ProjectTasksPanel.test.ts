import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

const work = vi.hoisted(() => ({
  team: vi.fn(),
  candidates: vi.fn(),
  tasks: vi.fn(),
  addMember: vi.fn(),
  changeMember: vi.fn(),
  removeMember: vi.fn(),
  createTask: vi.fn(),
  updateTask: vi.fn(),
  setTaskStatus: vi.fn(),
  deleteTask: vi.fn()
}))
vi.mock('../api/construction.api', async (orig) => ({ ...(await orig<object>()), projectWorkApi: work }))

import ProjectTasksPanel from './ProjectTasksPanel.vue'

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', missingWarn: false, fallbackWarn: false, messages: { en: {} } })
const choices = {
  taskStatuses: ['TODO', 'IN_PROGRESS', 'COMPLETED'], priorities: ['LOW', 'MEDIUM', 'HIGH'], teamRoles: ['FOREMAN', 'TEAM_MEMBER'],
  defaults: { priority: 'MEDIUM', teamRole: 'TEAM_MEMBER', taskStartedStatus: 'IN_PROGRESS', taskDoneStatus: 'COMPLETED' }
} as any
const phases = [{ id: 'ph1', name: 'Foundation' }, { id: 'ph2', name: 'Roof' }]
const member = { id: 'm1', userId: 'u1', name: 'Abebe Tesfaye', email: 'abebe@example.com', role: 'FOREMAN', assignedDate: '2027-01-02' }
const task = (over: object) => ({ id: 't1', phaseId: 'ph1', phaseName: 'Foundation', name: 'Pour the slab', status: 'TODO', priority: 'HIGH', assignedTo: 'u1', assigneeName: 'Abebe Tesfaye', dueDate: '2027-01-01', completionPercentage: 0, overdue: true, open: true, canStart: true, ...over })
const mountPanel = (readOnly = false) =>
  mount(ProjectTasksPanel, { props: { projectId: 'p1', phases, choices, readOnly }, global: { plugins: [i18n], mocks: { $tr: (v: string) => v, $trv: (v: string) => v } } })

describe('ProjectTasksPanel', () => {
  beforeEach(() => {
    Object.values(work).forEach((f) => f.mockReset().mockResolvedValue(undefined))
    work.team.mockResolvedValue([member])
    work.candidates.mockResolvedValue([{ userId: 'u2', name: 'Sara Bekele', email: 'sara@example.com' }])
    work.tasks.mockResolvedValue([task({}), task({ id: 't2', name: 'Cure', status: 'COMPLETED', overdue: false, completionPercentage: 100, open: false, canStart: false })])
  })

  it('shows the team, the tasks with what is overdue, and a count of each', async () => {
    const w = mountPanel()
    await flushPromises()
    expect(w.find('[data-testid="member-m1"]').text()).toContain('Abebe Tesfaye')
    expect(w.find('[data-testid="task-overdue-t1"]').exists()).toBe(true)
    expect(w.find('[data-testid="task-overdue-t2"]').exists()).toBe(false)
    expect(w.find('[data-testid="tasks-summary"]').text()).toBe('1 open · 1 overdue · 1 done')
    // A finished task offers neither Start nor Mark done.
    expect(w.find('[data-testid="task-done-t2"]').exists()).toBe(false)
  })

  it('adds a task in a phase for a team member, an empty box sent as no value', async () => {
    const w = mountPanel()
    await flushPromises()
    await w.find('[data-testid="task-add-open"]').trigger('click')
    // Only the team can be given a task.
    expect(w.find('[data-testid="task-add-assignedTo"]').findAll('option').map((o) => o.text())).toEqual(['—', 'Abebe Tesfaye'])
    await w.find('[data-testid="task-add-name"]').setValue('Set the rebar')
    await w.find('[data-testid="task-add-phaseId"]').setValue('ph2')
    await w.find('[data-testid="task-add-assignedTo"]').setValue('u1')
    await w.find('[data-testid="task-add-form"]').trigger('submit')
    await flushPromises()
    expect(work.createTask).toHaveBeenCalledWith('p1', expect.objectContaining({ name: 'Set the rebar', phaseId: 'ph2', assignedTo: 'u1', priority: 'MEDIUM', dueDate: null, description: null }))
    expect(work.tasks).toHaveBeenCalledTimes(2) // read again
  })

  it('adds a person of the company to the team', async () => {
    const w = mountPanel()
    await flushPromises()
    await w.find('[data-testid="team-add-open"]').trigger('click')
    await w.find('[data-testid="team-add-userId"]').setValue('u2')
    await w.find('[data-testid="team-add-form"]').trigger('submit')
    await flushPromises()
    expect(work.addMember).toHaveBeenCalledWith('p1', { userId: 'u2', role: 'TEAM_MEMBER', notes: null })
  })

  it('marks a task done', async () => {
    const w = mountPanel()
    await flushPromises()
    await w.find('[data-testid="task-done-t1"]').trigger('click')
    await flushPromises()
    expect(work.setTaskStatus).toHaveBeenCalledWith('p1', 't1', 'COMPLETED')
  })

  it('a member waiting for approval sees the work but no buttons', async () => {
    const w = mountPanel(true)
    await flushPromises()
    expect(w.find('[data-testid="task-t1"]').exists()).toBe(true)
    expect(w.find('[data-testid="task-add-open"]').exists()).toBe(false)
    expect(w.find('[data-testid="team-add-open"]').exists()).toBe(false)
    expect(w.find('[data-testid="task-done-t1"]').exists()).toBe(false)
    expect(w.find('[data-testid="member-remove-m1-open"]').exists()).toBe(false)
  })

  it('a sub-task is part of a main task; a task with sub-tasks is not offered one', async () => {
    work.tasks.mockResolvedValue([task({}), task({ id: 't3', name: 'Rebar', parentTaskId: 't1', parentTaskName: 'Pour the slab', overdue: false })])
    const w = mountPanel()
    await flushPromises()
    expect(w.find('[data-testid="task-t3"]').text()).toContain('Pour the slab')
    await w.find('[data-testid="task-add-open"]').trigger('click')
    // Only main tasks can be chosen.
    expect(w.find('[data-testid="task-add-parentTaskId"]').findAll('option').map((o) => o.text())).toEqual(['—', 'Pour the slab'])
    await w.find('[data-testid="task-edit-t1-open"]').trigger('click')
    expect(w.find('[data-testid="task-edit-t1-parentTaskId"]').exists()).toBe(false)
  })

  it('tells the project page when a task changed, so the phases are read again', async () => {
    const w = mountPanel()
    await flushPromises()
    await w.find('[data-testid="task-done-t1"]').trigger('click')
    await flushPromises()
    expect(w.emitted('changed')).toHaveLength(1)
  })

  it('a list that cannot be read says so, and the others still show', async () => {
    work.team.mockReset().mockRejectedValueOnce({ response: { data: { message: 'Team unavailable' } } })
    const w = mountPanel()
    await flushPromises()
    expect(w.find('[data-testid="team-error"]').text()).toBe('Team unavailable')
    expect(w.find('[data-testid="task-t1"]').exists()).toBe(true)
    expect(w.find('[data-testid="tasks-error"]').exists()).toBe(false)
  })
})
