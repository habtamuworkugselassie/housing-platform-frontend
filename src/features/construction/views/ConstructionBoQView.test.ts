import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import ConstructionBoQView from './ConstructionBoQView.vue'
import { boqApi, constructionApi } from '../api/construction.api'
import { marketApi, orderApi } from '@/features/market/api/market.api'
import { pendingJoinRequest } from '@/features/workspace/pendingMembership'

vi.mock('../api/construction.api', async (orig) => {
  const actual = await orig<typeof import('../api/construction.api')>()
  return {
    ...actual,
    boqApi: { list: vi.fn(), one: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn() },
    constructionApi: { ...actual.constructionApi, getProjectById: vi.fn() }
  }
})
vi.mock('@/features/market/api/market.api', async (orig) => {
  const actual = await orig<typeof import('@/features/market/api/market.api')>()
  return { ...actual, marketApi: { ...actual.marketApi, categories: vi.fn(), search: vi.fn() }, orderApi: { ...actual.orderApi, fromBoq: vi.fn() } }
})

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en: { boq: { nowPrice: 'Now {price}', driftTotal: '{direction} by {amount}', up: 'up', down: 'down' } } }, missingWarn: false, fallbackWarn: false })

const cement = {
  id: 'l1', slug: 'derba-opc', kind: 'PRODUCT', categoryId: 'c1', categorySlug: 'materials-cement', categoryNameEn: 'Cement', categoryNameAm: null, baseUnit: 'bag',
  title: 'Derba OPC 42.5N', priceModel: 'PER_UNIT', unitPrice: 1000, priceFrom: null, priceTo: null, currency: 'ETB', unit: 'bag', vatInclusive: false, images: [],
  seller: { id: 'o1', name: 'Derba Distributors', verified: true }
}

async function mountView() {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/workspace/construction/projects/:id/boq', component: ConstructionBoQView }, { path: '/:pathMatch(.*)*', component: { template: '<div />' } }] })
  await router.push('/workspace/construction/projects/p1/boq')
  const w = mount(ConstructionBoQView, { global: { plugins: [createPinia(), i18n, router], stubs: { RouterLink: { props: ['to'], template: '<a><slot /></a>' } } } })
  await flushPromises()
  return w
}

