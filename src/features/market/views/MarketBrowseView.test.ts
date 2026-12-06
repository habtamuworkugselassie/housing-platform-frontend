import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import MarketBrowseView from './MarketBrowseView.vue'
import { marketApi } from '../api/market.api'

vi.mock('../api/market.api', async (orig) => {
  const actual = await orig<typeof import('../api/market.api')>()
  return { ...actual, marketApi: { categories: vi.fn(), search: vi.fn(), summary: vi.fn(), detail: vi.fn(), priceHistory: vi.fn(), compare: vi.fn(), byOrganization: vi.fn() } }
})
vi.mock('@/shared/composables/useDynamicSeo', () => ({ useDynamicSeo: () => {} }))

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })

const cement = {
  id: 'cat-cement', parentId: 'g1', slug: 'materials-cement', nameEn: 'Cement', nameAm: null, kind: 'PRODUCT', allowedOrgTypes: ['SUPPLIER'], baseUnit: 'bag', tenderable: false, sortOrder: 1, active: true, publishedCount: 2, children: [],
  attributes: [
    { key: 'grade', labelEn: 'Grade', type: 'ENUM', options: ['32.5N', '42.5N'], required: false, comparable: true, filterable: true },
    { key: 'bagWeightKg', labelEn: 'Bag weight', type: 'NUMBER', unit: 'kg', required: false, comparable: true, filterable: true }
  ]
}
const group = { id: 'g1', parentId: null, slug: 'materials', nameEn: 'Construction materials', nameAm: null, kind: 'PRODUCT', allowedOrgTypes: ['SUPPLIER'], baseUnit: null, attributes: [], tenderable: false, sortOrder: 1, active: true, publishedCount: 2, children: [cement] }

const listing = (o: Record<string, unknown> = {}) => ({
  id: 'l1', slug: 'derba-opc', kind: 'PRODUCT', categoryId: 'cat-cement', categorySlug: 'materials-cement', categoryNameEn: 'Cement', categoryNameAm: null, baseUnit: 'bag',
  title: 'Derba OPC 42.5N', descriptionEn: '', descriptionAm: null, priceModel: 'PER_UNIT', unitPrice: 1150, priceFrom: null, priceTo: null, currency: 'ETB', unit: 'bag', vatInclusive: true,
  minOrderQty: null, stockQty: 500, leadTimeDays: 3, deliveryAreas: ['Addis Ababa'], serviceArea: null, brand: 'Derba', status: 'PUBLISHED', featured: false, sample: false,
  viewCount: 10, enquiryCount: 1, ratingAvg: null, ratingCount: 0, attributes: { grade: '42.5N', bagWeightKg: 50 }, images: [],
  seller: { id: 'o1', name: 'Derba Distributors', type: 'SUPPLIER', city: 'Addis Ababa', logoUrl: null, verified: true, verificationLevel: 'FULL', sample: false, averageRating: null, reviewCount: 0 },
  publishedAt: '2026-12-01T00:00:00', createdAt: '2026-12-01T00:00:00', updatedAt: '2026-12-01T00:00:00', ...o
})

function makeRouter() {
  return createRouter({ history: createMemoryHistory(), routes: [{ path: '/marketplace/products', component: MarketBrowseView }, { path: '/:pathMatch(.*)*', component: { template: '<div />' } }] })
}

describe('MarketBrowseView', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.mocked(marketApi.categories).mockResolvedValue([group] as never)
    vi.mocked(marketApi.search).mockResolvedValue({ content: [listing(), listing({ id: 'l2', slug: 'dangote', title: 'Dangote PPC', unitPrice: 1000, attributes: { grade: '32.5N', bagWeightKg: 50 } })], totalElements: 2, totalPages: 1, number: 0, size: 24 } as never)
  })

  it('renders the category tree and listings, filters by facet and syncs the URL', async () => {
    const router = makeRouter()
    await router.push('/marketplace/products?category=materials-cement')
    const w = mount(MarketBrowseView, { props: { kind: 'PRODUCT' }, global: { plugins: [createPinia(), i18n, router] } })
    await flushPromises()
    expect(w.find('[data-testid="category-tree"]').text()).toContain('Cement')
    expect(w.findAll('[data-testid="listing-grid"] article')).toHaveLength(2)
    expect(w.find('[data-testid="result-count"]').exists()).toBe(true)
    expect(marketApi.search).toHaveBeenLastCalledWith(expect.objectContaining({ kind: 'PRODUCT', category: 'materials-cement' }))

    const facets = w.find('[data-testid="facets"]')
    expect(facets.exists()).toBe(true)
    await facets.find('select').setValue('42.5N')
    await flushPromises()
    expect(marketApi.search).toHaveBeenLastCalledWith(expect.objectContaining({ attrs: expect.objectContaining({ grade: '42.5N' }) }))
    expect(router.currentRoute.value.query['attr.grade']).toBe('42.5N')
  })

  it('adds listings to the compare tray and shows the tray', async () => {
    const router = makeRouter()
    await router.push('/marketplace/products')
    const w = mount(MarketBrowseView, { props: { kind: 'PRODUCT' }, global: { plugins: [createPinia(), i18n, router] } })
    await flushPromises()
    expect(w.find('[data-testid="compare-tray"]').exists()).toBe(false)
    await w.find('[data-testid="listing-l1"] input[type="checkbox"]').setValue(true)
    await w.find('[data-testid="listing-l2"] input[type="checkbox"]').setValue(true)
    expect(w.find('[data-testid="compare-tray"]').exists()).toBe(true)
    expect(JSON.parse(localStorage.getItem('ebc.compare') || '[]')).toEqual(['l1', 'l2'])
    expect(w.find('[data-testid="compare-go"]').attributes('href')).toContain('ids=l1,l2')
  })
})
