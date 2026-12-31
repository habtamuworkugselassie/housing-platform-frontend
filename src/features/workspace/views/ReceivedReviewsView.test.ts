import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const get = vi.hoisted(() => vi.fn())
vi.mock('@/shared/api/client', () => ({ default: { get } }))

import ReceivedReviewsView from './ReceivedReviewsView.vue'

// Not waiting to join a company: the workspace frame that asks the server is not part of this test.
vi.mock('@/features/workspace/pendingMembership', async (orig) => ({ ...(await orig<object>()), membershipReadOnly: (await import('vue')).ref(false) }))

const stubs = { WorkspaceLayout: { template: '<div><slot /></div>' }, ReportButton: { props: ['targetType', 'targetId'], template: '<button :data-testid="`report-${targetId}`" />' } }

describe("the workspace's Reviews page", () => {
  beforeEach(() => get.mockReset())

  it('lists what customers wrote, about the company and about its properties', async () => {
    get.mockResolvedValue({
      data: [
        { id: 'r1', propertyId: null, propertyTitle: null, userName: 'Ante Z', rating: 5, comment: 'it is so cool', createdAt: '2026-12-19T10:00:00' },
        { id: 'r2', propertyId: 'p1', propertyTitle: 'Third-floor shop', userName: 'Hana T', rating: 3, comment: 'Small but central', createdAt: '2026-12-18T10:00:00' }
      ]
    })
    const w = mount(ReceivedReviewsView, { global: { stubs } })
    await flushPromises()
    expect(get).toHaveBeenCalledWith('/reviews/mine')
    expect(w.find('[data-testid="review-r1"]').text()).toContain('Ante Z')
    expect(w.find('[data-testid="review-r1"]').text()).toContain('About your company')
    expect(w.find('[data-testid="review-r2"]').text()).toContain('Third-floor shop')
    expect(w.find('[data-testid="reviews-summary"]').text()).toContain('4.0')
    // The stars and the review are in the row; the whole review is in the opened row.
    expect(w.find('[data-testid="review-r2"] [aria-label="3 / 5"]').exists()).toBe(true)
    expect(w.find('[data-testid="review-r2"]').text()).toContain('Small but central')
    await w.find('[data-testid="toggle-r2"]').trigger('click')
    expect(w.find('[data-testid="expanded-r2"]').text()).toContain('Small but central')
    // An unfair review is reported, like anywhere else: the company cannot delete it.
    expect(w.find('[data-testid="report-r1"]').exists()).toBe(true)
  })

  it('says so when there are none', async () => {
    get.mockResolvedValue({ data: [] })
    const w = mount(ReceivedReviewsView, { global: { stubs } })
    await flushPromises()
    expect(w.find('[data-testid="reviews-empty"]').exists()).toBe(true)
  })

  it('shows a failure on the page', async () => {
    get.mockRejectedValueOnce(Object.assign(new Error('refused'), { response: { data: { message: 'Not available' } } }))
    const w = mount(ReceivedReviewsView, { global: { stubs } })
    await flushPromises()
    expect(w.find('[data-testid="reviews-error"]').text()).toContain('Not available')
    expect(w.find('[data-testid="reviews-empty"]').exists()).toBe(false)
  })
})
