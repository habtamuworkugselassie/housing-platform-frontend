import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import NotificationBell from './NotificationBell.vue'
import { notificationsApi } from '@/shared/api/notifications.api'

vi.mock('@/shared/api/notifications.api', () => ({
  notificationsApi: { list: vi.fn(), unreadCount: vi.fn(), markRead: vi.fn(), markAllRead: vi.fn() }
}))
vi.mock('@/i18n/autoText', () => ({ tr: (s: string) => s, trf: (s: string, v: Record<string, unknown> = {}) => s.replace(/\{\{(\w+)\}\}/g, (w: string, k: string) => String(v[k] ?? w)) }))
const push = vi.fn()
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }))

const api = notificationsApi as unknown as Record<string, ReturnType<typeof vi.fn>>
const N1 = { id: 'n1', title: 'Order accepted', message: 'The seller accepted PPO-1.', type: 'PURCHASE_ORDER_UPDATE', isRead: false, actionUrl: '/workspace/purchases/o1', createdAt: '2026-12-19T09:00:00' }
const N2 = { id: 'n2', title: 'Quote answered', message: 'Abay Cement sent a quote.', type: 'SYSTEM_ALERT', isRead: true, actionUrl: null, createdAt: '2026-12-18T09:00:00' }

const mountBell = (props = {}) =>
  mount(NotificationBell, { props, global: { stubs: { 'router-link': { props: ['to'], template: '<a :href="to"><slot /></a>' } } } })

/** The workspace's bell: what the platform told this account, read from the server. */
describe('NotificationBell', () => {
  beforeEach(() => {
    Object.values(api).forEach((f) => f.mockReset())
    push.mockReset()
    api.markRead.mockResolvedValue(undefined)
  })

  it('shows a dot while something is unread, and none when all is read', async () => {
    api.unreadCount.mockResolvedValue(2)
    const w = mountBell()
    await flushPromises()
    expect(w.find('[data-testid="bell-dot"]').exists()).toBe(true)

    api.unreadCount.mockResolvedValue(0)
    const quiet = mountBell()
    await flushPromises()
    expect(quiet.find('[data-testid="bell-dot"]').exists()).toBe(false)
  })

  it('lists notifications; choosing one marks it read and goes to where it is dealt with', async () => {
    api.unreadCount.mockResolvedValue(1)
    api.list.mockResolvedValue([{ ...N1 }, { ...N2 }])
    const w = mountBell()
    await flushPromises()
    await w.find('[data-testid="portal-bell"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="notification-n1"]').text()).toContain('Order accepted')
    expect(w.find('[data-testid="notification-n2"]').text()).toContain('Quote answered')

    await w.find('[data-testid="notification-n1"]').trigger('click')
    await flushPromises()
    expect(api.markRead).toHaveBeenCalledWith('n1')
    expect(push).toHaveBeenCalledWith('/workspace/purchases/o1')
    expect(w.find('[data-testid="notifications-popup"]').exists()).toBe(false)
    expect(w.find('[data-testid="bell-dot"]').exists()).toBe(false)
  })

  it('marks everything read, and shows a failure inside the pop-up', async () => {
    api.unreadCount.mockResolvedValue(1)
    api.list.mockResolvedValue([{ ...N1 }])
    api.markAllRead.mockRejectedValueOnce({ response: { data: { message: 'Try again later' } } }).mockResolvedValueOnce(undefined)
    const w = mountBell()
    await flushPromises()
    await w.find('[data-testid="portal-bell"]').trigger('click')
    await flushPromises()
    await w.find('[data-testid="notifications-read-all"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="notifications-error"]').text()).toContain('Try again later')
  })

  it('says so when there is nothing, when the list cannot be read, and points at what the portal counts as waiting', async () => {
    api.unreadCount.mockRejectedValue(new Error('offline'))
    api.list.mockResolvedValue([])
    const w = mountBell({ attention: 3, attentionTo: '/workspace' })
    await flushPromises()
    // No unread count, but the portal's own badges still light the bell.
    expect(w.find('[data-testid="bell-dot"]').exists()).toBe(true)
    await w.find('[data-testid="portal-bell"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="notifications-empty"]').exists()).toBe(true)
    expect(w.find('[data-testid="bell-attention"]').text()).toContain('3 things need your attention')

    api.list.mockRejectedValue({ response: { data: { message: 'Not signed in' } } })
    const failing = mountBell()
    await flushPromises()
    await failing.find('[data-testid="portal-bell"]').trigger('click')
    await flushPromises()
    expect(failing.find('[data-testid="notifications-error"]').text()).toContain('Not signed in')
  })

  it('lists what waits in the portal, each line leading to its page, and leaves out what has none', async () => {
    api.unreadCount.mockResolvedValue(0)
    api.list.mockResolvedValue([])
    const w = mountBell({ waiting: [{ key: 'organizations', label: 'Organizations to approve', count: 3, to: '/admin/organizations' }, { key: 'reports', label: 'Reported content to review', count: 0, to: '/admin/reports' }] })
    await flushPromises()
    expect(w.find('[data-testid="bell-dot"]').exists()).toBe(true)
    await w.find('[data-testid="portal-bell"]').trigger('click')
    await flushPromises()
    const line = w.find('[data-testid="bell-waiting-organizations"]')
    expect(line.attributes('href')).toBe('/admin/organizations')
    expect(line.text()).toContain('3')
    expect(w.find('[data-testid="bell-waiting-reports"]').exists()).toBe(false)
  })

  it('in the admin portal a notification leads only to a page of the admin portal', async () => {
    api.unreadCount.mockResolvedValue(2)
    api.list.mockResolvedValue([{ ...N1, id: 'a1', actionUrl: '/admin/refunds' }, { ...N1, id: 'a2' }])
    const w = mountBell({ within: '/admin', tone: 'admin' })
    await flushPromises()
    await w.find('[data-testid="portal-bell"]').trigger('click')
    await flushPromises()
    // One that points into the workspace is marked read and the admin stays where they are.
    await w.find('[data-testid="notification-a2"]').trigger('click')
    expect(api.markRead).toHaveBeenCalledWith('a2')
    expect(push).not.toHaveBeenCalled()
    await w.find('[data-testid="notification-a1"]').trigger('click')
    expect(push).toHaveBeenCalledWith('/admin/refunds')
  })
})
