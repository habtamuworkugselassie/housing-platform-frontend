import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const api = vi.hoisted(() => ({ received: vi.fn(), mine: vi.fn(), setReceivedStatus: vi.fn() }))
vi.mock('../api/enquiry.api', () => ({ enquiryApi: api }))

import EnquiryList from './EnquiryList.vue'

// Not waiting to join a company: the workspace frame that asks the server is not part of this test.
vi.mock('@/features/workspace/pendingMembership', async (orig) => ({ ...(await orig<object>()), membershipReadOnly: (await import('vue')).ref(false) }))

const enquiry = (over = {}) => ({ id: 'e1', subjectType: 'PROPERTY', propertyId: 'p1', organizationId: 'o1', organizationName: 'Merit Properties PLC', subjectTitle: 'Third-floor shop', name: 'Hana', email: 'hana@example.com', phoneNumber: '+251911000000', message: 'Is it still available?', status: 'NEW', pageUrl: null, locale: 'en', createdAt: '2026-12-19T10:00:00', updatedAt: '2026-12-19T10:00:00', ...over })
const page = (content: unknown[], totalPages = 1) => ({ content, totalPages, totalElements: content.length, number: 0, size: 20 })

describe('enquiries in the workspace', () => {
  beforeEach(() => Object.values(api).forEach((f) => f.mockReset()))

  it('shows a company what it was asked, by whom, and how to reply', async () => {
    api.received.mockResolvedValue(page([enquiry()]))
    const w = mount(EnquiryList, { props: { mode: 'received' } })
    await flushPromises()
    const card = w.find('[data-testid="enquiry-e1"]')
    expect(card.text()).toContain('Third-floor shop')
    expect(card.text()).toContain('Is it still available?')
    expect(card.find('a[href="mailto:hana@example.com"]').exists()).toBe(true)
    expect(card.find('a[href="tel:+251911000000"]').exists()).toBe(true)
  })

  it('lets the company mark an enquiry as answered and tells the page', async () => {
    api.received.mockResolvedValue(page([enquiry()]))
    api.setReceivedStatus.mockResolvedValue(enquiry({ status: 'CONTACTED' }))
    const w = mount(EnquiryList, { props: { mode: 'received' } })
    await flushPromises()
    await w.find('[data-testid="enquiry-contacted-e1"]').trigger('click')
    await flushPromises()
    expect(api.setReceivedStatus).toHaveBeenCalledWith('e1', 'CONTACTED')
    expect(w.find('[data-testid="enquiry-status-e1"]').text()).toBe('Answered')
    expect(w.emitted('changed')).toBeTruthy()
  })

  it('takes an answered enquiry out of the list of new ones', async () => {
    api.received.mockResolvedValueOnce(page([enquiry()])) // everything
    api.received.mockResolvedValueOnce(page([enquiry(), enquiry({ id: 'e2' })])) // the new ones
    api.received.mockResolvedValueOnce(page([enquiry({ id: 'e2' })])) // the new ones, read again
    api.setReceivedStatus.mockResolvedValue(enquiry({ status: 'CONTACTED' }))
    const w = mount(EnquiryList, { props: { mode: 'received' } })
    await flushPromises()
    await w.find('[data-testid="enquiries-filter-NEW"]').trigger('click')
    await flushPromises()
    await w.find('[data-testid="enquiry-contacted-e1"]').trigger('click')
    await flushPromises()
    expect(api.received).toHaveBeenCalledTimes(3)
    expect(api.received).toHaveBeenLastCalledWith({ status: 'NEW', page: 0 })
    expect(w.find('[data-testid="enquiry-e1"]').exists()).toBe(false)
    expect(w.find('[data-testid="enquiry-e2"]').exists()).toBe(true)
  })

  it('steps back a page when the last enquiry of a filtered page is answered', async () => {
    api.received.mockResolvedValue(page([enquiry()], 2))
    api.setReceivedStatus.mockResolvedValue(enquiry({ status: 'CONTACTED' }))
    const w = mount(EnquiryList, { props: { mode: 'received' } })
    await flushPromises()
    await w.find('[data-testid="enquiries-filter-NEW"]').trigger('click')
    await flushPromises()
    await w.find('[data-testid="table-next"]').trigger('click')
    await flushPromises()
    await w.find('[data-testid="enquiry-contacted-e1"]').trigger('click')
    await flushPromises()
    expect(api.received).toHaveBeenLastCalledWith({ status: 'NEW', page: 0 })
  })

  it('does not read the list again when no status filter is on', async () => {
    api.received.mockResolvedValue(page([enquiry()]))
    api.setReceivedStatus.mockResolvedValue(enquiry({ status: 'CONTACTED' }))
    const w = mount(EnquiryList, { props: { mode: 'received' } })
    await flushPromises()
    await w.find('[data-testid="enquiry-contacted-e1"]').trigger('click')
    await flushPromises()
    expect(api.received).toHaveBeenCalledTimes(1)
  })

  it('filters by status', async () => {
    api.received.mockResolvedValue(page([]))
    const w = mount(EnquiryList, { props: { mode: 'received' } })
    await flushPromises()
    await w.find('[data-testid="enquiries-filter-NEW"]').trigger('click')
    await flushPromises()
    expect(api.received).toHaveBeenLastCalledWith({ status: 'NEW', page: 0 })
  })

  it('reaches every page the server has, keeping the status', async () => {
    api.received.mockResolvedValue(page([enquiry()], 3))
    const w = mount(EnquiryList, { props: { mode: 'received' } })
    await flushPromises()
    await w.find('[data-testid="enquiries-filter-NEW"]').trigger('click')
    await flushPromises()
    await w.find('[data-testid="table-next"]').trigger('click')
    await flushPromises()
    expect(api.received).toHaveBeenLastCalledWith({ status: 'NEW', page: 1 })
  })

  it('shows a sender their own enquiries, without the company tools', async () => {
    api.mine.mockResolvedValue(page([enquiry({ status: 'CONTACTED' })]))
    const w = mount(EnquiryList, { props: { mode: 'mine' } })
    await flushPromises()
    expect(api.received).not.toHaveBeenCalled()
    const card = w.find('[data-testid="enquiry-e1"]')
    expect(card.text()).toContain('Merit Properties PLC')
    // The whole question and what happens next are in the opened row.
    await w.find('[data-testid="toggle-e1"]').trigger('click')
    expect(w.find('[data-testid="expanded-e1"]').text()).toContain('marked it as answered')
    expect(w.find('[data-testid="expanded-e1"]').text()).toContain('Is it still available?')
    expect(w.find('[data-testid="enquiry-close-e1"]').exists()).toBe(false)
    expect(w.find('[data-testid="enquiries-filter-NEW"]').exists()).toBe(false)
  })

  it('shows a failure in the list, not in an alert', async () => {
    api.received.mockRejectedValue({ response: { data: { message: 'Enquiries are received by a company. This account has none.' } } })
    const w = mount(EnquiryList, { props: { mode: 'received' } })
    await flushPromises()
    expect(w.find('[data-testid="enquiries-error"]').text()).toContain('This account has none')
  })
})
