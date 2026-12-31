import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import ConstructionProjectsView from './ConstructionProjectsView.vue'
import api from '@/shared/api/client'

// Not waiting to join a company: the workspace frame that asks the server is not part of this test.
vi.mock('@/features/workspace/pendingMembership', async (orig) => ({ ...(await orig<object>()), membershipReadOnly: (await import('vue')).ref(false) }))

vi.mock('@/shared/api/client', () => ({ default: { get: vi.fn(), post: vi.fn() }, sanitizeProfileImageUrl: (u: string) => u, mediaUrl: (u: string) => u }))
vi.mock('@/features/workspace/components/WorkspaceLayout.vue', () => ({ default: { template: '<div><slot /></div>' } }))
vi.mock('@/features/auth', () => ({ useAuthStore: () => ({ hasRole: () => true, user: { organizationId: 'o1' } }) }))

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', missingWarn: false, fallbackWarn: false, messages: { en: {} } })

describe('ConstructionProjectsView', () => {
  it("creates a project under the signed-in user's company, which the server requires", async () => {
    setActivePinia(createPinia())
    vi.mocked(api.get).mockResolvedValue({ data: { content: [], totalPages: 1 } } as never)
    vi.mocked(api.post).mockResolvedValue({ data: {} } as never)
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:p(.*)*', component: { template: '<div />' } }] })
    const w = mount(ConstructionProjectsView, { global: { plugins: [i18n, router] } })
    await flushPromises()
    await w.find('button.bg-primary-600').trigger('click')
    const form = w.find('form')
    await form.find('input[type="text"]').setValue('Ayat Phase 3')
    await form.find('select').setValue('NEW_CONSTRUCTION')
    await form.trigger('submit')
    await flushPromises()
    expect(api.post).toHaveBeenCalledWith('/construction-projects', expect.objectContaining({ name: 'Ayat Phase 3', type: 'NEW_CONSTRUCTION', currency: 'ETB', realEstateCompanyId: 'o1' }))
  })

  it('lists the projects in the shared table, each with its values and a View action, and pages on the server', async () => {
    setActivePinia(createPinia())
    vi.mocked(api.get).mockReset()
    vi.mocked(api.get).mockResolvedValue({
      data: {
        content: [{ id: 'p1', name: 'Ayat Phase 3', status: 'IN_PROGRESS', type: 'RENOVATION', budget: 1000, totalCost: 400, currency: 'ETB', completedPhases: 2, totalPhases: 5, overallCompletionPercentage: 40, locationCity: 'Addis Ababa', locationCountry: 'Ethiopia', startDate: '2026-01-05', description: 'Forty apartments' }],
        totalPages: 3,
        totalElements: 41,
        tableFields: { name: 'text', status: ['PLANNING', 'IN_PROGRESS', 'COMPLETED'], type: ['NEW_CONSTRUCTION', 'RENOVATION'], budget: 'number', startDate: 'date' }
      }
    } as never)
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:p(.*)*', component: { template: '<div />' } }] })
    const push = vi.spyOn(router, 'push')
    const w = mount(ConstructionProjectsView, { global: { plugins: [i18n, router] } })
    await flushPromises()
    const row = w.find('[data-testid="project-p1"]')
    expect(row.text()).toContain('Ayat Phase 3')
    expect(row.text()).toContain('2/5')
    expect(row.text()).toContain('40%')
    expect(row.text()).toContain('Addis Ababa, Ethiopia')
    // The description is in the row's details.
    await w.find('[data-testid="toggle-p1"]').trigger('click')
    expect(w.find('[data-testid="expanded-p1"]').text()).toContain('Forty apartments')
    // The last column holds the row's action.
    expect(row.findAll('td').at(-2)!.find('[data-testid="view-project-p1"]').exists()).toBe(true)
    await w.find('[data-testid="view-project-p1"]').trigger('click')
    expect(push).toHaveBeenCalledWith('/workspace/construction/projects/p1')
    // The whole list is asked of the server: its sort, a status the server named, the next page.
    expect(api.get).toHaveBeenLastCalledWith('/construction-projects', { params: { page: 0, size: 25, sort: 'createdAt,desc' } })
    await w.find('[data-testid="table-filter-status"]').setValue('IN_PROGRESS')
    await flushPromises()
    expect(api.get).toHaveBeenLastCalledWith('/construction-projects', { params: { page: 0, size: 25, sort: 'createdAt,desc', status: 'IN_PROGRESS' } })
    await w.find('[data-testid="table-next"]').trigger('click')
    await flushPromises()
    expect(api.get).toHaveBeenLastCalledWith('/construction-projects', { params: { page: 1, size: 25, sort: 'createdAt,desc', status: 'IN_PROGRESS' } })
  })
})
