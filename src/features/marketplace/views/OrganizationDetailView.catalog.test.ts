import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import OrganizationDetailView from './OrganizationDetailView.vue'
import { marketApi } from '@/features/market/api/market.api'
import { tenderApi } from '@/features/market/api/tender.api'
import api from '@/shared/api/client'
import ReviewSection from '@/shared/components/ReviewSection.vue'

vi.mock('@/shared/api/client', () => ({ default: { get: vi.fn(), post: vi.fn() }, mediaUrl: (u: string) => u }))
vi.mock('@/features/market/api/market.api', async (orig) => {
  const actual = await orig<typeof import('@/features/market/api/market.api')>()
  return { ...actual, marketApi: { ...actual.marketApi, byOrganization: vi.fn() } }
})
vi.mock('@/features/market/api/tender.api', async (orig) => {
  const actual = await orig<typeof import('@/features/market/api/tender.api')>()
  return { ...actual, tenderApi: { ...actual.tenderApi, board: vi.fn() } }
})
vi.mock('@/shared/composables/useDynamicSeo', () => ({ useDynamicSeo: () => {} }))
vi.mock('@/shared/components/ReviewSection.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@/shared/components', () => ({
  VerifiedBadge: { template: '<span />' },
  OsmMap: { template: '<div />' },
  ListingCard: { props: ['item'], template: '<div class="linked-card">{{ item.title }}</div>' }
}))
vi.mock('@/features/market/components/MarketListingCard.vue', () => ({ default: { props: ['listing'], template: '<div class="listing-card">{{ listing.title }}</div>' } }))
vi.mock('@/features/market/components/TenderCard.vue', () => ({ default: { props: ['tender', 'to'], template: '<div class="tender-card">{{ tender.title }}</div>' } }))

const i18n = createI18n({
  legacy: false, globalInjection: true, locale: 'en', missingWarn: false, fallbackWarn: false,
  messages: { en: { organization: { tabs: { properties: 'Properties', products: 'Products', services: 'Services', tenders: 'Open tenders' } }, market: { viewAll: 'View all' } } }
})

const listing = (id: string, kind: 'PRODUCT' | 'SERVICE', title: string) => ({ id, kind, title, slug: id, images: [], seller: { id: 'o1' } })

function org(type: string) {
  return { id: 'o1', name: 'Sunrise Developers', type, status: 'APPROVED', description: '', phones: [], media: [] }
}

async function mountView(organization: Record<string, unknown>, properties: unknown[] = [{ id: 'p1', title: 'Bole Apartment', type: 'PROPERTY' }]) {
  vi.mocked(api.get).mockImplementation(async (url: string) => {
    if (url === '/organizations/o1') return { data: organization }
    if (url.startsWith('/properties/organization/')) return { data: properties }
    if (url.startsWith('/buildings/organization/')) return { data: [] }
    return { data: [] }
  })
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/organizations/:id', component: OrganizationDetailView }, { path: '/:pathMatch(.*)*', component: { template: '<div />' } }] })
  await router.push('/organizations/o1')
  await router.isReady()
  const wrapper = mount(OrganizationDetailView, { global: { plugins: [i18n, router, createPinia()], stubs: { RouterLink: { props: ['to'], template: '<a :href="to"><slot /></a>' } } } })
  await flushPromises()
  await flushPromises()
  return wrapper
}

