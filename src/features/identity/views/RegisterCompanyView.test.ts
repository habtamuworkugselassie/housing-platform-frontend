import { describe, expect, it, vi, beforeEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

let roles: string[] = []
let query: Record<string, string> = {}
const auth = { hasRole: (r: string) => roles.includes(r) }
vi.mock('@/features/auth', () => ({ useAuthStore: () => auth }))
vi.mock('vue-router', () => ({ useRoute: () => ({ query }), useRouter: () => ({ push: vi.fn() }) }))
vi.mock('@/shared/api/client', () => ({ default: { get: vi.fn().mockRejectedValue(new Error('none')), post: vi.fn() } }))

import RegisterCompanyView from './RegisterCompanyView.vue'

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })
const view = async () => {
  const w = mount(RegisterCompanyView, { props: { modal: true }, global: { plugins: [i18n], stubs: { 'router-link': { props: ['to'], template: '<a :href="to"><slot /></a>' }, CountryCodePhoneInput: true } } })
  await flushPromises()
  return w
}
const options = (w: any) => w.findAll('[data-testid="company-type"] option').map((o: any) => o.attributes('value')).filter(Boolean)

describe('Register your company', () => {
  beforeEach(() => { roles = []; query = {} })

  it('is for every kind of company, not only real estate', async () => {
    roles = ['SUPPLIER']
    const w = await view()
    expect(w.find('h2').text()).toBe('Register your company')
    expect(options(w)).toEqual(['INSURANCE', 'CONTRACTOR', 'CONSULTANT_ARCHITECT', 'SUPPLIER', 'FINISHING_CONTRACTOR', 'MEDIA_COMPANY'])
    // Nothing is chosen for the person: a contractor must not be registered as a supplier.
    expect((w.find('[data-testid="company-type"]').element as HTMLSelectElement).value).toBe('')
  })

  it('chooses the only type an account can register, or the one in the link', async () => {
    roles = ['REALTOR']
    let w = await view()
    expect(options(w)).toEqual(['REAL_ESTATE_COMPANY'])
    expect((w.find('[data-testid="company-type"]').element as HTMLSelectElement).value).toBe('REAL_ESTATE_COMPANY')

    roles = ['SUPPLIER']
    query = { type: 'CONTRACTOR' }
    w = await view()
    expect((w.find('[data-testid="company-type"]').element as HTMLSelectElement).value).toBe('CONTRACTOR')
  })

  it('tells a buyer account it cannot register a company', async () => {
    roles = ['BUYER']
    const w = await view()
    expect(options(w)).toEqual([])
    expect(w.find('[data-testid="no-company-account"]').exists()).toBe(true)
    expect(w.find('button[type="submit"]').attributes('disabled')).toBeDefined()
  })

  it('keeps no dark-theme leftovers on its white card', () => {
    const src = require('node:fs').readFileSync(require('node:path').resolve(__dirname, 'RegisterCompanyView.vue'), 'utf8')
    expect(src).not.toMatch(/text-white|bg-white\/5|border-white\/|red-900|green-900|text-red-200|text-green-200/)
  })
})
