import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createI18n } from 'vue-i18n'
import ExhibitorPortalView from './ExhibitorPortalView.vue'
import { exhibitorApi } from '../api/exhibitor.api'
import { reservationApi } from '@/features/reservation/api/reservation.api'
import { pendingJoinRequest } from '@/features/workspace/pendingMembership'

vi.mock('../api/exhibitor.api', async (orig) => {
  const actual = await orig<typeof import('../api/exhibitor.api')>()
  return { ...actual, exhibitorApi: { myOrganization: vi.fn(), mySponsorships: vi.fn(), updateProfile: vi.fn(), uploadDocument: vi.fn(), upload: vi.fn(), remove: vi.fn(), pendingMedia: vi.fn(), review: vi.fn() } }
})
vi.mock('@/features/reservation/api/reservation.api', async (orig) => {
  const actual = await orig<typeof import('@/features/reservation/api/reservation.api')>()
  return { ...actual, reservationApi: { mine: vi.fn() } }
})

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })
const org = (o: Record<string, unknown> = {}) => ({
  id: 'o1', name: 'Abay Steel PLC', type: 'SUPPLIER', status: 'APPROVED', address: null, city: 'Addis Ababa', country: 'Ethiopia', description: 'Steel for builders',
  email: 'hana@abay.et', website: null, facebookUrl: null, instagramUrl: null, linkedinUrl: null, twitterUrl: null, youtubeUrl: null,
  phoneNumbers: [{ countryCode: '+251', number: '0911000000' }], logoUrl: null, sponsorshipType: 'SILVER',
  media: [
    { id: 'm1', url: '/api/v1/uploads/organizations/o1/logo.png', caption: null, displayOrder: 0, isPrimary: true, mediaKind: 'LOGO', reviewStatus: 'PENDING', reviewNote: null },
    { id: 'm2', url: '/api/v1/uploads/organizations/o1/a.jpg', caption: null, displayOrder: 1, isPrimary: false, mediaKind: 'IMAGE', reviewStatus: 'REJECTED', reviewNote: 'Too blurry' }
  ],
  ...o
})
const mountView = () => mount(ExhibitorPortalView, { global: { plugins: [createPinia(), i18n], stubs: { RouterLink: { template: '<a><slot /></a>' }, CompanyTinPanel: true, OsmMapPicker: true } } })

