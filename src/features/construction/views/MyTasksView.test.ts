import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

const work = vi.hoisted(() => ({ myTasks: vi.fn(), setTaskStatus: vi.fn(), choices: vi.fn() }))
const dialogs = vi.hoisted(() => ({ confirmDialog: vi.fn() }))
vi.mock('@/shared/dialogs', async (orig) => ({ ...(await orig<object>()), ...dialogs }))
vi.mock('../api/construction.api', async (orig) => ({ ...(await orig<object>()), projectWorkApi: work }))
vi.mock('@/features/workspace/components/WorkspaceLayout.vue', () => ({ default: { template: '<div><slot /></div>' } }))
vi.mock('@/features/workspace/pendingMembership', async (orig) => ({ ...(await orig<object>()), membershipReadOnly: (await import('vue')).ref(false) }))

import MyTasksView from './MyTasksView.vue'

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', missingWarn: false, fallbackWarn: false, messages: { en: {} } })

describe('MyTasksView', () => {
  beforeEach(() => {
    work.myTasks.mockReset().mockResolvedValue([
      { id: 't1', projectId: 'p1', projectName: 'Bole tower', phaseName: 'Foundation', name: 'Rebar', status: 'TODO', priority: 'HIGH', dueDate: '2026-12-01', overdue: true, open: true, canStart: true },
      { id: 't2', projectId: 'p2', projectName: 'Ayat block', phaseName: 'Roof', name: 'Tiles', status: 'COMPLETED', priority: 'LOW', overdue: false, open: false, canStart: false }
    ])
    work.setTaskStatus.mockReset().mockResolvedValue(undefined)
    work.choices.mockReset().mockResolvedValue({ defaults: { taskStartedStatus: 'IN_PROGRESS', taskDoneStatus: 'COMPLETED' } })
    dialogs.confirmDialog.mockReset().mockResolvedValue(true)
  })

  it('lists the tasks given to me in every project, links each project, and marks one done', async () => {
    const w = mount(MyTasksView, { global: { plugins: [i18n], stubs: { RouterLink: { props: ['to'], template: '<a :href="to"><slot /></a>' } }, mocks: { $tr: (v: string) => v, $trv: (v: string) => v } } })
    await flushPromises()
    expect(w.find('[data-testid="my-tasks-summary"]').text()).toContain('1 open, 1 overdue')
    // The project opens on its Tasks tab.
    expect(w.find('[data-testid="my-task-t1"] a').attributes('href')).toBe('/workspace/construction/projects/p1?tab=tasks')
    expect(w.find('[data-testid="my-task-overdue-t1"]').exists()).toBe(true)
    expect(w.find('[data-testid="my-task-done-t2"]').exists()).toBe(false)
    await w.find('[data-testid="my-task-done-t1"]').trigger('click')
    await flushPromises()
    // Asked first: done cannot be undone on this page.
    expect(dialogs.confirmDialog).toHaveBeenCalled()
    expect(work.setTaskStatus).toHaveBeenCalledWith('p1', 't1', 'COMPLETED')
    expect(work.myTasks).toHaveBeenCalledTimes(2)
  })

  it('does nothing when Mark done is not confirmed', async () => {
    dialogs.confirmDialog.mockResolvedValueOnce(false)
    const w = mount(MyTasksView, { global: { plugins: [i18n], stubs: { RouterLink: { props: ['to'], template: '<a :href="to"><slot /></a>' } }, mocks: { $tr: (v: string) => v, $trv: (v: string) => v } } })
    await flushPromises()
    await w.find('[data-testid="my-task-done-t1"]').trigger('click')
    await flushPromises()
    expect(work.setTaskStatus).not.toHaveBeenCalled()
  })
})
