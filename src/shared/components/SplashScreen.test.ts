import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const get = vi.fn()
vi.mock('@/shared/api/client', () => ({
  default: { get: (...a: unknown[]) => get(...a) },
  api: { get: (...a: unknown[]) => get(...a) },
  mediaUrl: (u: string) => u
}))

import SplashScreen from './SplashScreen.vue'

const mountSplash = () =>
  mount(SplashScreen, {
    props: { autoDismissMs: 0 },
    global: { mocks: { $t: (k: string) => k }, stubs: { SampleBadge: true } }
  })

/**
 * The opening screen draws the company's logo, then the logos of the top sponsors. Which sponsors
 * those are is the server's answer (Exclusive and Platinum/Premium), not a list here.
 */
describe('SplashScreen', () => {
  beforeEach(() => get.mockReset())

  it('draws the logo and then each sponsor the server names, one after the other', async () => {
    get.mockResolvedValueOnce({
      data: [
        { id: 'a', name: 'Exclusive Co', logoUrl: '/a.png', sponsorshipType: 'EXCLUSIVE' },
        { id: 'b', name: 'Platinum Co', sponsorshipType: 'PLATINUM' }
      ]
    })
    const wrapper = mountSplash()
    await flushPromises()

    expect(get).toHaveBeenCalledWith('/sponsorships/splash-organizations')
    // Our logo: the mark's three bars and the name.
    expect(wrapper.findAll('.brand-logo-draw__bar')).toHaveLength(3)
    expect(wrapper.find('.brand-logo-draw').attributes('aria-label')).toBe('Ethio Build Connect')

    const sponsors = wrapper.findAll('.splash-screen__sponsor')
    expect(sponsors.map((s) => s.find('.splash-screen__name').text())).toEqual(['Exclusive Co', 'Platinum Co'])
    // Each has a frame to trace and something to uncover, and starts after the one before.
    sponsors.forEach((s) => {
      expect(s.find('.splash-screen__frame rect').exists()).toBe(true)
      expect(s.find('.splash-screen__mark').exists()).toBe(true)
    })
    const delays = sponsors.map((s) => parseInt(s.attributes('style')!.match(/--draw-delay:\s*(\d+)ms/)![1]))
    expect(delays[0]).toBeGreaterThanOrEqual(1000)
    expect(delays[1]).toBeGreaterThan(delays[0])
  })

  it('shows the Exclusive sponsors when the server does not have the new address yet', async () => {
    get.mockRejectedValueOnce(new Error('404'))
    get.mockResolvedValueOnce({ data: [{ id: 'a', name: 'Exclusive Co' }] })
    const wrapper = mountSplash()
    await flushPromises()

    expect(get).toHaveBeenLastCalledWith('/sponsorships/exclusive-organizations')
    expect(wrapper.findAll('.splash-screen__sponsor')).toHaveLength(1)
  })
})
