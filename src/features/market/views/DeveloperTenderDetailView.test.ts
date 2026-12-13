import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import DeveloperTenderDetailView from './DeveloperTenderDetailView.vue'
import { developerTenderApi } from '../api/tender.api'

// The app's own confirm/prompt pop-ups, answered here through the browser spies the tests set up.
vi.mock('@/shared/dialogs', () => ({
  confirmDialog: vi.fn(async (m: string) => window.confirm(m)),
  promptDialog: vi.fn(async (m: string) => window.prompt(m)),
  notify: vi.fn()
}))

vi.mock('../api/tender.api', async (orig) => {
  const actual = await orig<typeof import('../api/tender.api')>()
  return { ...actual, developerTenderApi: { ...actual.developerTenderApi, one: vi.fn(), bids: vi.fn(), invitations: vi.fn(), award: vi.fn() } }
})

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })

const tender = (o: Record<string, unknown> = {}) => ({
  id: 't1', reference: 'TND-2026-ABC123', developer: { id: 'd1', name: 'Ayat', verificationLevel: 'FULL' }, categoryNameEn: 'Structural', categoryNameAm: null, title: 'Structural works', siteLocation: 'Bole', visibility: 'PUBLIC',
  status: 'OPEN', submissionDeadline: '2099-01-10T09:00:00', openingAt: '2099-01-10T09:00:00', openedAt: null, invitationCount: 2, bidCount: 2, evaluationMethod: 'LOWEST_PRICE', questions: [], awardedTo: null, awardReason: null, eligibleOrgTypes: ['CONTRACTOR'], requiredDocuments: [], documents: [], ...o
})
const bid = (id: string, name: string, amount: number | null, unsealed: boolean) => ({
  id, tenderId: 't1', tenderReference: 'TND-2026-ABC123', tenderTitle: 'Structural works', bidder: { id: `o-${id}`, name, verificationLevel: 'FULL' }, status: 'SUBMITTED', versionNo: 1, submittedAt: '2026-12-05T10:00:00', unsealed,
  totalAmount: amount, currency: 'ETB', vatInclusive: true, durationDays: unsealed ? 300 : null, startAvailableFrom: null, validityDays: 90, methodology: unsealed ? 'Cast in situ' : null, team: null, referencesText: null, items: [], versions: [],
  scorePrice: unsealed ? 100 : null, scoreExperience: null, scoreDuration: null, scoreQuality: null, scoreTotal: unsealed ? 100 : null, evaluatorNotes: null, updatedAt: '2026-12-05T10:00:00'
})

async function mountView() {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/developer/tenders/:id', component: DeveloperTenderDetailView }, { path: '/:pathMatch(.*)*', component: { template: '<div />' } }] })
  await router.push('/developer/tenders/t1')
  const w = mount(DeveloperTenderDetailView, { global: { plugins: [createPinia(), i18n, router] } })
  await flushPromises()
  return w
}

describe('DeveloperTenderDetailView', () => {
  beforeEach(() => {
    vi.mocked(developerTenderApi.invitations).mockResolvedValue([] as never)
  })

  it('keeps bids sealed before opening: names only, no amounts, no award buttons', async () => {
    vi.mocked(developerTenderApi.one).mockResolvedValue(tender() as never)
    vi.mocked(developerTenderApi.bids).mockResolvedValue([bid('b1', 'Alpha Builders', null, false), bid('b2', 'Beta Civil', null, false)] as never)
    const w = await mountView()
    expect(w.find('[data-testid="sealed-notice"]').exists()).toBe(true)
    expect(w.find('[data-testid="sealed-notice"]').text()).toContain('Alpha Builders')
    expect(w.find('[data-testid="bids-table"]').exists()).toBe(false)
    expect(w.find('[data-testid="award-b1"]').exists()).toBe(false)
  })

  it('shows amounts and scores after opening and awards a bid', async () => {
    vi.mocked(developerTenderApi.one).mockResolvedValue(tender({ status: 'UNDER_EVALUATION', openedAt: '2026-12-10T09:00:00' }) as never)
    vi.mocked(developerTenderApi.bids).mockResolvedValue([bid('b1', 'Alpha Builders', 46500000, true), bid('b2', 'Beta Civil', 52000000, true)] as never)
    vi.mocked(developerTenderApi.award).mockResolvedValue(tender({ status: 'AWARDED', openedAt: '2026-12-10T09:00:00', awardedTo: 'Alpha Builders' }) as never)
    vi.spyOn(window, 'prompt').mockReturnValue('Lowest price')
    const w = await mountView()
    expect(w.find('[data-testid="bids-table"]').text()).toContain('46,500,000')
    vi.mocked(developerTenderApi.one).mockResolvedValue(tender({ status: 'AWARDED', openedAt: '2026-12-10T09:00:00', awardedTo: 'Alpha Builders' }) as never)
    await w.find('[data-testid="award-b1"]').trigger('click')
    await flushPromises()
    expect(developerTenderApi.award).toHaveBeenCalledWith('t1', 'b1', 'Lowest price')
    expect(w.text()).toContain('Alpha Builders')
    expect(w.find('[data-testid="tender-status-AWARDED"]').exists()).toBe(true)
  })
})
