import { beforeEach, describe, expect, it, vi } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { flushPromises, mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import { createI18n } from 'vue-i18n'
import { createHead } from '@unhead/vue'
import en from '@/i18n/locales/en.json'

const get = vi.fn()
vi.mock('@/shared/api/client', () => ({
  default: { get: (...a: any[]) => get(...a) },
  mediaUrl: (p: string) => p || '',
  thumbUrl: (p: string) => p || ''
}))
const Viewer = vi.fn(function (this: any) {
  this.addEventListener = vi.fn()
  this.setPanorama = vi.fn(() => Promise.resolve(true))
  this.destroy = vi.fn()
})
vi.mock('@/features/property/tour/loadSphereViewer', () => ({ loadSphereViewer: vi.fn(async () => Viewer) }))

import PropertyDetailsView from './PropertyDetailsView.vue'
import PropertyTourView from './PropertyTourView.vue'

const Blank = { template: '<div />' }
function makeRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: Blank },
      { path: '/marketplace/properties', component: Blank },
      { path: '/marketplace/properties/:id', name: 'PropertyDetails', component: PropertyDetailsView },
      { path: '/marketplace/properties/:id/tour', name: 'PropertyTour', component: PropertyTourView },
      { path: '/marketplace/properties/:id/purchase', component: Blank },
      { path: '/organizations/:id', component: Blank }
    ]
  })
}
const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en } })

const property = (o: Record<string, unknown> = {}) => ({
  id: 'p1',
  title: 'Three-bedroom apartment, Piassa',
  description: 'Gross area of 130 m². Rooms: living and dining 29 m², kitchen 10 m², master bedroom 17 m².',
  type: 'APARTMENT',
  status: 'AVAILABLE',
  category: 'FOR_SALE',
  priceETB: 1,
  priceUSD: null,
  address: 'Piassa',
  city: 'Addis Ababa',
  country: 'Ethiopia',
  bedrooms: 3,
  bathrooms: 2,
  area: 130,
  realEstateCompanyId: 'o1',
  realEstateCompanyName: 'Merit Properties',
  images: [{ id: 'i1', imageUrl: '/api/v1/uploads/properties/p1/i1.jpg' }],
  hasVirtualTour: false,
  ...o
})
const TOUR = {
  externalUrl: null,
  scenes: [
    { id: 's1', title: 'Living room', imageUrl: '/api/v1/uploads/properties/p1/s1.jpg', sortOrder: 0, initialYaw: null },
    { id: 's2', title: 'Kitchen', imageUrl: '/api/v1/uploads/properties/p1/s2.jpg', sortOrder: 1, initialYaw: null }
  ]
}

function answer(p: any, tour: any = TOUR) {
  get.mockImplementation(async (url: string) => {
    if (url === '/properties/p1') return { data: p }
    if (url === '/properties/p1/tour') {
      if (!tour) throw Object.assign(new Error('nf'), { response: { status: 404 } })
      return { data: tour }
    }
    if (url === '/organizations/o1') return { data: { id: 'o1', name: 'Merit Properties' } }
    if (url === '/properties/p1/financing-offers') return { data: [] }
    if (url === '/properties/organization/o1/list') return { data: [p, { ...p, id: 'p2', title: 'Two-bedroom', hasVirtualTour: true }] }
    throw new Error(`unexpected ${url}`)
  })
}

async function open(path: string) {
  const router = makeRouter()
  router.push(path)
  await router.isReady()
  const w = mount({ template: '<router-view />' }, {
    attachTo: document.body,
    global: {
      plugins: [router, i18n, createHead()],
      mocks: { $tr: (s: string) => s },
      stubs: { ReviewSection: true, ListingEnquiryForm: true, OsmMap: true, OrganizationSocialLinks: true }
    }
  })
  await flushPromises()
  return { w, router }
}

