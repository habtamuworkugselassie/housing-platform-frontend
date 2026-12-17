import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import SellerListingFormView from './SellerListingFormView.vue'
import { sellerApi, adminMarketApi } from '../api/market.api'

vi.mock('../api/market.api', async (orig) => {
  const actual = await orig<typeof import('../api/market.api')>()
  return { ...actual, sellerApi: { categories: vi.fn(), listings: vi.fn(), one: vi.fn(), create: vi.fn(), update: vi.fn(), publish: vi.fn(), pause: vi.fn(), archive: vi.fn(), bulkPrice: vi.fn(), addImages: vi.fn(), removeImage: vi.fn(), addDocuments: vi.fn(), removeDocument: vi.fn() }, adminMarketApi: { ...actual.adminMarketApi, categories: vi.fn(), create: vi.fn() } }
})

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })

const designTree = [{
  id: 'g2', parentId: null, slug: 'professional', nameEn: 'Professional services', nameAm: null, kind: 'SERVICE', allowedOrgTypes: ['CONSULTANT_ARCHITECT'], baseUnit: null, attributes: [], tenderable: true, sortOrder: 2, active: true, publishedCount: 0,
  children: [{ id: 'c2', parentId: 'g2', slug: 'services-architectural-design', nameEn: 'Architectural design', nameAm: null, kind: 'SERVICE', allowedOrgTypes: ['CONSULTANT_ARCHITECT'], baseUnit: 'project', tenderable: true, sortOrder: 1, active: true, publishedCount: 0, attributes: [] }]
}]

const tree = [{
  id: 'g1', parentId: null, slug: 'materials', nameEn: 'Construction materials', nameAm: null, kind: 'PRODUCT', allowedOrgTypes: ['SUPPLIER'], baseUnit: null, attributes: [], tenderable: false, sortOrder: 1, active: true, publishedCount: 0,
  children: [{ id: 'c1', parentId: 'g1', slug: 'materials-cement', nameEn: 'Cement', nameAm: null, kind: 'PRODUCT', allowedOrgTypes: ['SUPPLIER'], baseUnit: 'bag', tenderable: false, sortOrder: 1, active: true, publishedCount: 0,
    attributes: [{ key: 'grade', labelEn: 'Grade', type: 'ENUM', options: ['32.5N', '42.5N'], required: true, comparable: true, filterable: true }, { key: 'bagWeightKg', labelEn: 'Bag weight', type: 'NUMBER', unit: 'kg', required: false, comparable: true, filterable: true }] }]
}]