describe('OrganizationDetailView catalog tabs', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.mocked(marketApi.byOrganization).mockReset()
    vi.mocked(tenderApi.board).mockReset()
  })

  it('shows one tab per non-empty kind and keeps Properties for developers', async () => {
    vi.mocked(marketApi.byOrganization).mockResolvedValue([listing('l1', 'PRODUCT', 'Cement'), listing('l2', 'SERVICE', 'Site survey')] as never)
    vi.mocked(tenderApi.board).mockResolvedValue({ content: [{ id: 't1', reference: 'TND-1', title: 'Roofing works' }], totalElements: 1 } as never)

    const w = await mountView(org('REAL_ESTATE_COMPANY'))

    const tabs = w.findAll('[role=tab]').map((b) => b.text().replace(/\s+/g, ' '))
    expect(tabs).toEqual(['Properties 1', 'Products 1', 'Services 1', 'Open tenders 1'])
    expect(tenderApi.board).toHaveBeenCalledWith(expect.objectContaining({ organizationId: 'o1', status: 'OPEN' }))
    expect(w.find('#properties-section').exists()).toBe(true)
    expect(w.text()).toContain('Bole Apartment')

    await w.find('[data-testid=catalog-tab-services]').trigger('click')
    expect(w.findAll('.listing-card').map((c) => c.text())).toEqual(['Site survey'])

    await w.find('[data-testid=catalog-tab-tenders]').trigger('click')
    expect(w.findAll('.tender-card').map((c) => c.text())).toEqual(['Roofing works'])
  })

  it('moves off an empty Properties tab when tenders arrive later, unless the visitor picked a tab', async () => {
    vi.mocked(marketApi.byOrganization).mockResolvedValue([])
    let resolveBoard: (v: unknown) => void = () => {}
    vi.mocked(tenderApi.board).mockReturnValue(new Promise((r) => { resolveBoard = r }) as never)

    const w = await mountView(org('REAL_ESTATE_COMPANY'), [])
    expect(w.find('[data-testid=catalog-tab-properties]').attributes('aria-selected')).toBe('true')

    resolveBoard({ content: [{ id: 't1', reference: 'TND-1', title: 'Roofing works' }], totalElements: 1 })
    await flushPromises()
    expect(w.find('[data-testid=catalog-tab-tenders]').attributes('aria-selected')).toBe('true')

    await w.find('[data-testid=catalog-tab-properties]').trigger('click')
    expect(w.find('[data-testid=catalog-tab-properties]').attributes('aria-selected')).toBe('true')
  })

  it('hides empty kinds and lands on the first tab with content', async () => {
    vi.mocked(marketApi.byOrganization).mockResolvedValue([listing('l1', 'SERVICE', 'Plumbing')] as never)
    vi.mocked(tenderApi.board).mockResolvedValue({ content: [], totalElements: 0 } as never)

    const w = await mountView(org('CONTRACTOR'))

    expect(w.findAll('[role=tab]').map((b) => b.text().replace(/\s+/g, ' '))).toEqual(['Services 1'])
    expect(w.find('[data-testid=org-listings]').exists()).toBe(true)
    expect(w.text()).toContain('Plumbing')
  })

  it('renders no catalog at all when a non-developer has nothing listed', async () => {
    vi.mocked(marketApi.byOrganization).mockResolvedValue([])
    vi.mocked(tenderApi.board).mockResolvedValue({ content: [], totalElements: 0 } as never)

    const w = await mountView(org('BANK'))

    expect(w.find('[data-testid=org-catalog]').exists()).toBe(false)
  })

  it('caps the preview and links to the filtered marketplace page', async () => {
    vi.mocked(marketApi.byOrganization).mockResolvedValue(Array.from({ length: 8 }, (_, i) => listing(`l${i}`, 'PRODUCT', `Item ${i}`)) as never)
    vi.mocked(tenderApi.board).mockResolvedValue({ content: [], totalElements: 0 } as never)

    const w = await mountView(org('SUPPLIER'))

    expect(w.findAll('.listing-card')).toHaveLength(6)
    const link = w.find('[data-testid=org-listings] a')
    expect(link.attributes('href')).toBe('/marketplace/products?organizationId=o1')
    expect(link.text()).toContain('8')
  })

  it('stays on the page, where the reader was, when a review is added, changed or deleted', async () => {
    vi.mocked(marketApi.byOrganization).mockResolvedValue([])
    vi.mocked(tenderApi.board).mockResolvedValue({ content: [], totalElements: 0 } as never)
    const company = { ...org('BANK'), averageRating: 4, reviewCount: 1 }
    const w = await mountView(company)
    const reviews = () => w.findComponent(ReviewSection)
    const sameSection = reviews().element

    // The company's totals are read again, behind the page: no spinner in its place.
    vi.mocked(api.get).mockResolvedValueOnce({ data: { ...company, averageRating: 3, reviewCount: 2 } })
    reviews().vm.$emit('review-added')
    await w.vm.$nextTick()
    expect(reviews().exists()).toBe(true)
    await flushPromises()
    expect(reviews().element).toBe(sameSection)
    expect(reviews().attributes()).toMatchObject({ 'average-rating': '3', 'review-count': '2' })

    // A failed read after a review that was saved does not replace the page with an error.
    vi.mocked(api.get).mockRejectedValueOnce(new Error('network'))
    reviews().vm.$emit('review-added')
    await flushPromises()
    expect(reviews().element).toBe(sameSection)
    expect(w.text()).toContain('Sunrise Developers')
  })
})
