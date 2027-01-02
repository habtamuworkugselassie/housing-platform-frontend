import { beforeEach, describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createRouter, createMemoryHistory } from 'vue-router'
import ConstructionProjectDetailsView from './ConstructionProjectDetailsView.vue'
import api from '@/shared/api/client'

vi.mock('@/shared/api/client', () => ({ default: { get: vi.fn(), post: vi.fn(), put: vi.fn() } }))
vi.mock('@/features/workspace/components/WorkspaceLayout.vue', () => ({ default: { template: '<div><slot /></div>' } }))
const work = vi.hoisted(() => ({ choices: vi.fn() }))
vi.mock('../api/construction.api', async (orig) => ({ ...(await orig<object>()), projectWorkApi: work }))
vi.mock('@/features/auth', () => ({ useAuthStore: () => ({ hasRole: () => true }) }))

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', missingWarn: false, fallbackWarn: false, messages: { en: {} } })
const phase = (n: number) => ({ id: `ph${n}`, name: `Phase ${n}`, type: 'FOUNDATION', status: 'NOT_STARTED', sequence: n })
const project = (phases: number) => ({ data: { id: 'p1', name: 'Ayat Phase 3', status: 'IN_PROGRESS', type: 'RENOVATION', currency: 'ETB', phases: Array.from({ length: phases }, (_, i) => phase(i + 1)) } })
const stubs = Object.fromEntries(['ProjectTasksPanel', 'ProjectMilestonesPanel', 'ProjectIssuesPanel', 'ProjectDocumentsPanel', 'ProjectSchedulePanel', 'ProjectBudgetPanel', 'ProjectChangeOrdersPanel', 'ProjectDailyLogPanel'].map((n) => [n, true]))
const sequence = (w: ReturnType<typeof mount>) => (w.find('form input[type="number"][min="1"]').element as HTMLInputElement).value

describe('ConstructionProjectDetailsView', () => {
  beforeEach(() => {
    vi.mocked(api.get).mockReset()
    work.choices.mockReset().mockResolvedValue({})
  })

  it('numbers a new phase after the phases the project has now, also right after one was added', async () => {
    vi.mocked(api.get).mockResolvedValueOnce(project(2) as never).mockResolvedValue(project(3) as never)
    vi.mocked(api.post).mockResolvedValue({ data: {} } as never)
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:p(.*)*', component: { template: '<div />' } }] })
    const w = mount(ConstructionProjectDetailsView, { global: { plugins: [i18n, router], stubs } })
    await flushPromises()
    await w.find('button.bg-primary-600').trigger('click')
    expect(sequence(w)).toBe('3')
    await w.find('form').trigger('submit')
    await flushPromises()
    expect(api.get).toHaveBeenCalledTimes(2) // the project and its phases are read again
    await w.find('button.bg-primary-600').trigger('click')
    expect(sequence(w)).toBe('4')
  })

  it('shows one part of the project at a time, and the tab is in the address', async () => {
    vi.mocked(api.get).mockResolvedValue(project(1) as never)
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:p(.*)*', component: { template: '<div />' } }] })
    await router.push('/workspace/construction/projects/p1?tab=log')
    const w = mount(ConstructionProjectDetailsView, { global: { plugins: [i18n, router], stubs } })
    await flushPromises()
    expect(w.find('project-daily-log-panel-stub').exists()).toBe(true)
    expect(w.find('[data-testid="phase-ph1"]').exists()).toBe(false)
    await w.find('[data-testid="tab-budget"]').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query.tab).toBe('budget')
    expect(w.find('project-budget-panel-stub').exists()).toBe(true)
    expect(w.find('project-change-orders-panel-stub').exists()).toBe(true)
    await w.find('[data-testid="tab-overview"]').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query.tab).toBeUndefined()
    expect(w.find('[data-testid="phase-ph1"]').exists()).toBe(true)
  })

  it('a task change reads the phases again without the spinner, so the panel keeps its place', async () => {
    vi.mocked(api.get).mockResolvedValue(project(1) as never)
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:p(.*)*', component: { template: '<div />' } }] })
    await router.push('/workspace/construction/projects/p1?tab=tasks')
    const w = mount(ConstructionProjectDetailsView, { global: { plugins: [i18n, router], stubs } })
    await flushPromises()
    const panel = w.findComponent({ name: 'ProjectTasksPanel' })
    const element = panel.element
    panel.vm.$emit('changed')
    await flushPromises()
    expect(api.get).toHaveBeenCalledTimes(2)
    // The same panel, not a new one after a spinner.
    expect(w.findComponent({ name: 'ProjectTasksPanel' }).element).toBe(element)
  })

  it('says so when the lists of statuses cannot be read', async () => {
    vi.mocked(api.get).mockResolvedValue(project(1) as never)
    work.choices.mockReset().mockRejectedValueOnce(new Error('down'))
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:p(.*)*', component: { template: '<div />' } }] })
    const w = mount(ConstructionProjectDetailsView, { global: { plugins: [i18n, router], stubs } })
    await flushPromises()
    expect(w.find('[data-testid="choices-error"]').exists()).toBe(true)
  })

  it('offers no typed completion for a phase whose progress follows its tasks', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { ...project(1).data, phases: [{ ...phase(1), progressFromTasks: true }] } } as never)
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:p(.*)*', component: { template: '<div />' } }] })
    const w = mount(ConstructionProjectDetailsView, { global: { plugins: [i18n, router], stubs } })
    await flushPromises()
    expect(w.find('[data-testid="phase-progress-tasks-ph1"]').exists()).toBe(true)
  })

  it('reads everything again when only the project in the address changes', async () => {
    vi.mocked(api.get).mockResolvedValue(project(1) as never)
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/workspace/construction/projects/:id', component: { template: '<div />' } }] })
    await router.push('/workspace/construction/projects/p1')
    mount(ConstructionProjectDetailsView, { global: { plugins: [i18n, router], stubs } })
    await flushPromises()
    await router.push('/workspace/construction/projects/p2')
    await flushPromises()
    expect(vi.mocked(api.get).mock.calls.map((c) => c[0])).toContain('/construction-projects/p2')
    expect(work.choices).toHaveBeenCalledWith('p2')
  })
})
