import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createI18n } from 'vue-i18n'
import SponsorshipReservationForm from './SponsorshipReservationForm.vue'
import { reservationApi } from '@/features/reservation/api/reservation.api'

vi.mock('@/features/reservation/api/reservation.api', async (orig) => {
  const actual = await orig<typeof import('@/features/reservation/api/reservation.api')>()
  return { ...actual, reservationApi: { reserve: vi.fn(), updateOwn: vi.fn(), openReservation: vi.fn().mockResolvedValue(null), boothMap: vi.fn().mockResolvedValue({ booths: [{ code: 'B104', block: 'B', col: 3, row: 2, boothType: 'CORNER', sizeSqm: 9, status: 'AVAILABLE' }], counts: { AVAILABLE: 119, TOTAL: 120 }, holdBusinessDays: 10 }) } }
})
vi.mock('@/utils/analytics', () => ({ trackEvent: vi.fn() }))

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })
const gold = { id: 'p-gold', name: 'Tier 2 · Gold', basePrice: 900000, type: 'GOLD' }

function mountForm(pkg: Record<string, unknown> | null = gold) {
  return mount(SponsorshipReservationForm, { props: { pkg, source: 'test' }, global: { plugins: [createPinia(), i18n] } })
}

describe('SponsorshipReservationForm', () => {
  beforeEach(() => vi.mocked(reservationApi.reserve).mockReset())

  it('shows the chosen package and validates before sending', async () => {
    const w = mountForm()
    expect(w.text()).toContain('Tier 2 · Gold')
    await w.find('[data-testid="reservation-form"]').trigger('submit')
    expect(reservationApi.reserve).not.toHaveBeenCalled()
    expect(w.text()).toContain('reservation.errors.company')
  })

  it('reserves and shows the reference and bank accounts', async () => {
    vi.mocked(reservationApi.reserve).mockResolvedValue({
      reference: 'RSV-K7M2PX', packageName: 'Tier 2 · Gold', amount: 900000, currency: 'ETB', status: 'REQUESTED', email: 'sara@noah.et',
      bankAccounts: [{ bank: 'Commercial Bank of Ethiopia', number: '1000314847467' }], payee: 'Dream Team Trading PLC', boothCodes: ['B104'], boothsIncluded: 2, depositAmount: 75000, checkoutAvailable: true
    })
    const w = mountForm()
    await flushPromises()
    await w.find('g.booth').trigger('click')
    expect(w.find('g.booth').attributes('aria-pressed')).toBe('true')
    expect(w.find('[data-testid="picked-booths"]').exists()).toBe(true)
    await w.find('input[autocomplete="organization"]').setValue('Noah Real Estate')
    await w.find('input[autocomplete="name"]').setValue('Sara Tesfaye')
    await w.find('input[type="email"]').setValue('sara@noah.et')
    await w.find('[data-testid="reservation-form"]').trigger('submit')
    await flushPromises()
    expect(reservationApi.reserve).toHaveBeenCalledWith(expect.objectContaining({ sponsorshipId: 'p-gold', company: 'Noah Real Estate', contactName: 'Sara Tesfaye', email: 'sara@noah.et', locale: 'en', source: 'test', boothCodes: ['B104'] }))
    expect(w.find('[data-testid="held-booths"]').exists()).toBe(true)
    expect(w.find('[data-testid="pay-deposit-link"]').attributes('href')).toBe('/reserve/RSV-K7M2PX?email=sara%40noah.et')
    expect(w.find('[data-testid="reservation-reference"]').text()).toBe('RSV-K7M2PX')
    expect(w.text()).toContain('1000314847467')
    expect(w.emitted('reserved')).toBeTruthy()
  })

  it('reads the plan again when a reservation is refused, so a booth taken meanwhile is no longer picked or free', async () => {
    vi.mocked(reservationApi.reserve).mockRejectedValueOnce({ response: { status: 409, data: { message: 'Booth B104 is no longer available' } } })
    const w = mountForm()
    await flushPromises()
    await w.find('g.booth').trigger('click')
    expect(w.find('[data-testid="picked-booths"]').exists()).toBe(true)
    await w.find('input[autocomplete="organization"]').setValue('Noah Real Estate')
    await w.find('input[autocomplete="name"]').setValue('Sara Tesfaye')
    await w.find('input[type="email"]').setValue('sara@noah.et')
    vi.mocked(reservationApi.boothMap).mockResolvedValueOnce({ booths: [{ code: 'B104', block: 'B', col: 3, row: 2, boothType: 'CORNER', sizeSqm: 9, status: 'HELD' }], counts: { AVAILABLE: 118, TOTAL: 120 }, holdBusinessDays: 10 } as any)
    await w.find('[data-testid="reservation-form"]').trigger('submit')
    await flushPromises()
    expect(w.text()).toContain('Booth B104 is no longer available')
    expect(w.find('g.booth').classes()).toContain('held')
    expect(w.find('[data-testid="picked-booths"]').exists()).toBe(false)
    // Still the form, with what was typed, to pick another booth and send again.
    expect((w.find('input[type="email"]').element as HTMLInputElement).value).toBe('sara@noah.et')
  })

  it('offers to update the reservation the organization already holds', async () => {
    vi.mocked(reservationApi.reserve).mockRejectedValueOnce({ response: { status: 409, data: { message: 'exists', details: { existingReference: 'RSV-OLD001', existingEmail: 'sara@noah.et', existingPackageName: 'Silver', existingStatus: 'REQUESTED', existingBoothCodes: ['B104'] } } } })
    vi.mocked(reservationApi.updateOwn).mockResolvedValue({
      reference: 'RSV-OLD001', packageName: 'Tier 2 · Gold', amount: 900000, currency: 'ETB', status: 'REQUESTED', email: 'sara@noah.et',
      bankAccounts: [], payee: 'Dream Team Trading PLC', boothCodes: [], boothsIncluded: 2, depositAmount: 0, checkoutAvailable: false
    } as any)
    const w = mountForm()
    await flushPromises()
    await w.find('input[autocomplete="organization"]').setValue('Noah Real Estate')
    await w.find('input[autocomplete="name"]').setValue('Sara')
    await w.find('input[type="email"]').setValue('sara@noah.et')
    await w.find('[data-testid="reservation-form"]').trigger('submit')
    await flushPromises()
    const box = w.find('[data-testid="existing-reservation"]')
    expect(box.exists()).toBe(true)
    expect(w.find('[data-testid="open-existing"]').attributes('href')).toContain('/reserve/RSV-OLD001?email=sara%40noah.et')
    await w.find('[data-testid="update-existing"]').trigger('click')
    await flushPromises()
    expect(reservationApi.updateOwn).toHaveBeenCalledWith('RSV-OLD001', 'sara@noah.et', expect.objectContaining({ sponsorshipId: 'p-gold' }))
    expect(w.find('[data-testid="reservation-reference"]').text()).toBe('RSV-OLD001')
  })

  it('edits the reservation on file: booths preselected, submit updates it', async () => {
    vi.mocked(reservationApi.updateOwn).mockResolvedValue({
      reference: 'RSV-OLD001', packageName: 'Tier 2 · Gold', amount: 900000, currency: 'ETB', status: 'REQUESTED', email: 'sara@noah.et',
      bankAccounts: [], payee: 'Dream Team Trading PLC', boothCodes: ['B104'], boothsIncluded: 2, depositAmount: 0, checkoutAvailable: false
    } as any)
    const existing = { reference: 'RSV-OLD001', email: 'sara@noah.et', sponsorshipId: 'p-gold', status: 'REQUESTED', editable: true, boothCodes: ['B104'], company: 'Noah Real Estate', contactName: 'Sara', phone: '0911' }
    const w = mount(SponsorshipReservationForm, { props: { pkg: gold, source: 'test', existing, prefill: { company: 'Noah Real Estate', contactName: 'Sara', email: 'sara@noah.et' } }, global: { plugins: [createPinia(), i18n] } })
    await flushPromises()
    expect(w.find('[data-testid="editing-existing"]').exists()).toBe(true)
    expect(w.find('g.booth').attributes('aria-pressed')).toBe('true')
    expect(w.find('[data-testid="reservation-submit"]').text()).toBe('reservation.existing.submitUpdate')
    await w.find('[data-testid="reservation-form"]').trigger('submit')
    await flushPromises()
    expect(reservationApi.reserve).not.toHaveBeenCalled()
    expect(reservationApi.updateOwn).toHaveBeenCalledWith('RSV-OLD001', 'sara@noah.et', expect.objectContaining({ sponsorshipId: 'p-gold', boothCodes: ['B104'] }))
    expect(w.find('[data-testid="reservation-reference"]').text()).toBe('RSV-OLD001')
  })

  it('finds the reservation behind the email and asks the page to load it', async () => {
    vi.useFakeTimers()
    vi.mocked(reservationApi.openReservation).mockResolvedValue({ reference: 'RSV-OLD001', email: 'sara@noah.et', sponsorshipId: 'p-gold', status: 'REQUESTED', editable: true, boothCodes: [] } as any)
    const w = mountForm()
    await w.find('input[type="email"]').setValue('sara@noah.et')
    await vi.advanceTimersByTimeAsync(500)
    vi.useRealTimers()
    await flushPromises()
    expect(reservationApi.openReservation).toHaveBeenCalledWith('sara@noah.et')
    expect(w.emitted('existing-found')?.[0]?.[0]).toMatchObject({ reference: 'RSV-OLD001' })
    vi.mocked(reservationApi.openReservation).mockResolvedValue(null)
  })

  it('refuses to send without a package', async () => {
    const w = mountForm(null)
    await w.find('input[autocomplete="organization"]').setValue('Noah')
    await w.find('input[autocomplete="name"]').setValue('Sara')
    await w.find('input[type="email"]').setValue('sara@noah.et')
    await w.find('[data-testid="reservation-form"]').trigger('submit')
    expect(reservationApi.reserve).not.toHaveBeenCalled()
    expect(w.text()).toContain('reservation.errors.package')
  })

  it('starts from an invitation prefill and sends the organization id', async () => {
    vi.mocked(reservationApi.reserve).mockResolvedValue({ reference: 'RSV-PRE001', email: 'hana@abay.et', packageName: 'Gold', boothCodes: [], boothsIncluded: 2, bankAccounts: [], payee: 'Dream Team Trading PLC' } as any)
    const w = mount(SponsorshipReservationForm, {
      props: { pkg: { id: 'p1', name: 'Gold', basePrice: 900000, type: 'GOLD' }, prefill: { organizationId: 'o1', company: 'Abay Steel PLC', contactName: 'Hana', email: 'hana@abay.et' } },
      global: { plugins: [i18n], stubs: { OrganizationLookup: { props: ['modelValue', 'initialName'], template: '<div data-testid="org-stub">{{ initialName }}</div>' }, BoothMap: true } }
    })
    await flushPromises()
    expect(w.find('[data-testid="org-stub"]').text()).toBe('Abay Steel PLC')
    await w.find('form').trigger('submit.prevent')
    await flushPromises()
    expect(reservationApi.reserve).toHaveBeenCalledWith(expect.objectContaining({ organizationId: 'o1', company: 'Abay Steel PLC', email: 'hana@abay.et' }))
  })
})
