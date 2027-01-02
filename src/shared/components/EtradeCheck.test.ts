import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import EtradeCheck from './EtradeCheck.vue'
import { etradeApi } from '@/shared/api/etrade'

vi.mock('@/shared/api/etrade', async (orig) => {
  const actual: any = await orig()
  return { ...actual, etradeApi: { lookupBusiness: vi.fn(), verifyOrganization: vi.fn() } }
})
vi.mock('@/i18n/autoText', () => ({ tr: (s: string) => s, trf: (s: string) => s, trv: (s: string) => s }))

const details = {
  tin: '0081723672',
  businessName: 'Noah Real Estate PLC',
  registrationNumber: 'AA/LK/1',
  hasActiveLicense: true,
  associates: [{ name: 'Abel T.' }],
  registrationDate: '2018-07-30',
  registrationDateEthiopian: '23/11/2010',
  address: { region: 'Addis Ababa', zone: 'Addis Ababa', woreda: 'Bole', kebele: '04', houseNumber: '281' },
  businesses: [{ tradeName: 'Noah', licenseNumber: 'YK/1', licenseStatus: 'ACTIVE', statusDescription: 'Is active, needs to be renewed', renewedTo: '2027-07-07', renewedToEthiopian: '30/10/2019', sectors: [{ description: 'Real estate' }] }]
}
const mountCheck = (props = {}) => mount(EtradeCheck, { props, global: { mocks: { $trv: (s: string) => s } } })
const press = async (w: ReturnType<typeof mountCheck>) => {
  await w.find('[data-testid="etrade-check-button"]').trigger('click')
  await flushPromises()
}

/** One block for every screen that checks a company on eTrade. */
describe('EtradeCheck', () => {
  beforeEach(() => vi.clearAllMocks())

  it('checks one of our organizations and shows how its numbers compare', async () => {
    vi.mocked(etradeApi.verifyOrganization).mockResolvedValue({ organizationId: 'o1', tin: details.tin, found: true, details, checks: { nameMatches: true, licenseNumberMatches: false, registrationNumberMatches: null } } as any)
    const w = mountCheck({ organizationId: 'o1' })
    await press(w)
    expect(etradeApi.verifyOrganization).toHaveBeenCalledWith('o1')
    expect(w.find('[data-testid="etrade-business-name"]').text()).toBe('Noah Real Estate PLC')
    expect(w.find('[data-testid="etrade-check-name"]').text()).toContain('matches')
    expect(w.find('[data-testid="etrade-check-license"]').text()).toContain('does not match')
    expect(w.find('[data-testid="etrade-check-registration"]').text()).toContain('not compared')
    expect(w.find('[data-testid="etrade-license-summary"]').text()).toBe('Licence valid today')
  })

  it('shows what eTrade itself says of a licence, its address, and each day in the Ethiopian calendar too', async () => {
    const w = mountCheck({ record: details })
    await flushPromises()
    // eTrade keeps a licence active through its renewal period: its own sentence is shown, not ours.
    expect(w.find('[data-testid="etrade-license-YK/1"]').text()).toContain('Is active, needs to be renewed')
    expect(w.find('[data-testid="etrade-license-YK/1"]').text()).toContain('30/10/2019')
    expect(w.find('[data-testid="etrade-reg-date"]').text()).toContain('23/11/2010')
    // The day eTrade gave, wherever the reader is (run with TZ west of UTC to see the old day-early bug).
    expect(w.find('[data-testid="etrade-reg-date"]').text()).toContain(new Date(2018, 6, 30).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }))
    expect(w.find('[data-testid="etrade-address"]').text()).toBe('Addis Ababa, Bole, 04, 281')
  })

  it('is off without a TIN and says a TIN eTrade does not know', async () => {
    const off = mountCheck({ organizationId: 'o1', hasTin: false })
    expect(off.find('[data-testid="etrade-check-button"]').attributes('disabled')).toBeDefined()
    expect(off.find('[data-testid="etrade-no-tin"]').exists()).toBe(true)

    vi.mocked(etradeApi.verifyOrganization).mockResolvedValue({ organizationId: 'o1', tin: '0000000001', found: false } as any)
    const w = mountCheck({ organizationId: 'o1' })
    await press(w)
    expect(w.find('[data-testid="etrade-not-found"]').exists()).toBe(true)
  })

  it('looks up a typed TIN, refuses one that is not ten digits, and hands the details to the form', async () => {
    const bad = mountCheck({ tin: '123' })
    await press(bad)
    expect(bad.find('[data-testid="etrade-error"]').text()).toContain('ten digits')
    expect(etradeApi.lookupBusiness).not.toHaveBeenCalled()

    vi.mocked(etradeApi.lookupBusiness).mockResolvedValue(details as any)
    const w = mountCheck({ tin: '0081 723 672', applicable: true })
    await press(w)
    expect(etradeApi.lookupBusiness).toHaveBeenCalledWith('0081723672')
    await w.find('[data-testid="etrade-apply"]').trigger('click')
    expect(w.emitted('apply')?.[0]?.[0]).toMatchObject({ tin: '0081723672' })
  })

  it('says so when eTrade cannot be reached', async () => {
    vi.mocked(etradeApi.verifyOrganization).mockRejectedValueOnce({ response: { status: 502 } })
    const w = mountCheck({ organizationId: 'o1' })
    await press(w)
    expect(w.find('[data-testid="etrade-error"]').text()).toContain('could not be reached')
  })
})
