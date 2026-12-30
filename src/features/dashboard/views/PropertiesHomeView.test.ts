import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import PropertiesHomeView from './PropertiesHomeView.vue'
import { useAuthStore } from '@/features/auth'
import api from '@/shared/api/client'
import { dialogs, answerDialog } from '@/shared/dialogs'

vi.mock('@/shared/api/client', async (orig) => {
  const actual = await orig<typeof import('@/shared/api/client')>()
  return { ...actual, default: { ...actual.default, get: vi.fn(), put: vi.fn(), post: vi.fn(), delete: vi.fn() } }
})
vi.mock('@/features/exhibitor/api/exhibitor.api', () => ({ exhibitorApi: { myOrganization: vi.fn(async () => ({ id: 'o1', name: 'Dream Team Trading PLC', type: 'REAL_ESTATE_COMPANY', status: 'APPROVED' })) } }))
vi.mock('@/shared/components', () => ({ OsmMapPicker: { template: '<div />' }, VerifiedBadge: { template: '<span />' } }))
vi.mock('@/features/property/components/PropertyDocumentsPanel.vue', () => ({ default: { template: '<div />' } }))

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })

const org = { id: 'o1', name: 'Dream Team Trading PLC', type: 'REAL_ESTATE_COMPANY', status: 'APPROVED', email: 'info@dtt.et', city: 'Addis Ababa', phoneNumbers: [] }
const properties = [
  { id: 'p1', title: 'Bole Apartment 3BR', type: 'APARTMENT', priceETB: 12000000, city: 'Addis Ababa', status: 'AVAILABLE', images: [] },
  { id: 'p2', title: 'CMC Villa', type: 'VILLA', priceETB: 30000000, city: 'Addis Ababa', status: 'RESERVED', images: [] },
  { id: 'p3', title: 'Ayat Condo', type: 'CONDOMINIUM', priceUSD: 90000, city: 'Addis Ababa', status: 'SOLD', images: [] }
]

async function mountView(options: { propertiesFail?: string; pending?: boolean } = {}) {
  const pinia = createPinia()
  setActivePinia(pinia)
  useAuthStore().setAuth({ accessToken: 't', refreshToken: 'r', email: 'h@dtt.et', firstName: 'Habtamu', lastName: 'G', roles: ['REALTOR'], organizationId: 'o1' } as never)
  vi.mocked(api.get).mockImplementation(async (url: string) => {
    // WorkspaceLayout asks for the account's join request; none is a 204 with no body.
    if (url === '/join-requests/mine') return options.pending ? { status: 200, data: { id: 'j1', status: 'PENDING', organizationName: 'Dream Team Trading PLC' } } : { status: 204, data: '' }
    if (url === '/real-estate-agents/me') return { data: { id: 'a1', status: 'ACTIVE', isSuperAgent: true, organizationId: 'o1' } }
    if (url === '/organizations/o1') return { data: org }
    if (url === '/real-estate-agents/organization/o1') return { data: [{ id: 'a1', status: 'ACTIVE', isSuperAgent: true, user: { firstName: 'Habtamu', lastName: 'G', email: 'h@dtt.et' } }, { id: 'a2', status: 'ACTIVE', isSuperAgent: false, user: { firstName: 'Sara', lastName: 'T', email: 's@dtt.et' } }] }
    if (url === '/properties/my-organization') {
      if (options.propertiesFail) throw { response: { data: { message: options.propertiesFail } } }
      return { data: properties }
    }
    if (url === '/organizations') return { data: [] }
    if (url === '/sponsorships/active') return { data: [] }
    if (url === '/sponsorships/applications/my-organization') return { data: [{ id: 's1', sponsorshipName: 'Gold', status: 'PENDING', startDate: '2027-01-01', endDate: '2027-01-13' }] }
    return { data: [] }
  })
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/workspace/properties', component: PropertiesHomeView }, { path: '/:pathMatch(.*)*', component: { template: '<div />' } }] })
  await router.push('/workspace/properties')
  const w = mount(PropertiesHomeView, { global: { plugins: [pinia, i18n, router], stubs: { RouterLink: { props: ['to'], template: '<a :href="to"><slot /></a>' }, LocaleSwitcher: true, UserDropdown: true } } })
  await flushPromises()
  await flushPromises()
  return w
}

