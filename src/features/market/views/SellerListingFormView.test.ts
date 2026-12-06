import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import SellerListingFormView from './SellerListingFormView.vue'
import { sellerApi } from '../api/market.api'

vi.mock('../api/market.api', async (orig) => {
  const actual = await orig<typeof import('../api/market.api')>()
  return { ...actual, sellerApi: { categories: vi.fn(), listings: vi.fn(), one: vi.fn(), create: vi.fn(), update: vi.fn(), publish: vi.fn(), pause: vi.fn(), archive: vi.fn(), bulkPrice: vi.fn(), addImages: vi.fn(), removeImage: vi.fn() } }
})

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })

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
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/seller/listings/:id', component: SellerListingFormView }, { path: '/:pathMatch(.*)*', component: { template: '<div />' } }] })
    await router.push('/seller/listings/new')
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
})
