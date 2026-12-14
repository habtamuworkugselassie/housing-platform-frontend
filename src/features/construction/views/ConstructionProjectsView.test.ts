import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import ConstructionProjectsView from './ConstructionProjectsView.vue'
import api from '@/shared/api/client'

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
})