describe('PropertiesHomeView', () => {
  beforeEach(() => vi.mocked(api.get).mockReset())

  it('shows a member waiting for approval the company, its agents and listings, but nothing to change them with', async () => {
    const w = await mountView({ pending: true })
    expect(w.find('[data-testid="company-card"]').text()).toContain('Dream Team Trading PLC')
    expect(w.findAll('tr[data-testid^="property-"]').length).toBe(3)
    expect(w.find('[data-testid="edit-company"]').exists()).toBe(false)
    expect(w.find('[data-testid="edit-property-p1"]').exists()).toBe(false)
    expect(w.find('[data-testid="delete-property-p1"]').exists()).toBe(false)
    expect(w.find('[data-testid="edit-agent-a2"]').exists()).toBe(false)
    expect(w.find('[data-testid="cancel-sponsorship-s1"]').exists()).toBe(false)
    expect(w.find('[data-testid="properties-home"] a[href="/workspace/agents/new"]').exists()).toBe(false)
    expect(w.find('[data-testid="properties-home"] a[href="/workspace/properties/new"]').exists()).toBe(false)
  })

  it('shows the company, the agents, the properties with counters, and opens the edit dialog', async () => {
    const w = await mountView()
    expect(w.find('[data-testid="company-card"]').text()).toContain('Dream Team Trading PLC')
    expect(w.find('[data-testid="stat-all"]').text()).toBe('3')
    expect(w.find('[data-testid="stat-available"]').text()).toBe('1')
    expect(w.findAll('tr[data-testid^="agent-"]')).toHaveLength(2)
    // The sponsorship applications are the shared table: no search box of their own, Cancel in the last column.
    const application = w.find('[data-testid="sponsorship-card"] tr[data-testid="sponsorship-s1"]')
    expect(application.text()).toContain('Gold')
    expect(application.text()).toContain('PENDING')
    expect(application.text()).toContain('Jan 1, 2027')
    expect(application.find('[data-testid="cancel-sponsorship-s1"]').exists()).toBe(true)
    expect(w.find('[data-testid="sponsorship-card"] [data-testid="table-search"]').exists()).toBe(false)
    expect(w.findAll('tr[data-testid^="property-"]').length).toBe(3)

    await w.find('[data-testid="properties-card"] [data-testid="table-search"]').setValue('villa')
    expect(w.findAll('tr[data-testid^="property-"]').length).toBe(1)
    await w.find('[data-testid="properties-card"] [data-testid="table-search"]').setValue('')

    await w.find('[data-testid="edit-property-p1"]').trigger('click')
    await flushPromises()
    expect((w.find('#edit-title').element as HTMLInputElement).value).toBe('Bole Apartment 3BR')

    await w.find('[data-testid="edit-company"]').trigger('click')
    await flushPromises()
    expect((w.find('#dash-org-name').element as HTMLInputElement).value).toBe('Dream Team Trading PLC')
  })

  it('says why when the property list cannot be loaded, instead of saying there are none', async () => {
    const w = await mountView({ propertiesFail: 'This agent is not linked to an organization' })
    expect(w.find('[data-testid="properties-error"]').text()).toContain('not linked to an organization')
    expect(w.find('[data-testid="properties-card"]').text()).not.toContain('No properties listed yet')
  })

  it('deletes a property after asking, and shows why when it is refused', async () => {
    const w = await mountView()
    vi.mocked(api.delete).mockResolvedValueOnce({ data: null } as never)
    await w.find('[data-testid="delete-property-p2"]').trigger('click')
    await flushPromises()
    expect(dialogs.open.at(-1)?.message).toContain('CMC Villa')
    answerDialog(dialogs.open.at(-1)!.id, true)
    await flushPromises()
    expect(api.delete).toHaveBeenCalledWith('/properties/p2')

    vi.mocked(api.delete).mockRejectedValueOnce({ response: { data: { message: 'This property has purchase orders' } } })
    await w.find('[data-testid="delete-property-p3"]').trigger('click')
    await flushPromises()
    answerDialog(dialogs.open.at(-1)!.id, true)
    await flushPromises()
    expect(dialogs.open.at(-1)?.message).toContain('purchase orders')
    answerDialog(dialogs.open.at(-1)!.id, undefined)
  })
  it("shows the signed-in agent's new licence on its own card after editing it in the agents list", async () => {
    const w = await mountView()
    expect(w.find('[data-testid="agent-card"]').text()).not.toContain('LIC-77')
    const get = vi.mocked(api.get).getMockImplementation()!
    vi.mocked(api.put).mockImplementationOnce(async () => {
      // From now on the server has the licence.
      vi.mocked(api.get).mockImplementation(async (url: string, ...rest: unknown[]) => {
        if (url === '/real-estate-agents/organization/o1') return { data: [{ id: 'a1', status: 'ACTIVE', isSuperAgent: true, licenseNumber: 'LIC-77', user: { firstName: 'Habtamu', lastName: 'G', email: 'h@dtt.et' } }] }
        return (get as (...a: unknown[]) => unknown)(url, ...rest)
      })
      return { data: {} } as never
    })
    await w.find('[data-testid="edit-agent-a1"]').trigger('click')
    await w.find('#agent-licence').setValue('LIC-77')
    await w.find('#agent-licence').element.closest('form')!.dispatchEvent(new Event('submit'))
    await flushPromises()
    expect(api.put).toHaveBeenCalledWith('/real-estate-agents/a1', expect.objectContaining({ licenseNumber: 'LIC-77' }))
    expect(w.find('[data-testid="agent-card"]').text()).toContain('LIC-77')
    dialogs.open.slice().forEach((d) => answerDialog(d.id, undefined))
  })
})