describe('ConstructionBoQView', () => {
  beforeEach(() => {
    vi.mocked(constructionApi.getProjectById).mockResolvedValue({ id: 'p1', name: 'Ayat Phase 3', currency: 'ETB' } as never)
    vi.mocked(marketApi.categories).mockResolvedValue([{ id: 'g1', kind: 'PRODUCT', nameEn: 'Materials', children: [{ id: 'c1', slug: 'materials-cement', nameEn: 'Cement', attributes: [] }] }] as never)
    vi.mocked(marketApi.search).mockResolvedValue({ content: [cement], totalElements: 1, totalPages: 1, number: 0, size: 30 } as never)
    vi.mocked(boqApi.list).mockResolvedValue([])
    vi.mocked(boqApi.create).mockResolvedValue({ id: 'b1' } as never)
  })

  it('prices a line from the catalogue with the VAT-inclusive unit price and saves the link', async () => {
    const w = await mountView()
    expect(w.find('[data-testid="boq-empty"]').exists()).toBe(true)

    await w.find('[data-testid="new-boq"]').trigger('click')
    await w.find('[data-testid="boq-name"]').setValue('Block C structure')
    await w.find('[data-testid="pick-0"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="catalogue-picker"]').exists()).toBe(true)
    expect(marketApi.search).toHaveBeenCalledWith(expect.objectContaining({ kind: 'PRODUCT' }))

    await w.find('[data-testid="pick-derba-opc"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="catalogue-picker"]').exists()).toBe(false)
    expect((w.find('[data-testid="name-0"]').element as HTMLInputElement).value).toBe('Derba OPC 42.5N')
    expect((w.find('[data-testid="unit-0"]').element as HTMLInputElement).value).toBe('bag')
    expect((w.find('[data-testid="price-0"]').element as HTMLInputElement).value).toBe('1150')

    await w.find('[data-testid="qty-0"]').setValue('400')
    expect(w.find('[data-testid="grand-total"]').text()).toContain('460,000')

    await w.find('[data-testid="boq-editor"]').trigger('submit')
    await flushPromises()
    expect(boqApi.create).toHaveBeenCalledWith(expect.objectContaining({
      name: 'Block C structure', projectId: 'p1',
      items: [expect.objectContaining({ listingId: 'l1', categoryId: 'c1', itemName: 'Derba OPC 42.5N', unit: 'bag', quantity: 400, unitPrice: 1150 })]
    }))
    expect(w.find('[data-testid="notice"]').exists()).toBe(true)
  })

  it('shows today\'s catalogue price beside a line that was priced earlier', async () => {
    vi.mocked(boqApi.list).mockResolvedValue([{
      id: 'b1', name: 'Block C structure', status: 'DRAFT', totalEstimatedCost: 460000,
      items: [{ id: 'i1', itemName: 'Derba OPC 42.5N', unit: 'bag', quantity: 400, unitPrice: 1150, totalPrice: 460000, listingId: 'l1', listingSlug: 'derba-opc', listingTitle: 'Derba OPC 42.5N', sellerName: 'Derba Distributors', currentUnitPrice: 1380, listingAvailable: true }]
    }] as never)
    const w = await mountView()
    expect(w.find('[data-testid="bill-drift"]').text()).toContain('up by ETB 92,000')

    await w.find('[data-testid="edit-b1"]').trigger('click')
    expect(w.find('[data-testid="drift-0"]').text()).toBe('Now ETB 1,380')
  })

  it('orders linked lines from their suppliers, one order per supplier, within what is left', async () => {
    const line = (id: string, name: string, seller: string, qty: number, ordered: number) => ({ id, itemName: name, unit: 'bag', quantity: qty, unitPrice: 1000, totalPrice: qty * 1000, listingId: 'l-' + id, listingAvailable: true, sellerName: seller, currentUnitPrice: 1150, orderedQuantity: ordered, deliveredQuantity: 0 })
    vi.mocked(boqApi.list).mockResolvedValue([{ id: 'b1', name: 'Block C', status: 'DRAFT', totalEstimatedCost: 1, items: [line('i1', 'Cement', 'Derba', 400, 100), line('i2', 'Rebar', 'Habesha Steel', 50, 50), line('i3', 'Sand', 'Habesha Steel', 20, 0)] }] as never)
    vi.mocked(orderApi.fromBoq).mockResolvedValue({ orders: [{}, {}], total: 1 } as never)
    const w = await mountView()

    await w.find('[data-testid="order-b1"]').trigger('click')
    expect(w.find('[data-testid="boq-order-sheet"]').exists()).toBe(true)
    // fully ordered Rebar is not offered; the other two lines default to what is left
    expect(w.find('[data-testid="on-i2"]').exists()).toBe(false)
    expect((w.find('[data-testid="qty-i1"]').element as HTMLInputElement).value).toBe('300')
    expect(w.find('[data-testid="order-total"]').text()).toContain('368,000')

    await w.find('[data-testid="qty-i1"]').setValue('100')
    await w.find('[data-testid="place-orders"]').trigger('click')
    await flushPromises()
    expect(orderApi.fromBoq).toHaveBeenCalledWith(expect.objectContaining({ boqId: 'b1', paymentMethod: 'ON_DELIVERY', lines: [{ boqItemId: 'i1', quantity: 100 }, { boqItemId: 'i3', quantity: 20 }] }))
    expect(w.find('[data-testid="boq-order-sheet"]').exists()).toBe(false)
  })

  it('shows the bills but no control that changes them while the join request waits for approval', async () => {
    vi.mocked(boqApi.list).mockResolvedValue([{ id: 'b1', name: 'Block C', status: 'DRAFT', totalEstimatedCost: 1000, items: [{ id: 'i1', itemName: 'Cement', unit: 'bag', quantity: 1, unitPrice: 1000, totalPrice: 1000, listingId: 'l1', listingAvailable: true, sellerName: 'Derba', orderedQuantity: 0, deliveredQuantity: 0 }] }] as never)
    pendingJoinRequest.value = { id: 'j1', status: 'PENDING', organizationName: 'X' } as never
    try {
      const w = await mountView()
      expect(w.find('[data-testid="bill-b1"]').text()).toContain('Block C')
      for (const id of ['new-boq', 'order-b1', 'edit-b1']) expect(w.find(`[data-testid="${id}"]`).exists()).toBe(false)
      expect(w.find('[data-testid="bill-b1"]').find('.btn-danger').exists()).toBe(false)
    } finally {
      pendingJoinRequest.value = null
    }
  })
})
