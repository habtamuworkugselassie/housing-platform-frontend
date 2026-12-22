import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import ExhibitionSponsorshipPackagesSection from './ExhibitionSponsorshipPackagesSection.vue'
import { reservationApi } from '@/features/reservation/api/reservation.api'

vi.mock('@/features/exhibition/api/exhibition.api', () => ({
  getActiveSponsorshipPackages: vi.fn(async () => [{ id: 'p-gold', name: 'Gold', type: 'GOLD', basePrice: 900000, benefits: [] }]),
  exhibitionApi: { registerInterest: vi.fn() }
}))
vi.mock('@/features/reservation/api/reservation.api', async (orig) => {
  const actual = await orig<typeof import('@/features/reservation/api/reservation.api')>()
  return { ...actual, reservationApi: { boothMap: vi.fn() } }
})

const i18n = createI18n({
  legacy: false, globalInjection: true, locale: 'en', missingWarn: false, fallbackWarn: false,
  messages: { en: { booth: { availableCount: '{n} of {total} booths still available' } } }
})
const plan = (available: number) => ({ booths: [{ code: 'B104', status: available === 120 ? 'AVAILABLE' : 'HELD' }], counts: { AVAILABLE: available, TOTAL: 120 }, holdBusinessDays: 10 })
const el = (id: string) => document.querySelector(`[data-testid="${id}"]`) as HTMLElement | null

async function show() {
  const w = mount(ExhibitionSponsorshipPackagesSection, {
    attachTo: document.body,
    global: {
      plugins: [i18n],
      mocks: { $tr: (s: string) => s },
      stubs: { SponsorshipReservationModal: true, BoothMap: { props: ['booths'], template: '<div data-testid="booth-map">{{ booths.map((b) => b.code + ":" + b.status).join(",") }}</div>' }, ExhibitionInterestFormFields: true, SectionHeader: true, RouterLink: true }
    }
  })
  await flushPromises()
  return w
}
async function openPlan(w: Awaited<ReturnType<typeof show>>) {
  await w.find('[data-testid="open-floor-plan"]').trigger('click')
  await flushPromises()
}
async function closePlan() {
  ;(document.querySelector('[role="dialog"] button[aria-label]') as HTMLElement).click()
  await flushPromises()
}

describe('ExhibitionSponsorshipPackagesSection floor plan', () => {
  beforeEach(() => {
    vi.mocked(reservationApi.boothMap).mockReset()
    document.body.innerHTML = ''
  })

  it('reads the plan again each time it is opened, so a booth reserved since is no longer free', async () => {
    vi.mocked(reservationApi.boothMap).mockResolvedValueOnce(plan(120) as never).mockResolvedValueOnce(plan(119) as never)
    const w = await show()
    await openPlan(w)
    expect(el('floor-plan-count')!.textContent).toContain('120 of 120')
    expect(el('booth-map')!.textContent).toBe('B104:AVAILABLE')

    await closePlan()
    await openPlan(w)
    expect(reservationApi.boothMap).toHaveBeenCalledTimes(2)
    expect(el('floor-plan-count')!.textContent).toContain('119 of 120')
    expect(el('booth-map')!.textContent).toBe('B104:HELD')
    w.unmount()
  })

  it('says the plan could not be read instead of loading for ever', async () => {
    vi.mocked(reservationApi.boothMap).mockRejectedValueOnce(new Error('network'))
    const w = await show()
    await openPlan(w)
    expect(el('floor-plan-error')!.textContent).toContain('Could not load this. Check your connection and try again.')
    w.unmount()
  })
})
