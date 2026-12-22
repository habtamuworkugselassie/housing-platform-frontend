import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import TenderDetailView from './TenderDetailView.vue'
import { tenderApi, bidApi } from '../api/tender.api'

vi.mock('../api/tender.api', async (orig) => {
  const actual = await orig<typeof import('../api/tender.api')>()
  return { ...actual, tenderApi: { ...actual.tenderApi, detail: vi.fn() }, bidApi: { ...actual.bidApi, ask: vi.fn() } }
})
vi.mock('@/shared/composables/useDynamicSeo', () => ({ useDynamicSeo: () => {} }))

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })

const base = {
  id: 't1', reference: 'TND-2026-ABC123', developer: { id: 'd1', name: 'Ayat Real Estate', type: 'REAL_ESTATE_COMPANY', city: 'Addis Ababa', logoUrl: null, verified: true, verificationLevel: 'FULL', sample: false, averageRating: null, reviewCount: 0 },
  categoryId: 'c', categorySlug: 'services-structural', categoryNameEn: 'Structural and civil works', categoryNameAm: null, title: 'Structural works, Bole G+7', scopeEn: 'Frame for a G+7 block.', scopeAm: null,
  siteLocation: 'Bole', region: 'Addis Ababa', latitude: null, longitude: null, projectId: null, budgetMin: null, budgetMax: null, currency: 'ETB', budgetVisible: false,
  eligibleOrgTypes: ['CONTRACTOR'], minVerification: 'HALF', requiredDocuments: ['Licence'], visibility: 'PUBLIC', evaluationMethod: 'LOWEST_PRICE', weightPrice: 100, weightExperience: 0, weightDuration: 0, weightQuality: 0,
  status: 'OPEN', publishedAt: '2026-12-01T09:00:00', questionsDeadline: '2026-12-20T09:00:00', submissionDeadline: '2099-01-10T09:00:00', openingAt: '2099-01-10T09:00:00', expectedAwardAt: null, openedAt: null, awardedAt: null, awardedBidId: null, awardedTo: null, awardReason: null, cancelReason: null,
  acceptingBids: true, bidCount: 0, invitationCount: 3, viewCount: 10, documents: [{ id: 'doc1', fileName: 'drawings.pdf', contentType: 'application/pdf', caption: null, url: '/api/v1/market/tenders/t1/documents/doc1' }],
  questions: [{ id: 'q1', organizationName: null, mine: false, question: 'Is the crane supplied?', answer: 'No.', askedAt: '2026-12-02T10:00:00', answeredAt: '2026-12-03T10:00:00', published: true }],
  eligibility: null, myBid: null, createdAt: '2026-12-01T09:00:00', updatedAt: '2026-12-01T09:00:00'
}

function mountAt(ref = 'TND-2026-ABC123') {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/marketplace/tenders/:reference', component: TenderDetailView }, { path: '/login', name: 'Login', component: { template: '<div />' } }, { path: '/:pathMatch(.*)*', component: { template: '<div />' } }] })
  return router.push(`/marketplace/tenders/${ref}`).then(() => mount(TenderDetailView, { global: { plugins: [createPinia(), i18n, router] } }))
}

describe('TenderDetailView', () => {
  beforeEach(() => {
    vi.mocked(tenderApi.detail).mockResolvedValue({ ...base, eligibility: { signedIn: false, hasOrganization: false, typeEligible: false, verificationEligible: false, invited: false, owner: false, canBid: false, reason: 'Sign in with a company account to bid' } } as never)
  })

  it('shows scope, documents, published Q&A and a disabled bid button with the reason for visitors', async () => {
    const w = await mountAt()
    await flushPromises()
    expect(w.text()).toContain('Structural works, Bole G+7')
    expect(w.text()).toContain('drawings.pdf')
    expect(w.find('[data-testid="qa"]').text()).toContain('Is the crane supplied?')
    expect(w.find('[data-testid="submit-bid-disabled"]').exists()).toBe(true)
    expect(w.find('[data-testid="bid-reason"]').text()).toContain('Sign in with a company account')
    expect(w.find('[data-testid="timeline"]').findAll('li')).toHaveLength(5)
    expect(w.find('[data-testid="question-input"]').exists()).toBe(false)
  })

  it('offers the bid wizard and the question form to an eligible bidder', async () => {
    vi.mocked(tenderApi.detail).mockResolvedValue({ ...base, eligibility: { signedIn: true, hasOrganization: true, typeEligible: true, verificationEligible: true, invited: true, owner: false, canBid: true, reason: null } } as never)
    vi.mocked(bidApi.ask).mockResolvedValue({ ...base, questions: [...base.questions, { id: 'q2', organizationName: null, mine: true, question: 'Site access?', answer: null, askedAt: '2026-12-04T10:00:00', answeredAt: null, published: false }], eligibility: { signedIn: true, hasOrganization: true, typeEligible: true, verificationEligible: true, invited: true, owner: false, canBid: true, reason: null } } as never)
    const w = await mountAt()
    await flushPromises()
    expect(w.find('[data-testid="submit-bid"]').attributes('href')).toContain('/workspace/bids/t1')
    expect(w.find('[data-testid="eligibility"]').findAll('.text-green-600')).toHaveLength(5)
    await w.find('[data-testid="question-input"]').setValue('Site access?')
    await w.find('[data-testid="qa"] form').trigger('submit')
    await flushPromises()
    expect(bidApi.ask).toHaveBeenCalledWith('t1', 'Site access?')
    expect(w.find('[data-testid="qa"]').text()).toContain('Site access?')
  })

  it('says beside the form that a question was not sent, and keeps the tender and the question', async () => {
    vi.mocked(tenderApi.detail).mockResolvedValue({ ...base, eligibility: { signedIn: true, hasOrganization: true, typeEligible: true, verificationEligible: true, invited: true, owner: false, canBid: true, reason: null } } as never)
    vi.mocked(bidApi.ask).mockReset()
    vi.mocked(bidApi.ask).mockRejectedValueOnce({ response: { data: { message: 'Questions are closed for this tender' } } })
    const w = await mountAt()
    await flushPromises()
    await w.find('[data-testid="question-input"]').setValue('Site access?')
    await w.find('[data-testid="qa"] form').trigger('submit')
    await flushPromises()
    expect(w.find('[data-testid="question-error"]').text()).toBe('Questions are closed for this tender')
    // The page is still the tender, not an error in its place, and the question can be sent again.
    expect(w.text()).toContain('Structural works, Bole G+7')
    expect((w.find('[data-testid="question-input"]').element as HTMLInputElement).value).toBe('Site access?')

    vi.mocked(bidApi.ask).mockResolvedValueOnce({ ...base, questions: [], eligibility: { signedIn: true, hasOrganization: true, typeEligible: true, verificationEligible: true, invited: true, owner: false, canBid: true, reason: null } } as never)
    await w.find('[data-testid="qa"] form').trigger('submit')
    await flushPromises()
    expect(w.find('[data-testid="question-error"]').exists()).toBe(false)
    expect((w.find('[data-testid="question-input"]').element as HTMLInputElement).value).toBe('')
  })
})