describe('property page: 360° virtual tour', () => {
  beforeEach(() => vi.clearAllMocks())

  it('has no tour section, and asks for no tour, when the property has none', async () => {
    answer(property())
    const { w } = await open('/marketplace/properties/p1')
    expect(w.find('[data-testid="property-hero"]').exists()).toBe(true)
    expect(w.find('[data-testid="virtual-tour-section"]').exists()).toBe(false)
    expect(w.find('[data-testid="hero-tour"]').exists()).toBe(false)
    expect(get).not.toHaveBeenCalledWith('/properties/p1/tour')
    // ETB 1 is the placeholder for an unpublished price.
    expect(w.find('[data-testid="key-price"]').text()).toBe('Price on request')
    w.unmount()
  })

  it('shows the tour section with a poster that starts the viewer only on request', async () => {
    answer(property({ hasVirtualTour: true }))
    const { w } = await open('/marketplace/properties/p1')
    const section = w.find('#virtual-tour')
    expect(section.exists()).toBe(true)
    expect(w.find('[data-testid="hero-tour"]').exists()).toBe(true)
    expect(w.find('[data-testid="key-tour"]').exists()).toBe(true)
    expect(section.find('[data-testid="tour-poster"]').text()).toContain('Start 360° tour')
    expect(section.find('[data-testid="tour-poster"]').text()).toContain('Drag to look around')
    expect(section.findAll('[data-testid="tour-poster-chips"] button').map((b) => b.text())).toEqual(['Living room', 'Kitchen'])
    expect(Viewer).not.toHaveBeenCalled()
    await section.find('[data-testid="tour-start"]').trigger('click')
    await flushPromises()
    expect(section.find('[data-testid="tour-viewer"]').exists()).toBe(true)
    expect(Viewer).toHaveBeenCalledTimes(1)
    expect(section.find('[data-testid="tour-fullscreen-link"]').attributes('href')).toBe('/marketplace/properties/p1/tour')
    w.unmount()
  })

  it('leaves the section out when the property says it has a tour but the tour is empty', async () => {
    answer(property({ hasVirtualTour: true }), { externalUrl: null, scenes: [] })
    const { w } = await open('/marketplace/properties/p1')
    expect(w.find('#virtual-tour').exists()).toBe(false)
    w.unmount()
  })

  it('shows the redesigned parts: overview with area breakdown, features, and more from the company', async () => {
    answer(property())
    const { w } = await open('/marketplace/properties/p1')
    expect(w.find('[data-testid="hero-eyebrow"]').text()).toBe('Merit Properties · Piassa')
    expect(w.find('[data-testid="area-breakdown"]').text()).toContain('Kitchen')
    expect(w.find('[data-testid="amenities"]').exists()).toBe(true)
    const more = w.find('[data-testid="more-from-company"]')
    expect(more.text()).toContain('Two-bedroom')
    expect(more.text()).not.toContain('Three-bedroom')
    expect(more.find('[data-testid="tour-badge"]').exists()).toBe(true)
    // Nothing on the page depends on who is signed in: no management buttons.
    expect(w.text()).not.toMatch(/Edit property|Manage|Delete/)
    w.unmount()
  })

  it('keeps the page when the property cannot be read again after a review', async () => {
    answer(property({ averageRating: 4, reviewCount: 1 }))
    const { w } = await open('/marketplace/properties/p1')
    const reviews = w.findComponent({ name: 'ReviewSection' })

    get.mockResolvedValueOnce({ data: property({ averageRating: 3, reviewCount: 2 }) })
    reviews.vm.$emit('review-added')
    await flushPromises()
    expect(reviews.props()).toMatchObject({ averageRating: 3, reviewCount: 2 })

    // The review was saved; a failed read must not turn the page into "not found".
    get.mockRejectedValueOnce(new Error('network'))
    reviews.vm.$emit('review-added')
    await flushPromises()
    expect(w.find('[data-testid="property-page"]').exists()).toBe(true)
    w.unmount()
  })
})

describe('full-screen tour page /marketplace/properties/:id/tour', () => {
  beforeEach(() => vi.clearAllMocks())

  it('is a public route without the site layout', () => {
    const router = fs.readFileSync(path.resolve(__dirname, '../../../router/index.js'), 'utf8')
    const block = router.slice(router.indexOf("path: '/marketplace/properties/:id/tour'"), router.indexOf("path: '/marketplace/properties/:id/tour'") + 300)
    expect(block).toContain("name: 'PropertyTour'")
    expect(block).toContain('hideLayout: true')
    expect(block).not.toContain('requiresAuth')
  })

  it('shows the tour full screen with a way back to the property', async () => {
    answer(property({ hasVirtualTour: true }))
    const { w } = await open('/marketplace/properties/p1/tour')
    expect(w.find('[data-testid="property-tour-page"]').text()).toContain('Three-bedroom apartment, Piassa')
    expect(w.find('[data-testid="tour-back"]').attributes('href')).toBe('/marketplace/properties/p1')
    expect(w.findAll('[role="tab"]').map((b) => b.text())).toEqual(['Living room', 'Kitchen'])
    expect(Viewer).toHaveBeenCalledTimes(1)
    w.unmount()
  })

  it('says when the property has no tour', async () => {
    answer(property(), null)
    const { w } = await open('/marketplace/properties/p1/tour')
    expect(w.find('[data-testid="tour-missing"]').text()).toContain('no virtual tour yet')
    expect(Viewer).not.toHaveBeenCalled()
    w.unmount()
  })
})
