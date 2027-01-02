import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import ConstructionBoQView from './ConstructionBoQView.vue'
import { boqApi, constructionApi, projectWorkApi } from '../api/construction.api'
import { marketApi, orderApi } from '@/features/market/api/market.api'
import { pendingJoinRequest } from '@/features/workspace/pendingMembership'

vi.mock('../api/construction.api', async (orig) => {
  const actual = await orig<typeof import('../api/construction.api')>()
  return {
    ...actual,
    boqApi: { list: vi.fn(), one: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn(), approve: vi.fn(), approvalPreview: vi.fn() },
    constructionApi: { ...actual.constructionApi, getProjectById: vi.fn() },
    projectWorkApi: { ...actual.projectWorkApi, choices: vi.fn(), documents: vi.fn() }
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
    vi.mocked(constructionApi.getProjectById).mockResolvedValue({ id: 'p1', name: 'Ayat Phase 3', currency: 'ETB', phases: [{ id: 'ph1', name: 'Foundation' }] } as never)
    vi.mocked(projectWorkApi.choices).mockResolvedValue({ boqItemKinds: ['MEASURED', 'PROVISIONAL_SUM'], boqCostKinds: ['MATERIAL', 'LABOUR'], designDocumentTypes: ['PLAN', 'DRAWING', 'MODEL'] } as never)
    vi.mocked(projectWorkApi.documents).mockResolvedValue([
      { id: 'd1', name: 'Ground floor plan', documentType: 'DRAWING', versionNumber: 2, latest: true, fileName: 'ground.dwg' },
      { id: 'd2', name: 'Permit', documentType: 'PERMIT', versionNumber: 1, latest: true, fileName: 'permit.pdf' }
    ] as never)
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

  it('writes a line in a section and phase, priced from its cost parts, with overhead on top', async () => {
    const w = await mountView()
    await w.find('[data-testid="new-boq"]').trigger('click')
    await w.find('[data-testid="boq-name"]').setValue('Block C')
    await w.find('[data-testid="overhead"]').setValue('10')
    await w.find('[data-testid="name-0"]').setValue('Footing concrete')
    await w.find('[data-testid="qty-0"]').setValue('10')
    await w.find('[data-testid="unit-0"]').setValue('m3')
    const details = w.find('[data-testid="line-details-0"]')
    await details.find('[data-testid="section-0"]').setValue('Substructure')
    await details.find('[data-testid="phase-0"]').setValue('ph1')
    await details.find('[data-testid="breakdown-toggle-0"]').trigger('click')
    await details.find('[data-testid="part-add-0"]').trigger('click')
    await details.find('[data-testid="part-desc-0-0"]').setValue('Cement')
    await details.find('[data-testid="part-qty-0-0"]').setValue('7')
    await details.find('[data-testid="part-rate-0-0"]').setValue('1000')
    // 7 x 1000 a unit, 10 units, plus 10% overhead.
    expect(w.find('[data-testid="grand-total"]').text()).toContain('77,000')

    await w.find('[data-testid="boq-editor"]').trigger('submit')
    await flushPromises()
    expect(boqApi.create).toHaveBeenCalledWith(expect.objectContaining({
      overheadPercent: 10,
      items: [expect.objectContaining({ section: 'Substructure', phaseId: 'ph1', kind: 'MEASURED', unitPrice: null, components: [expect.objectContaining({ kind: 'MATERIAL', description: 'Cement', quantityPerUnit: 7, rate: 1000 })] })]
    }))
  })

  it('offers Approve when the server says so, shows its summary, and keeps an approved bill from being edited', async () => {
    const summary = { measured: 75000, provisionalSums: 0, primeCost: 0, daywork: 0, lines: 75000, overhead: 7500, profit: 0, contingency: 0, total: 82500, bySection: [], byPhase: [{ key: 'ph1', label: 'Foundation', amount: 75000 }], byCost: [{ key: 'MATERIAL', label: null, amount: 70000 }] }
    const draft = { id: 'b1', name: 'Block C', status: 'DRAFT', canApprove: true, overheadPercent: 10, totalEstimatedCost: 82500, summary, items: [{ id: 'i1', itemNumber: '1.01', section: 'Substructure', itemName: 'Footing concrete', unit: 'm3', quantity: 10, unitPrice: 7500, totalPrice: 75000, phaseName: 'Foundation', components: [] }] }
    vi.mocked(boqApi.list).mockResolvedValueOnce([draft] as never).mockResolvedValueOnce([{ ...draft, status: 'APPROVED', canApprove: false, approvedAt: '2027-01-02T08:00:00Z' }] as never)
    vi.mocked(boqApi.approve).mockResolvedValue({} as never)
    vi.mocked(boqApi.approvalPreview).mockResolvedValue({ phases: [{ phaseId: 'ph1', phaseName: 'Foundation', currentBudget: 5, newBudget: 82500 }], replaces: null, replacesName: null, unallocated: 0 } as never)
    const dialogs = await import('@/shared/dialogs')
    const confirmSpy = vi.spyOn(dialogs, 'confirmDialog').mockResolvedValue(true)
    const w = await mountView()
    expect(w.find('[data-testid="bill-b1"]').text()).toContain('82,500')

    await w.find('[data-testid="approve-b1"]').trigger('click')
    await flushPromises()
    // The question names what each phase's budget becomes.
    expect(confirmSpy.mock.calls[0][0]).toContain('Foundation')
    expect(confirmSpy.mock.calls[0][0]).toContain('82,500')
    expect(boqApi.approve).toHaveBeenCalledWith('b1', undefined)
    expect(w.find('[data-testid="approve-b1"]').exists()).toBe(false)
    expect(w.find('[data-testid="edit-b1"]').exists()).toBe(false)
    confirmSpy.mockRestore()
  })

  it('offers only the project\'s designs, saves the one chosen, and warns when a newer version came after', async () => {
    const w = await mountView()
    await w.find('[data-testid="new-boq"]').trigger('click')
    const options = w.find('[data-testid="boq-design"]').findAll('option').map((o) => o.text())
    expect(options).toEqual(['—', 'Ground floor plan (version 2)'])
    await w.find('[data-testid="boq-name"]').setValue('Block C')
    await w.find('[data-testid="boq-design"]').setValue('d1')
    await w.find('[data-testid="name-0"]').setValue('Excavation')
    await w.find('[data-testid="qty-0"]').setValue('1')
    await w.find('[data-testid="unit-0"]').setValue('m3')
    await w.find('[data-testid="price-0"]').setValue('50')
    await w.find('[data-testid="boq-editor"]').trigger('submit')
    await flushPromises()
    expect(boqApi.create).toHaveBeenCalledWith(expect.objectContaining({ designDocumentId: 'd1' }))

    vi.mocked(boqApi.list).mockResolvedValue([{ id: 'b1', name: 'Block C', status: 'DRAFT', totalEstimatedCost: 50, items: [], designDocumentId: 'd0', designDocumentName: 'Ground floor plan', designDocumentVersion: 1, designDocumentLatest: false }] as never)
    const again = await mountView()
    expect(again.find('[data-testid="design-b1"]').text()).toBe('Measured from Ground floor plan (version 1)')
    expect(again.find('[data-testid="design-newer-b1"]').exists()).toBe(true)
  })

  it('shows the server\'s refusal of an approval', async () => {
    vi.mocked(boqApi.list).mockResolvedValue([{ id: 'b1', name: 'Block C', status: 'DRAFT', canApprove: true, version: 3, totalEstimatedCost: 1, items: [] }] as never)
    vi.mocked(boqApi.approvalPreview).mockResolvedValue({ phases: [], replaces: null, replacesName: null, unallocated: 0 } as never)
    vi.mocked(boqApi.approve).mockRejectedValueOnce({ response: { data: { message: 'Someone who did not prepare or change this bill of quantities must approve it' } } })
    const dialogs = await import('@/shared/dialogs')
    const confirmSpy = vi.spyOn(dialogs, 'confirmDialog').mockResolvedValue(true)
    const w = await mountView()
    await w.find('[data-testid="approve-b1"]').trigger('click')
    await flushPromises()
    expect(boqApi.approve).toHaveBeenCalledWith('b1', 3)
    expect(w.find('[data-testid="error"]').text()).toContain('did not prepare')
    confirmSpy.mockRestore()
  })

  it('tells the one who cannot approve a draft why there is no Approve, and shows who prepared it', async () => {
    vi.mocked(boqApi.list).mockResolvedValue([{ id: 'b1', name: 'Block C', status: 'DRAFT', canApprove: false, preparedByName: 'Abebe Tesfaye', totalEstimatedCost: 1, items: [] }] as never)
    const w = await mountView()
    expect(w.find('[data-testid="approve-b1"]').exists()).toBe(false)
    expect(w.find('[data-testid="waiting-b1"]').exists()).toBe(true)
    expect(w.find('[data-testid="bill-b1"]').text()).toContain('Prepared by Abebe Tesfaye')
  })

  it('sends a saved line back with its id and cost parts when the bill is edited', async () => {
    const line = { id: 'i1', itemName: 'Footing', unit: 'm3', quantity: 10, unitPrice: 7000, totalPrice: 70000, section: 'Substructure', kind: 'MEASURED', components: [{ kind: 'MATERIAL', description: 'Cement', quantityPerUnit: 7, unit: 'bag', rate: 1000 }] }
    vi.mocked(boqApi.list).mockResolvedValue([{ id: 'b1', name: 'Block C', status: 'DRAFT', canApprove: false, totalEstimatedCost: 70000, items: [line] }] as never)
    vi.mocked(boqApi.update).mockResolvedValue({} as never)
    const w = await mountView()
    await w.find('[data-testid="edit-b1"]').trigger('click')
    await w.find('[data-testid="boq-editor"]').trigger('submit')
    await flushPromises()
    expect(boqApi.update).toHaveBeenCalledWith('b1', expect.objectContaining({
      items: [expect.objectContaining({ id: 'i1', unitPrice: null, components: [expect.objectContaining({ kind: 'MATERIAL', description: 'Cement', quantityPerUnit: 7, unit: 'bag', rate: 1000 })] })]
    }))
  })

  it('shows each section with its subtotal and each saved line with the server\'s total', async () => {
    const summary = { measured: 0, provisionalSums: 0, primeCost: 0, daywork: 0, lines: 0, overhead: 0, profit: 0, contingency: 0, total: 0, bySection: [{ key: 'Substructure', label: 'Substructure', amount: 70000.01 }], byPhase: [], byCost: [] }
    vi.mocked(boqApi.list).mockResolvedValue([{ id: 'b1', name: 'Block C', status: 'DRAFT', canApprove: false, totalEstimatedCost: 1, summary, items: [{ id: 'i1', itemNumber: '1.01', itemName: 'Odd', unit: 'm3', quantity: 3, unitPrice: 23333.34, totalPrice: 70000.01, section: 'Substructure', components: [] }] }] as never)
    const w = await mountView()
    await w.find('[data-testid="toggle-b1"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="section-total-b1-Substructure"]').text()).toContain('70,000.01')
    // The line's total is the server's, not 3 × 23,333.34 worked out again.
    expect(w.find('[data-testid="progress-b1"]').text()).toContain('= ETB 70,000.01')
  })
})
