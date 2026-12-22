import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import MaterialInventoryView from './MaterialInventoryView.vue'
import api from '@/shared/api/client'

vi.mock('@/shared/api/client', () => ({ default: { get: vi.fn(), post: vi.fn(), put: vi.fn() }, mediaUrl: (u: string) => u }))
vi.mock('@/features/workspace/components/WorkspaceLayout.vue', () => ({ default: { template: '<div><slot /></div>' } }))
vi.mock('@/features/workspace/components/WorkspaceNav.vue', () => ({ default: { template: '<div />' } }))

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })

describe('MaterialInventoryView', () => {
  beforeEach(() => {
    vi.mocked(api.get).mockImplementation(async (url: string) => {
      if (url === '/construction-projects') return { data: { content: [{ id: 'p1', name: 'CMC Block A' }] } }
      if (url === '/materials') return { data: { content: [{ id: 'm1', name: 'Derba OPC', category: 'Cement', unit: 'bag', unitPrice: 1150 }] } }
      if (url === '/material-inventory/project/p1') return { data: [] }
      return { data: [] }
    })
    vi.mocked(api.post).mockResolvedValue({ data: {} } as never)
  })

  it('adds stock with the fields the server takes: a material of the catalogue, a store, a quantity and a unit', async () => {
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:pathMatch(.*)*', component: MaterialInventoryView }] })
    await router.push('/workspace/construction/inventory')
    const pinia = createPinia()
    const { useAuthStore } = await import('@/features/auth')
    const auth = useAuthStore(pinia) as any
    auth.user = { id: 'u1', roles: ['REALTOR'] }
    const w = mount(MaterialInventoryView, { global: { plugins: [pinia, i18n, router], mocks: { $tr: (s: string) => s } } })
    await flushPromises()

    const add = w.findAll('button').find((b) => b.text().includes('construction.addInventory'))
    expect(add, 'the Add inventory button').toBeTruthy()
    await add!.trigger('click')
    await w.get('[data-testid="inventory-material"]').setValue('m1')
    // The unit comes with the material.
    expect((w.get('[data-testid="inventory-unit"]').element as HTMLInputElement).value).toBe('bag')
    await w.get('[data-testid="inventory-project"]').setValue('p1')
    await w.get('[data-testid="inventory-quantity"]').setValue('200')
    await w.get('[data-testid="inventory-location"]').setValue('Site store')
    await w.get('form').trigger('submit')
    await flushPromises()

    expect(api.post).toHaveBeenCalledWith('/material-inventory', { materialId: 'm1', projectId: 'p1', warehouseLocation: 'Site store', quantity: 200, unit: 'bag', unitCost: 1150, minimumStockLevel: null, notes: null })
  })
})