describe('SellerListingFormView', () => {
  beforeEach(() => {
    vi.mocked(sellerApi.categories).mockResolvedValue(tree as never)
    vi.mocked(sellerApi.create).mockResolvedValue({ id: 'new-1', status: 'PUBLISHED', images: [], attributes: {}, deliveryAreas: [] } as never)
  })

  it('builds the specification fields from the category schema and publishes', async () => {
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/workspace/marketplace/listings/:id', component: SellerListingFormView }, { path: '/:pathMatch(.*)*', component: { template: '<div />' } }] })
    await router.push('/workspace/marketplace/listings/new')
    const w = mount(SellerListingFormView, { global: { plugins: [createPinia(), i18n, router] } })
    await flushPromises()
    expect(w.find('[data-testid="attributes"]').exists()).toBe(false)
    await w.find('[data-testid="group"]').setValue('g1')
    await w.find('[data-testid="category"]').setValue('c1')
    await flushPromises()
    const attrs = w.find('[data-testid="attributes"]')
    expect(attrs.exists()).toBe(true)
    expect(attrs.text()).toContain('Grade')
    expect(attrs.text()).toContain('Bag weight (kg)')

    await w.find('[data-testid="title"]').setValue('Derba OPC 42.5N')
    await w.find('[data-testid="unit-price"]').setValue('1150')
    await attrs.find('select').setValue('42.5N')
    await attrs.find('input[type="number"]').setValue('50')
    await w.find('[data-testid="save-publish"]').trigger('click')
    await flushPromises()
    expect(sellerApi.create).toHaveBeenCalledWith(expect.objectContaining({
      categoryId: 'c1', title: 'Derba OPC 42.5N', priceModel: 'PER_UNIT', unitPrice: 1150, unit: 'bag', publish: true,
      attributes: expect.objectContaining({ grade: '42.5N', bagWeightKg: 50 })
    }))
    expect(w.find('[data-testid="notice"]').exists()).toBe(true)
  })

  it('shows professional details and drawings for a service and sends them', async () => {
    vi.mocked(sellerApi.categories).mockResolvedValue(designTree as never)
    vi.mocked(sellerApi.one).mockResolvedValue({
      id: 's1', status: 'DRAFT', categoryId: 'c2', title: 'Villa design package', priceModel: 'ON_REQUEST', images: [], attributes: {}, deliveryAreas: [],
      scopeOfWork: 'Concept to permit', deliverables: 'Plans and renders', professionalLicence: 'EAIA-1', yearsExperience: 9, portfolioUrl: 'https://studio.example',
      documents: [{ id: 'd1', url: '/api/v1/uploads/listings/s1/documents/a.dwg', fileName: 'ground-floor.dwg', caption: null, contentType: 'application/octet-stream', displayOrder: 0 }]
    } as never)
    vi.mocked(sellerApi.update).mockImplementation(async (_id, body) => ({ id: 's1', status: 'PENDING_REVIEW', images: [], documents: [], attributes: {}, deliveryAreas: [], ...body }) as never)
    vi.mocked(sellerApi.addDocuments).mockResolvedValue({ id: 's1', status: 'DRAFT', images: [], attributes: {}, deliveryAreas: [], documents: [{ id: 'd1', fileName: 'ground-floor.dwg', url: '/x' }, { id: 'd2', fileName: 'front.pdf', url: '/y' }] } as never)

    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/workspace/marketplace/listings/:id', component: SellerListingFormView }, { path: '/:pathMatch(.*)*', component: { template: '<div />' } }] })
    await router.push('/workspace/marketplace/listings/s1')
    const w = mount(SellerListingFormView, { global: { plugins: [createPinia(), i18n, router] } })
    await flushPromises()

    const pro = w.find('[data-testid="professional"]')
    expect(pro.exists()).toBe(true)
    expect((pro.find('[data-testid="scope"]').element as HTMLTextAreaElement).value).toBe('Concept to permit')
    expect(w.find('[data-testid="documents"]').text()).toContain('ground-floor.dwg')
    expect(w.find('[data-testid="documents"] input[type=file]').attributes('accept')).toContain('.dwg')

    await pro.find('[data-testid="deliverables"]').setValue('Plans, renders and BoQ')
    await w.find('[data-testid="save-publish"]').trigger('click')
    await flushPromises()
    expect(sellerApi.update).toHaveBeenCalledWith('s1', expect.objectContaining({ scopeOfWork: 'Concept to permit', deliverables: 'Plans, renders and BoQ', professionalLicence: 'EAIA-1', yearsExperience: 9, publish: true }))
    expect(w.find('[data-testid="notice"]').exists()).toBe(true)

    const file = new File([new Uint8Array([1])], 'front.pdf', { type: 'application/pdf' })
    const input = w.find('[data-testid="doc-input"]')
    Object.defineProperty(input.element, 'files', { value: [file] })
    await input.trigger('change')
    await flushPromises()
    expect(sellerApi.addDocuments).toHaveBeenCalledWith('s1', [file])
    expect(w.find('[data-testid="documents"]').text()).toContain('front.pdf')
  })

  it('in admin mode asks for the company and creates through the admin API', async () => {
    vi.mocked(adminMarketApi.categories).mockResolvedValue(tree as never)
    vi.mocked(adminMarketApi.create).mockResolvedValue({ id: 'a1', status: 'PUBLISHED', images: [], attributes: {}, deliveryAreas: [], seller: { name: 'Derba' } } as never)
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/admin/marketplace/listings/:id', component: SellerListingFormView, meta: { adminListing: true } }, { path: '/:pathMatch(.*)*', component: { template: '<div />' } }] })
    await router.push('/admin/marketplace/listings/new')
    const w = mount(SellerListingFormView, { global: { plugins: [createPinia(), i18n, router], stubs: { OrganizationLookup: { props: ['modelValue'], emits: ['update:modelValue', 'select'], template: '<button data-testid="pick-org" @click="$emit(\'update:modelValue\', \'org-9\'); $emit(\'select\', { id: \'org-9\', name: \'Derba\' })" />' } } } })
    await flushPromises()
    expect(adminMarketApi.categories).toHaveBeenCalled()
    expect(sellerApi.categories).not.toHaveBeenCalled()

    await w.find('[data-testid="group"]').setValue('g1')
    await w.find('[data-testid="category"]').setValue('c1')
    await w.find('[data-testid="title"]').setValue('Admin cement')
    await w.find('[data-testid="unit-price"]').setValue('1000')
    await w.find('[data-testid="save-publish"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="error"]').exists()).toBe(true)
    expect(adminMarketApi.create).not.toHaveBeenCalled()

    await w.find('[data-testid="pick-org"]').trigger('click')
    await w.find('[data-testid="save-publish"]').trigger('click')
    await flushPromises()
    expect(adminMarketApi.create).toHaveBeenCalledWith(expect.objectContaining({ organizationId: 'org-9', title: 'Admin cement', publish: true }))
    expect(sellerApi.create).not.toHaveBeenCalled()
  })
})
