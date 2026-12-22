import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createRouter, createMemoryHistory } from 'vue-router'
import BuildingsView from './BuildingsView.vue'
import api from '@/shared/api/client'

vi.mock('@/shared/api/client', () => ({ default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() }, thumbUrl: (u: string) => u, mediaUrl: (u: string) => u }))
vi.mock('@/features/workspace/components/WorkspaceLayout.vue', () => ({ default: { template: '<div><slot /></div>' } }))
vi.mock('@/features/auth', () => ({ useAuthStore: () => ({ isAuthenticated: true, hasRole: () => true }) }))
vi.mock('@/shared/components', () => ({ OsmMapPicker: { template: '<div />' }, VerifiedBadge: { template: '<span />' } }))
vi.mock('@/features/property/components/PropertyTourEditor.vue', () => ({ default: { template: '<div />' } }))
// The photo editor is replaced by a button that reports the photos the server would return.
vi.mock('@/features/property/components/BuildingMediaEditor.vue', () => ({
  default: { emits: ['update:modelValue'], template: `<button type="button" data-testid="add-photo" @click="$emit('update:modelValue', [{ id: 'm1', imageUrl: '/api/v1/uploads/b1.jpg' }])" />` }
}))

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', missingWarn: false, fallbackWarn: false, messages: { en: {} } })
const building = { id: 'b1', name: 'Ayat Tower', address: 'Ayat', city: 'Addis Ababa', country: 'Ethiopia', status: 'PLANNED', totalUnits: 40, totalFloors: 10 }

describe('BuildingsView', () => {
  it('shows in the list the photo added to a building right after creating it', async () => {
    let created = false
    vi.mocked(api.get).mockImplementation(async (url: string) => {
      if (url === '/real-estate-agents/me') return { data: { organizationId: 'o1' } }
      if (url === '/organizations/o1') return { data: { id: 'o1' } }
      return { data: created ? [{ ...building }] : [] }
    })
    vi.mocked(api.post).mockImplementation(async () => {
      created = true
      return { data: { ...building } }
    })
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:p(.*)*', component: { template: '<div />' } }] })
    const w = mount(BuildingsView, { global: { plugins: [i18n, router], mocks: { $tr: (s: string) => s } } })
    await flushPromises()
    await w.find('button.bg-primary-600').trigger('click')
    await w.find('form').trigger('submit')
    await flushPromises()
    // Still in the pop-up, now editing the new building; its row is in the list behind, without a picture.
    expect(w.find('img[alt="Ayat Tower"]').exists()).toBe(false)
    await w.find('[data-testid="add-photo"]').trigger('click')
    await flushPromises()
    expect(w.find('img[alt="Ayat Tower"]').attributes('src')).toBe('/api/v1/uploads/b1.jpg')
  })
})
