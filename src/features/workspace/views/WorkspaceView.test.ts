import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import WorkspaceView from './WorkspaceView.vue'
import { useAuthStore } from '@/features/auth'
import { exhibitorApi } from '@/features/exhibitor/api/exhibitor.api'
import { sellerApi, sellerOrderApi } from '@/features/market/api/market.api'
import { bidApi, developerTenderApi } from '@/features/market/api/tender.api'

vi.mock('@/features/exhibitor/api/exhibitor.api', () => ({ exhibitorApi: { myOrganization: vi.fn() } }))
vi.mock('@/features/market/api/market.api', async (orig) => {
  const actual = await orig<typeof import('@/features/market/api/market.api')>()
  return { ...actual, sellerApi: { ...actual.sellerApi, listings: vi.fn() }, sellerOrderApi: { ...actual.sellerOrderApi, quotes: vi.fn(), orders: vi.fn(), stats: vi.fn() } }
})
vi.mock('@/features/market/api/tender.api', async (orig) => {
  const actual = await orig<typeof import('@/features/market/api/tender.api')>()
  return { ...actual, bidApi: { ...actual.bidApi, invitations: vi.fn(), mine: vi.fn() }, developerTenderApi: { ...actual.developerTenderApi, mine: vi.fn() } }
})
vi.mock('@/shared/composables/useDynamicSeo', () => ({ useDynamicSeo: () => {} }))
vi.mock('@/shared/api/client', async (orig) => {
  const actual = await orig<typeof import('@/shared/api/client')>()
  return { ...actual, default: { ...actual.default, get: vi.fn(async () => ({ data: { content: [], totalElements: 0 } })) } }
})

const i18n = createI18n({
  legacy: false, globalInjection: true, locale: 'en', missingWarn: false, fallbackWarn: false,
  messages: { en: { workspace: { kpi: { pendingReview: '{n} awaiting admin review' }, att: { quotes: '{n} quote requests waiting for a reply', closing: '"{title}" closes in {n} days', logo: 'Add a company logo' }, act: { quote: 'Quote request for {listing}' } } } }
})

async function mountAs(roles: string[], organizationId: string | null) {
  const pinia = createPinia()
  setActivePinia(pinia)
  useAuthStore().setAuth({ accessToken: 't', refreshToken: 'r', email: 'u@example.com', firstName: 'Lali', lastName: 'B', roles, organizationId } as never)
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/workspace', component: WorkspaceView }, { path: '/:pathMatch(.*)*', component: { template: '<div />' } }] })
  await router.push('/workspace')
  const w = mount(WorkspaceView, { global: { plugins: [pinia, i18n, router], stubs: { RouterLink: { props: ['to'], template: '<a :href="to"><slot /></a>' } } } })
  await flushPromises()
  return w
}

describe('WorkspaceView', () => {
  beforeEach(() => {
    vi.mocked(exhibitorApi.myOrganization).mockResolvedValue({ id: 'o1', name: 'Lalibela Design Studio', type: 'SUPPLIER', status: 'APPROVED', description: 'Architects', logoUrl: null, media: [] } as never)
    vi.mocked(sellerApi.listings).mockResolvedValue([{ id: 'l1', status: 'PUBLISHED' }, { id: 'l2', status: 'PENDING_REVIEW' }] as never)
    vi.mocked(sellerOrderApi.quotes).mockResolvedValue([{ id: 'q1', status: 'OPEN', createdAt: new Date().toISOString(), listing: { title: 'Villa design' }, buyer: { name: 'Abebe' } }, { id: 'q2', status: 'QUOTED', createdAt: '2026-12-01T00:00:00', listing: { title: 'Survey' }, buyer: null }] as never)
    vi.mocked(sellerOrderApi.orders).mockResolvedValue([])
    vi.mocked(sellerOrderApi.stats).mockResolvedValue({ placed: 2, accepted: 0, paid: 1, dispatched: 3, openQuotes: 1 } as never)
    vi.mocked(bidApi.invitations).mockResolvedValue([{ id: 't1', reference: 'TND-1', title: 'Roofing works', status: 'OPEN', submissionDeadline: new Date(Date.now() + 2 * 86400000).toISOString() }] as never)
    vi.mocked(bidApi.mine).mockResolvedValue([])
    vi.mocked(developerTenderApi.mine).mockResolvedValue([])
  })

  it('shows the company header, KPIs and what needs attention for a selling company', async () => {
    const w = await mountAs(['SUPPLIER'], 'o1')
    expect(w.find('[data-testid="company-header"]').text()).toContain('Lalibela Design Studio')
    expect(w.find('[data-testid="org-status"]').exists()).toBe(true)
    expect(w.find('[data-testid="kpi-listings"] [data-testid="kpi-value"]').text()).toBe('1')
    expect(w.find('[data-testid="kpi-listings"]').text()).toContain('1 awaiting admin review')
    expect(w.find('[data-testid="kpi-quotes"] [data-testid="kpi-value"]').text()).toBe('1')
    expect(w.find('[data-testid="kpi-orders"] [data-testid="kpi-value"]').text()).toBe('3')
    expect(w.find('[data-testid="kpi-invitations"] [data-testid="kpi-value"]').text()).toBe('1')

    const attention = w.find('[data-testid="attention"]').text()
    expect(attention).toContain('1 quote requests waiting for a reply')
    expect(attention).toContain('"Roofing works" closes in 2 days')
    expect(attention).toContain('Add a company logo')
    expect(w.find('[data-testid="attention-quotes"]').attributes('href')).toBe('/seller/quotes')
    expect(w.find('[data-testid="activity"]').text()).toContain('Villa design')
    expect(w.find('[data-testid="workspace-sidebar"]').exists()).toBe(true)
  })

  it('invites a user without a company to register one', async () => {
    vi.mocked(exhibitorApi.myOrganization).mockResolvedValue(null)
    const w = await mountAs(['BUYER'], null)
    expect(w.find('[data-testid="no-org"]').exists()).toBe(true)
    expect(w.find('[data-testid="kpis"]').exists()).toBe(false)
    expect(sellerApi.listings).not.toHaveBeenCalled()
  })
})
