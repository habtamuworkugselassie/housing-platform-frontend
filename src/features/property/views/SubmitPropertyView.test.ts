import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'
import SubmitPropertyView from './SubmitPropertyView.vue'
import api from '@/shared/api/client'

const push = vi.fn()
vi.mock('vue-router', () => ({ useRouter: () => ({ push }), useRoute: () => ({ query: {}, params: {} }) }))
vi.mock('@/shared/api/client', () => ({ default: { get: vi.fn(), post: vi.fn() }, sanitizeProfileImageUrl: (u: string) => u, mediaUrl: (u: string) => u }))
vi.mock('@/features/workspace/components/WorkspaceLayout.vue', () => ({ default: { template: '<div><slot /></div>' } }))
vi.mock('@/shared/components', () => ({ OsmMapPicker: { template: '<div />' } }))
vi.mock('@/features/property/components/PropertyTourEditor.vue', () => ({
  default: { props: ['propertyId'], template: '<div data-testid="tour-editor">{{ propertyId }}</div>' }
}))

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', missingWarn: false, fallbackWarn: false, messages: { en: {} } })

describe('SubmitPropertyView', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    push.mockReset()
    vi.mocked(api.get).mockImplementation(async (url: string) => {
      if (url === '/real-estate-agents/me') return { data: { id: 'a1', organizationId: 'o1' } } as never
      return { data: [] } as never
    })
    vi.mocked(api.post).mockResolvedValue({ data: { id: 'p-new' } } as never)
  })

  it('after submitting offers the 360° tour of the new property, then goes back to the workspace', async () => {
    const w = mount(SubmitPropertyView, { props: { modal: true }, global: { plugins: [i18n] } })
    await flushPromises()
    await w.find('form').trigger('submit')
    await flushPromises()
    expect(api.post).toHaveBeenCalledWith('/properties', expect.anything())
    expect(w.find('[data-testid="submit-property-done"]').exists()).toBe(true)
    expect(w.find('[data-testid="tour-editor"]').text()).toBe('p-new')
    expect(w.find('form').exists()).toBe(false)
    // No jump to the public list: the reader stays for the tour.
    expect(push).not.toHaveBeenCalled()
    await w.find('[data-testid="submit-property-finish"]').trigger('click')
    expect(push).toHaveBeenCalledWith('/workspace/properties')
  })

  it('a shop has no bedroom, bathroom or furnished fields, and none are sent', async () => {
    const w = mount(SubmitPropertyView, { props: { modal: true }, global: { plugins: [i18n] } })
    await flushPromises()
    expect(w.find('#bedrooms').exists()).toBe(true)
    const type = w.find('select')
    expect(type.findAll('option').map((o) => o.attributes('value'))).toContain('SHOP')
    await type.setValue('SHOP')
    expect(w.find('#bedrooms').exists()).toBe(false)
    expect(w.find('#bathrooms').exists()).toBe(false)
    expect(w.find('#isFullyFurnished').exists()).toBe(false)
    await w.find('form').trigger('submit')
    await flushPromises()
    const sent = vi.mocked(api.post).mock.calls.find((c) => c[0] === '/properties')![1] as Record<string, unknown>
    expect(sent.type).toBe('SHOP')
    expect(sent.bedrooms).toBeNull()
    expect(sent.bathrooms).toBeNull()
    expect(sent.isFullyFurnished).toBe(false)
  })
})
