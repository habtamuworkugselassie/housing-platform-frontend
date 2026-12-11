import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'
import MaterialUsageView from './MaterialUsageView.vue'
import api from '@/shared/api/client'

vi.mock('@/shared/api/client', () => ({ default: { get: vi.fn(), post: vi.fn() }, sanitizeProfileImageUrl: (u: string) => u, mediaUrl: (u: string) => u }))
vi.mock('@/features/workspace/components/WorkspaceLayout.vue', () => ({ default: { template: '<div><slot /></div>' } }))
vi.mock('@/features/auth', () => ({ useAuthStore: () => ({ hasRole: () => true, user: { organizationId: 'o1' } }) }))

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', missingWarn: false, fallbackWarn: false, messages: { en: {} } })
const get = vi.mocked(api.get)
const post = vi.mocked(api.post)

describe('MaterialUsageView', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    get.mockReset()
    post.mockReset()
    get.mockImplementation(async (url: string) => {
      if (url === '/construction-projects') return { data: { content: [{ id: 'p1', name: 'Ayat Phase 3' }] } } as never
      if (url === '/material-usage/project/p1/all') return { data: [{ id: 'u1', projectId: 'p1', materialName: 'Crushed stone', quantity: 10, unit: 'm3', unitCost: 1650, totalCost: 16500, usageDate: '2026-12-01', type: 'CONSTRUCTION' }] } as never
      if (url === '/material-inventory/project/p1') return { data: [{ id: 'i1', materialId: 'm1', materialName: 'Crushed stone', availableQuantity: 50, unit: 'm3', unitCost: 1650 }, { id: 'i2', materialId: 'm2', materialName: 'Sand', availableQuantity: 0, unit: 'm3' }] } as never
      if (url === '/construction-projects/p1') return { data: { phases: [] } } as never
      return { data: [] } as never
    })
  })

  it('lists usage gathered per project instead of calling a list endpoint that does not exist', async () => {
    const w = mount(MaterialUsageView, { global: { plugins: [i18n] } })
    await flushPromises()
    expect(get).toHaveBeenCalledWith('/material-usage/project/p1/all')
    expect(get).not.toHaveBeenCalledWith('/material-usage', expect.anything())
    expect(w.text()).toContain('Crushed stone')
    expect(w.text()).toContain('Ayat Phase 3')
  })

  it('records usage against a stock line of the project and posts what the API takes', async () => {
    post.mockResolvedValue({ data: {} } as never)
    const w = mount(MaterialUsageView, { global: { plugins: [i18n] } })
    await flushPromises()
    await w.find('button.bg-primary-600').trigger('click')
    await w.find('form select').setValue('p1')
    await flushPromises()
    const stock = w.find('[data-testid="usage-inventory"]')
    // stock with nothing available is not offered
    expect(stock.findAll('option').length).toBe(2)
    await stock.setValue('i1')
    await w.find('input[type="number"]').setValue(12)
    await w.find('form').trigger('submit.prevent')
    await flushPromises()
    expect(post).toHaveBeenCalledWith('/material-usage', expect.objectContaining({ projectId: 'p1', materialId: 'm1', inventoryId: 'i1', quantity: 12, type: 'CONSTRUCTION', unit: 'm3' }))
  })
})
