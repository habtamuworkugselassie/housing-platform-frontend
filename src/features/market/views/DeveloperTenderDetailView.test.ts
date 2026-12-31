import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import DeveloperTenderDetailView from './DeveloperTenderDetailView.vue'
import { developerTenderApi } from '../api/tender.api'
import api from '@/shared/api/client'
import { pendingJoinRequest } from '@/features/workspace/pendingMembership'

// The app's own confirm/prompt pop-ups, answered here through the browser spies the tests set up.
vi.mock('@/shared/dialogs', () => ({
  confirmDialog: vi.fn(async (m: string) => window.confirm(m)),
  promptDialog: vi.fn(async (m: string) => window.prompt(m)),
  notify: vi.fn()
}))

vi.mock('../api/tender.api', async (orig) => {
  const actual = await orig<typeof import('../api/tender.api')>()
  return { ...actual, developerTenderApi: { ...actual.developerTenderApi, one: vi.fn(), bids: vi.fn(), invitations: vi.fn(), award: vi.fn(), score: vi.fn(), reopen: vi.fn() } }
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
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/workspace/my-tenders/:id', component: DeveloperTenderDetailView }, { path: '/:pathMatch(.*)*', component: { template: '<div />' } }] })
  await router.push('/workspace/my-tenders/t1')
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

  it('scores a bid in a pop-up: the row shows the scores read-only, and a failure stays in the pop-up', async () => {
    vi.mocked(developerTenderApi.one).mockResolvedValue(tender({ status: 'UNDER_EVALUATION', openedAt: '2026-12-10T09:00:00', evaluationMethod: 'WEIGHTED' }) as never)
    const scored = { ...bid('b1', 'Alpha Builders', 46500000, true), scoreExperience: 70, scoreDuration: 60, scoreQuality: 50 }
    vi.mocked(developerTenderApi.bids).mockResolvedValue([scored, bid('b2', 'Beta Civil', 52000000, true)] as never)
    const w = await mountView()
    const row = w.find('[data-testid="bid-b1"]')
    // In the page: the scores as text and a button, no inputs.
    expect(row.find('[data-testid="scores-b1"]').text()).toBe('70 / 60 / 50')
    expect(w.find('[data-testid="bids-panel"]').findAll('input:not([data-testid="table-search"])').length).toBe(0)

    await row.find('[data-testid="score-b1-open"]').trigger('click')
    const popup = w.find('[data-testid="score-b1-popup"]')
    expect(popup.exists()).toBe(true)
    expect((popup.find('[data-testid="score-experience"]').element as HTMLInputElement).value).toBe('70')
    await popup.find('[data-testid="score-quality"]').setValue('90')

    vi.mocked(developerTenderApi.score).mockRejectedValueOnce({ response: { data: { message: 'Scores must be 0 to 100' } } })
    await popup.find('[data-testid="score-form"]').trigger('submit')
    await flushPromises()
    expect(developerTenderApi.score).toHaveBeenCalledWith('t1', 'b1', { experience: 70, duration: 60, quality: 90 })
    expect(w.find('[data-testid="score-b1-popup"] [data-testid="score-error"]').text()).toContain('Scores must be 0 to 100')

    vi.mocked(developerTenderApi.score).mockResolvedValueOnce({ ...scored, scoreQuality: 90 } as never)
    vi.mocked(developerTenderApi.bids).mockResolvedValue([{ ...scored, scoreQuality: 90 }, bid('b2', 'Beta Civil', 52000000, true)] as never)
    await w.find('[data-testid="score-b1-popup"] [data-testid="score-form"]').trigger('submit')
    await flushPromises()
    expect(w.find('[data-testid="score-b1-popup"]').exists()).toBe(false)
    expect(w.find('[data-testid="scores-b1"]').text()).toBe('70 / 60 / 90')
  })

  it('finds companies to invite by the tender\'s company types and matches the name here', async () => {
    vi.mocked(developerTenderApi.one).mockResolvedValue(tender() as never)
    vi.mocked(developerTenderApi.bids).mockResolvedValue([] as never)
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: [{ id: 'o1', name: 'Alpha Builders', type: 'CONTRACTOR' }, { id: 'o2', name: 'Beta Civil', type: 'CONTRACTOR' }, { id: 'd1', name: 'Ayat', type: 'CONTRACTOR' }] } as never)
    const w = await mountView()
    await w.find('[data-testid="tab-invitations"]').trigger('click')
    await w.find('[data-testid="invitations-panel"] input[type="search"]').setValue('alpha')
    await w.find('[data-testid="invitations-panel"] button').trigger('click')
    await flushPromises()
    expect(get).toHaveBeenCalledWith('/organizations/marketplace', { params: { type: 'CONTRACTOR' } })
    const names = w.find('[data-testid="invitations-panel"] ul').text()
    expect(names).toContain('Alpha Builders')
    expect(names).not.toContain('Beta Civil')
    get.mockRestore()
  })

  it('says a tender past its deadline with no bids is closed, not under evaluation, and reopens it for bids', async () => {
    vi.mocked(developerTenderApi.one).mockResolvedValue(tender({ status: 'UNDER_EVALUATION', openedAt: '2026-12-13T19:07:00', submissionDeadline: '2026-12-13T18:07:00', bidCount: 0 }) as never)
    vi.mocked(developerTenderApi.bids).mockResolvedValue([] as never)
    const w = await mountView()
    expect(w.get('[data-testid="tender-status-UNDER_EVALUATION"]').text()).toBe('Closed, no bids')
    expect(w.get('[data-testid="no-bids-note"]').text()).toContain('nothing to evaluate')

    await w.get('[data-testid="reopen-open"]').trigger('click')
    // A refusal is shown inside the pop-up.
    vi.mocked(developerTenderApi.reopen).mockRejectedValueOnce({ response: { data: { message: 'The submission deadline must be at least 24 hours away' } } })
    await w.get('[data-testid="reopen-deadline"]').setValue('2027-01-15T17:00')
    await w.get('[data-testid="reopen-popup"] form').trigger('submit')
    await flushPromises()
    expect(w.get('[data-testid="reopen-error"]').text()).toContain('24 hours')

    const reopened = tender({ status: 'OPEN', submissionDeadline: '2027-01-15T17:00:00', bidCount: 0, invitationCount: 2 })
    vi.mocked(developerTenderApi.reopen).mockResolvedValueOnce(reopened as never)
    // Reopening invites companies: the page reads the tender and its invitations again.
    vi.mocked(developerTenderApi.one).mockResolvedValue(reopened as never)
    vi.mocked(developerTenderApi.invitations).mockResolvedValue([
      { id: 'i1', organizationId: 'o1', organizationName: 'Alpha Builders', source: 'AUTO_MATCH', createdAt: '2026-12-21T19:31:00', viewedAt: null, hasBid: false },
      { id: 'i2', organizationId: 'o2', organizationName: 'Beta Civil Works', source: 'AUTO_MATCH', createdAt: '2026-12-21T19:31:00', viewedAt: null, hasBid: false }
    ] as never)
    await w.get('[data-testid="reopen-popup"] form').trigger('submit')
    await flushPromises()
    expect(w.get('[data-testid="invitations-panel"]').text()).toContain('Alpha Builders')
    expect(w.get('[data-testid="invitations-panel"]').text()).toContain('Beta Civil Works')
    expect(developerTenderApi.reopen).toHaveBeenLastCalledWith('t1', new Date('2027-01-15T17:00').toISOString())
    expect(w.find('[data-testid="reopen-popup"]').exists()).toBe(false)
    expect(w.find('[data-testid="tender-status-OPEN"]').exists()).toBe(true)
    expect(w.find('[data-testid="reopen-open"]').exists()).toBe(false)
  })

  it('does not offer to reopen a tender whose bids were opened and read', async () => {
    vi.mocked(developerTenderApi.one).mockResolvedValue(tender({ status: 'UNDER_EVALUATION', openedAt: '2026-12-13T19:07:00', bidCount: 2 }) as never)
    vi.mocked(developerTenderApi.bids).mockResolvedValue([] as never)
    const w = await mountView()
    expect(w.find('[data-testid="reopen-open"]').exists()).toBe(false)
    expect(w.get('[data-testid="tender-status-UNDER_EVALUATION"]').text()).not.toBe('Closed, no bids')
  })

  it('does not offer a company that is already invited', async () => {
    vi.mocked(developerTenderApi.one).mockResolvedValue(tender() as never)
    vi.mocked(developerTenderApi.bids).mockResolvedValue([] as never)
    vi.mocked(developerTenderApi.invitations).mockResolvedValue([{ id: 'i1', organizationId: 'o1', organizationName: 'Alpha Builders', source: 'AUTO_MATCH' }] as never)
    vi.spyOn(api, 'get').mockResolvedValue({ data: [{ id: 'o1', name: 'Alpha Builders', type: 'CONTRACTOR' }, { id: 'o2', name: 'Beta Civil Works', type: 'CONTRACTOR' }] } as never)
    const w = await mountView()
    await w.get('[data-testid="invitations-panel"] input[type="search"]').setValue('')
    await w.get('[data-testid="invitations-panel"] input[type="search"]').trigger('keyup.enter')
    await flushPromises()
    const offered = w.get('[data-testid="invitations-panel"] ul').text()
    expect(offered).toContain('Beta Civil Works')
    expect(offered).not.toContain('Alpha Builders')
  })

  it('shows a member waiting for approval the tender and its bids, with no control that changes them', async () => {
    vi.mocked(developerTenderApi.one).mockResolvedValue(tender({ status: 'UNDER_EVALUATION', openedAt: '2026-12-10T09:00:00', evaluationMethod: 'WEIGHTED', questions: [{ id: 'q1', question: 'Is steel supplied?', organizationName: 'Alpha Builders', askedAt: '2026-12-04T10:00:00', answer: null }] }) as never)
    vi.mocked(developerTenderApi.bids).mockResolvedValue([bid('b1', 'Alpha Builders', 46500000, true)] as never)
    pendingJoinRequest.value = { id: 'j1', status: 'PENDING', organizationName: 'X' } as never
    try {
      const w = await mountView()
      expect(w.text()).toContain('Structural works')
      expect(w.get('[data-testid="bids-table"]').text()).toContain('46,500,000')
      expect(w.get('[data-testid="questions-panel"]').text()).toContain('Is steel supplied?')
      for (const id of ['award-b1', 'score-b1-open', 'reopen-open', 'publish']) expect(w.find(`[data-testid="${id}"]`).exists(), id).toBe(false)
      // The invitations table's own search stays; the box to find companies to invite does not.
      expect(w.get('[data-testid="invitations-panel"]').findAll('input:not([data-testid="table-search"])').length).toBe(0)
      expect(w.find('[data-testid="questions-panel"] form').exists()).toBe(false)
      expect(w.text()).not.toContain('tender.cancelTender')
    } finally {
      pendingJoinRequest.value = null
    }
  })
})
