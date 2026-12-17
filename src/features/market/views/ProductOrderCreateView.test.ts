import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'
import { useAuthStore } from '@/features/auth'
import { createRouter, createMemoryHistory } from 'vue-router'
import ProductOrderCreateView from './ProductOrderCreateView.vue'
import { marketApi, orderApi } from '../api/market.api'

vi.mock('../api/market.api', async (orig) => {
  const actual = await orig<typeof import('../api/market.api')>()
  return {
    ...actual,
    marketApi: { ...actual.marketApi, detail: vi.fn() },
    orderApi: { ...actual.orderApi, place: vi.fn() }
  }
})
vi.mock('@/shared/composables/useDynamicSeo', () => ({ useDynamicSeo: () => {} }))
vi.mock('@/features/purchase/components/PurchaseAccountStep.vue', () => ({ default: { emits: ['authenticated'], template: '<button data-testid="fake-sign-in" @click="$emit(\'authenticated\', { phone: \'+251911000000\' })" />' } }))

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })

const listing = {
  id: 'l1', slug: 'derba-opc', kind: 'PRODUCT', categoryId: 'c', categorySlug: 'materials-cement', categoryNameEn: 'Cement', categoryNameAm: null, baseUnit: 'bag',
  title: 'Derba OPC 42.5N', descriptionEn: '', descriptionAm: null, priceModel: 'PER_UNIT', unitPrice: 1150, priceFrom: null, priceTo: null, currency: 'ETB', unit: 'bag', vatInclusive: true,
  minOrderQty: 5, stockQty: 500, leadTimeDays: 3, deliveryAreas: ['Addis Ababa'], serviceArea: null, brand: 'Derba', status: 'PUBLISHED', featured: false, sample: false,
  viewCount: 0, enquiryCount: 0, ratingAvg: null, ratingCount: 0, attributes: {}, images: [],
  seller: { id: 'o1', name: 'Derba Distributors', type: 'SUPPLIER', city: null, logoUrl: null, verified: true, verificationLevel: 'FULL', sample: false, averageRating: null, reviewCount: 0 },
  publishedAt: null, createdAt: '2026-12-01T00:00:00', updatedAt: '2026-12-01T00:00:00'
}

function makeRouter() {
  return createRouter({ history: createMemoryHistory(), routes: [{ path: '/marketplace/orders/new', component: ProductOrderCreateView }, { path: '/:pathMatch(.*)*', component: { template: '<div />' } }] })
}

describe('ProductOrderCreateView', () => {
  beforeEach(() => {
    vi.mocked(marketApi.detail).mockResolvedValue(listing as never)
    vi.mocked(orderApi.place).mockResolvedValue({ id: 'o-1' } as never)
  })

  it('asks a visitor to sign in on the page, then prefills the contact from the account', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    localStorage.removeItem('accessToken')
    const router = makeRouter()
    await router.push('/marketplace/orders/new?listing=derba-opc&qty=10')
    const w = mount(ProductOrderCreateView, { global: { plugins: [pinia, i18n, router] } })
    await flushPromises()
    expect(w.find('[data-testid="order-account"]').exists()).toBe(true)
    expect(w.find('[data-testid="order-form"]').exists()).toBe(false)

    useAuthStore().setAuth({ accessToken: 't', refreshToken: 'r', email: 'b@example.com', firstName: 'B', lastName: 'Uyer', roles: ['BUYER'] } as never)
    await w.find('[data-testid="fake-sign-in"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="order-form"]').exists()).toBe(true)
    expect((w.find('[data-testid="phone"]').element as HTMLInputElement).value).toBe('+251911000000')
  })

  it('prefills the quantity, shows the estimate and places the order', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    localStorage.setItem('accessToken', 'test-token')
    const router = makeRouter()
    await router.push('/marketplace/orders/new?listing=derba-opc&qty=10')
    const w = mount(ProductOrderCreateView, { global: { plugins: [pinia, i18n, router] } })
    await flushPromises()
    expect(w.find('[data-testid="order-form"]').exists()).toBe(true)
    expect((w.find('[data-testid="qty"]').element as HTMLInputElement).value).toBe('10')
    expect(w.find('[data-testid="estimate"]').text()).toContain('11,500')

    await w.find('[data-testid="address"]').setValue('Bole, Addis Ababa')
    await w.find('[data-testid="phone"]').setValue('+251911000000')
    await w.find('[data-testid="method-BANK_TRANSFER"]').setValue(true)
    await w.find('[data-testid="order-form"]').trigger('submit')
    await flushPromises()
    expect(orderApi.place).toHaveBeenCalledWith(expect.objectContaining({ listingId: 'l1', quantity: 10, paymentMethod: 'BANK_TRANSFER', deliveryAddress: 'Bole, Addis Ababa', contactPhone: '+251911000000' }))
    expect(router.currentRoute.value.path).toBe('/workspace/marketplace/my-orders/o-1')
    expect(router.currentRoute.value.query.created).toBe('1')
  })

  it('refuses listings without a fixed price', async () => {
    vi.mocked(marketApi.detail).mockResolvedValue({ ...listing, priceModel: 'ON_REQUEST', unitPrice: null } as never)
    const router = makeRouter()
    await router.push('/marketplace/orders/new?listing=derba-opc')
    const w = mount(ProductOrderCreateView, { global: { plugins: [createPinia(), i18n, router] } })
    await flushPromises()
    expect(w.find('[data-testid="order-form"]').exists()).toBe(false)
    expect(w.text()).toContain('orders.notOrderable')
  })
})
