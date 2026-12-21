import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import ReviewSection from './ReviewSection.vue'
import api from '@/shared/api/client'
import { useAuthStore } from '@/features/auth'

vi.mock('@/shared/api/client', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
  mediaUrl: (u: string) => u,
  sanitizeProfileImageUrl: (u: string) => u
}))
vi.mock('@/shared/dialogs', () => ({ confirmDialog: vi.fn(async () => true), notify: vi.fn() }))
vi.mock('./ReportButton.vue', () => ({ default: { template: '<span />' } }))

const http = api as unknown as Record<'get' | 'post' | 'put' | 'delete', ReturnType<typeof vi.fn>>
const review = (id: string, rating: number, userId = 'someone') => ({ id, rating, comment: `Review ${id}`, userId, userName: 'A', createdAt: '2026-12-01T00:00:00Z' })

/** The page's totals are those of the first read: three reviews, 4.0 on average. */
async function show(list: unknown[] | Error) {
  if (list instanceof Error) http.get.mockRejectedValueOnce(list)
  else http.get.mockResolvedValueOnce({ data: list })
  const pinia = createPinia()
  setActivePinia(pinia)
  const auth = useAuthStore()
  auth.$patch({ token: 't', user: { id: 'me', firstName: 'Me', roles: [], scopes: [] } } as never)
  const w = mount(ReviewSection, {
    props: { targetType: 'property', targetId: 'p1', averageRating: 4, reviewCount: 3 },
    global: { plugins: [pinia], mocks: { $t: (k: string) => (k === 'common.reviews' ? 'Reviews' : k), $tr: (s: string) => s } }
  })
  await flushPromises()
  return w
}
const count = (w: ReturnType<typeof mount>) => w.find('[data-testid="review-count"]').text()
const average = (w: ReturnType<typeof mount>) => w.find('[data-testid="review-average"]').text()

/**
 * After a review is added, changed or deleted the heading says what is true now. The totals the
 * page handed over are not enough: the server keeps a property for some minutes, so reading it
 * again returns the count and the average from before the review.
 */
describe('ReviewSection totals', () => {
  beforeEach(() => {
    Object.values(http).forEach((f) => f.mockReset())
    localStorage.clear()
  })

  it('counts a new review and works it into the average at once, and clears the form', async () => {
    const w = await show([review('r1', 5), review('r2', 3)])
    expect(count(w)).toBe('2')
    expect(average(w)).toBe('4.0')

    http.post.mockResolvedValueOnce({ data: review('r3', 1, 'me') })
    const stars = w.findAll('button.focus\\:outline-none')
    await stars[0].trigger('click')
    await w.find('textarea').setValue('Not good')
    await w.findAll('button').find((b) => b.text() === 'Submit Review')!.trigger('click')
    await flushPromises()

    expect(http.post).toHaveBeenCalledTimes(1)
    expect(count(w)).toBe('3')
    expect(average(w)).toBe('3.0')
    expect(w.emitted('review-added')).toHaveLength(1)
    // One review each: the form gives way to the note, so it cannot be sent twice.
    expect(w.text()).toContain('You have already submitted a review')
  })

  it('takes a deleted review out of the count and the average', async () => {
    const w = await show([review('r1', 5, 'me'), review('r2', 3)])
    http.delete.mockResolvedValueOnce({})
    await w.findAll('button').find((b) => b.text() === 'Delete')!.trigger('click')
    await flushPromises()
    expect(count(w)).toBe('1')
    expect(average(w)).toBe('3.0')
    expect(w.findAll('button').some((b) => b.text() === 'Submit Review')).toBe(true)
  })

  it('shows no stars once the last review is deleted', async () => {
    const w = await show([review('r1', 5, 'me')])
    http.delete.mockResolvedValueOnce({})
    await w.findAll('button').find((b) => b.text() === 'Delete')!.trigger('click')
    await flushPromises()
    expect(count(w)).toBe('0')
    expect(w.find('[data-testid="review-average"]').exists()).toBe(false)
  })

  it('says the reviews could not be read instead of "No reviews yet", and keeps the page\'s totals', async () => {
    const w = await show(new Error('network'))
    expect(w.find('[data-testid="reviews-load-error"]').text()).toBe('Could not load reviews.')
    expect(w.text()).not.toContain('No reviews yet')
    expect(count(w)).toBe('3')
    expect(average(w)).toBe('4.0')
  })

  it('keeps the totals and says why when a review is not accepted', async () => {
    const w = await show([review('r1', 5), review('r2', 3)])
    http.post.mockRejectedValueOnce({ response: { data: { message: 'You have already reviewed this property' } } })
    await w.findAll('button.focus\\:outline-none')[4].trigger('click')
    await w.findAll('button').find((b) => b.text() === 'Submit Review')!.trigger('click')
    await flushPromises()
    expect(w.text()).toContain('You have already reviewed this property')
    expect(count(w)).toBe('2')
    expect(w.emitted('review-added')).toBeUndefined()
  })
})