describe('ExhibitorPortalView', () => {
  beforeEach(() => {
    vi.mocked(exhibitorApi.myOrganization).mockReset()
    vi.mocked(exhibitorApi.updateProfile).mockReset()
    vi.mocked(exhibitorApi.upload).mockReset()
    vi.mocked(reservationApi.mine).mockResolvedValue([
      { reference: 'RSV-K7M2PX', packageName: 'Tier 3 · Silver', packageType: 'SILVER', amount: 450000, amountPaid: 75000, currency: 'ETB', status: 'DEPOSIT_PAID', boothCodes: ['B104'], boothsIncluded: 1, email: 'hana@abay.et', paidAt: null }
    ])
  })

  it('shows a pending member the company but disables every edit until the admin approves', async () => {
    vi.mocked(exhibitorApi.myOrganization).mockResolvedValue(org() as any)
    pendingJoinRequest.value = { id: 'j1', organizationId: 'o1', userId: 'u1', status: 'PENDING' } as any
    try {
      const w = mountView()
      await flushPromises()
      expect(w.find('[data-testid="profile-summary"]').text()).toContain('hana@abay.et')
      expect(w.find('[data-testid="read-only-notice"]').exists()).toBe(true)
      expect((w.find('[data-testid="company-editable"]').element as HTMLFieldSetElement).disabled).toBe(true)
    } finally {
      pendingJoinRequest.value = null
    }
    const w = mountView()
    await flushPromises()
    expect(w.find('[data-testid="read-only-notice"]').exists()).toBe(false)
    expect((w.find('[data-testid="company-editable"]').element as HTMLFieldSetElement).disabled).toBe(false)
  })

  it('shows the organization, its reservation and the review state of each upload', async () => {
    vi.mocked(exhibitorApi.myOrganization).mockResolvedValue(org() as any)
    const w = mountView()
    await flushPromises()
    expect(w.find('[data-testid="exhibitor-header"]').text()).toContain('Abay Steel PLC')
    expect(w.find('[data-testid="org-status"]').text()).toContain('exhibitor.live')
    expect(w.find('[data-testid="reservations"]').text()).toContain('RSV-K7M2PX')
    expect(w.find('[data-testid="reservations"]').text()).toContain('booth.picked')
    expect(w.find('[data-testid="media-m1"] [data-testid="review-chip"]').text()).toBe('exhibitor.review.PENDING')
    expect(w.find('[data-testid="media-m2"]').text()).toContain('Too blurry')
    // The profile form is in a pop-up; the page shows a summary and the button that opens it.
    expect(w.find('[data-testid="description"]').exists()).toBe(false)
    expect(w.find('[data-testid="profile-summary"]').text()).toContain('hana@abay.et')
    expect(w.find('[data-testid="profile-summary"]').text()).toContain('0911000000')
    await w.find('[data-testid="profile-edit-open"]').trigger('click')
    expect((w.find('[data-testid="description"]').element as HTMLTextAreaElement).value).toBe('Steel for builders')
  })

  it('shows the current sponsorship and offers nothing to pay on a cancelled reservation', async () => {
    vi.mocked(exhibitorApi.myOrganization).mockResolvedValue(org() as any)
    vi.mocked(reservationApi.mine).mockResolvedValue([
      { reference: 'RSV-OLD001', packageName: 'Exclusive Sponsor', packageType: 'EXCLUSIVE', amount: 5000000, amountPaid: 0, currency: 'ETB', status: 'CANCELLED', boothCodes: [], boothsIncluded: 6, email: 'hana@abay.et', paidAt: null },
      { reference: 'RSV-NEW002', packageName: 'Tier 3 · Silver', packageType: 'SILVER', amount: 450000, amountPaid: 0, currency: 'ETB', status: 'SIGNED', boothCodes: [], boothsIncluded: 1, email: 'hana@abay.et', paidAt: null }
    ])
    vi.mocked(exhibitorApi.mySponsorships).mockResolvedValue([
      { id: 'a1', sponsorshipName: 'Exclusive Sponsor', status: 'CANCELLED', startDate: '2026-12-01T00:00:00', endDate: '2026-12-31T23:59:59' },
      { id: 'a2', sponsorshipName: 'Exclusive Sponsor', status: 'APPROVED', startDate: '2026-12-07T00:00:00', endDate: '2027-01-31T23:59:59' }
    ] as any)
    const w = mountView()
    await flushPromises()

    const current = w.find('[data-testid="sponsorships"]')
    expect(current.text()).toContain('exhibitor.sponsorshipStatus.APPROVED')
    expect(current.findAll('[data-testid^="sponsorship-"]').map((r) => r.attributes('data-testid'))).toEqual(['sponsorship-a2']) // the cancelled application is not listed

    const cards = w.findAll('[data-testid^="reservation-RSV-"]')
    expect(cards.map((c) => c.attributes('data-testid'))).toEqual(['reservation-RSV-NEW002', 'reservation-RSV-OLD001'])
    const cancelled = w.find('[data-testid="reservation-RSV-OLD001"]')
    expect(cancelled.find('a').exists()).toBe(false)
    expect(cancelled.text()).not.toContain('exhibitor.boothsPending')
    expect(w.find('[data-testid="reservation-RSV-NEW002"] a').exists()).toBe(true)
  })

  it('shows a package the team granted as complimentary, with no payment line', async () => {
    vi.mocked(exhibitorApi.myOrganization).mockResolvedValue(org() as any)
    vi.mocked(reservationApi.mine).mockResolvedValue([
      { reference: 'RSV-FREE01', packageName: 'Exclusive Sponsor', packageType: 'EXCLUSIVE', amount: 0, amountPaid: 0, currency: 'ETB', status: 'PAID', boothCodes: [], boothsIncluded: 6, email: 'hana@abay.et', paidAt: null, complimentary: true }
    ] as any)
    const w = mountView()
    await flushPromises()
    const card = w.find('[data-testid="reservation-RSV-FREE01"]')
    expect(card.find('[data-testid="complimentary"]').text()).toBe('exhibitor.complimentary')
    expect(card.text()).not.toContain('exhibitor.paidOf')
    expect(card.text()).toContain('exhibitor.boothsPending')
    expect(card.find('a').exists()).toBe(true)
  })

  it('saves the profile with the phone wrapped the way the API expects', async () => {
    vi.mocked(exhibitorApi.myOrganization).mockResolvedValue(org() as any)
    vi.mocked(exhibitorApi.updateProfile).mockResolvedValue(org({ description: 'Updated' }) as any)
    const w = mountView()
    await flushPromises()
    await w.find('[data-testid="profile-edit-open"]').trigger('click')
    await w.find('[data-testid="description"]').setValue('Updated')
    await w.find('form').trigger('submit.prevent')
    await flushPromises()
    expect(exhibitorApi.updateProfile).toHaveBeenCalledWith('o1', expect.objectContaining({ name: 'Abay Steel PLC', type: 'SUPPLIER', description: 'Updated', phoneNumbers: [{ countryCode: '+251', number: '0911000000' }] }))
    expect(w.find('[data-testid="notice"]').text()).toBe('exhibitor.profileSaved')
    expect(w.find('[data-testid="profile-edit-popup"]').exists()).toBe(false)
  })

  it('lets the company change every detail it has, its registration numbers included', async () => {
    vi.mocked(exhibitorApi.myOrganization).mockResolvedValue(org({ registrationNumber: 'REG-1', vatNumber: 'VAT-1' }) as any)
    vi.mocked(exhibitorApi.updateProfile).mockResolvedValue(org({ registrationNumber: 'REG-2', vatNumber: 'VAT-1', country: 'Ethiopia' }) as any)
    const w = mountView()
    await flushPromises()
    // The page shows what is saved, not only a few of the fields.
    expect(w.find('[data-testid="profile-summary"]').text()).toContain('REG-1')
    await w.find('[data-testid="profile-edit-open"]').trigger('click')
    expect((w.find('[data-testid="vat-number"]').element as HTMLInputElement).value).toBe('VAT-1')
    await w.find('[data-testid="registration-number"]').setValue('REG-2')
    await w.find('[data-testid="country"]').setValue('Ethiopia')
    await w.find('[data-testid="business-registration-number"]').setValue('')
    await w.find('form').trigger('submit.prevent')
    await flushPromises()
    expect(exhibitorApi.updateProfile).toHaveBeenCalledWith('o1', expect.objectContaining({ registrationNumber: 'REG-2', vatNumber: 'VAT-1', country: 'Ethiopia', businessRegistrationNumber: '' }))
    expect(w.find('[data-testid="profile-summary"]').text()).toContain('REG-2')
  })

  it('lists the registration documents with their review, and uploads a new one', async () => {
    vi.mocked(exhibitorApi.myOrganization).mockResolvedValue(
      org({ license: '/api/v1/uploads/organizations/o1/documents/l.pdf', licenseNumber: 'LIC-1', licenseReviewStatus: 'NEEDS_REVISION', licenseReviewComment: 'The stamp is missing' }) as any
    )
    vi.mocked(exhibitorApi.uploadDocument).mockResolvedValue(org({ vatRegistration: '/api/v1/uploads/organizations/o1/documents/v.pdf', vatRegistrationReviewStatus: 'PENDING' }) as any)
    const w = mountView()
    await flushPromises()
    const licence = w.find('[data-testid="document-LICENSE"]')
    expect(licence.text()).toContain('LIC-1')
    expect(licence.text()).toContain('Needs revision')
    expect(licence.text()).toContain('The stamp is missing')
    expect(w.find('[data-testid="document-VAT_REGISTRATION"]').text()).toContain('Not uploaded')

    await w.find('[data-testid="document-upload-VAT_REGISTRATION"]').trigger('click')
    const input = w.find('[data-testid="documents-file"]')
    const file = new File(['x'], 'vat.pdf', { type: 'application/pdf' })
    Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
    await input.trigger('change')
    await flushPromises()
    expect(exhibitorApi.uploadDocument).toHaveBeenCalledWith('o1', 'VAT_REGISTRATION', file)
    expect(w.find('[data-testid="document-VAT_REGISTRATION"]').text()).toContain('Pending')
  })

  it('shows a failed save inside the pop-up, which stays open', async () => {
    vi.mocked(exhibitorApi.myOrganization).mockResolvedValue(org() as any)
    vi.mocked(exhibitorApi.updateProfile).mockRejectedValue({ response: { data: { message: 'Name is taken' } } })
    const w = mountView()
    await flushPromises()
    await w.find('[data-testid="profile-edit-open"]').trigger('click')
    await w.find('form').trigger('submit.prevent')
    await flushPromises()
    expect(w.find('[data-testid="profile-edit-popup"] [data-testid="profile-error"]').text()).toBe('Name is taken')
    expect(w.find('[data-testid="error"]').exists()).toBe(false)
  })

  it('uploads a picked logo as LOGO', async () => {
    vi.mocked(exhibitorApi.myOrganization).mockResolvedValue(org() as any)
    vi.mocked(exhibitorApi.upload).mockResolvedValue(org() as any)
    const w = mountView()
    await flushPromises()
    const input = w.find('[data-testid="logo-input"]')
    const file = new File([new Uint8Array([1, 2, 3])], 'logo.png', { type: 'image/png' })
    Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
    await input.trigger('change')
    await flushPromises()
    expect(exhibitorApi.upload).toHaveBeenCalledWith('o1', [file], 'LOGO')
  })

  it('explains what to do when no organization is linked yet', async () => {
    vi.mocked(exhibitorApi.myOrganization).mockResolvedValue(null)
    const w = mountView()
    await flushPromises()
    expect(w.find('[data-testid="no-organization"]').exists()).toBe(true)
  })
})
