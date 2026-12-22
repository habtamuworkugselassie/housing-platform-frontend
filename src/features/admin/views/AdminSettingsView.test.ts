import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { reactive } from 'vue'
import AdminSettingsView from './AdminSettingsView.vue'

const route = reactive({ query: {} as Record<string, string> })
const replace = vi.fn((to: { query: Record<string, string> }) => {
  route.query = to.query
})
vi.mock('vue-router', () => ({ useRoute: () => route, useRouter: () => ({ replace }) }))

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })
const stub = (name: string) => ({ template: `<div data-stub="${name}" />` })
const mountView = () =>
  mount(AdminSettingsView, {
    global: {
      plugins: [i18n],
      stubs: {
        AdminLayout: { template: '<div><slot /></div>' },
        DisplaySettingsPanel: stub('display'),
        AdminFeeRatesCard: stub('fees'),
        AdminUsdRateCard: stub('usd'),
        AdminDepositMinimumCard: stub('deposit'),
        AdminOnlineLimitsCard: stub('limits'),
        AdminBankAccountCard: stub('bank'),
        AdminCancellationTermsCard: stub('terms'),
        AdminAgreementTemplatesCard: stub('agreements'),
        AdminBoothPricesCard: stub('booths'),
        AdminExpoDatesCard: stub('expo-dates'),
        AdminOutreachSettingsCard: stub('outreach'),
        AdminOutreachTemplatesCard: stub('templates')
      }
    }
  })

describe('AdminSettingsView', () => {
  it('groups every setting by module and opens the group named in the address', async () => {
    route.query = {}
    const w = mountView()
    // Website display is the first group.
    expect(w.find('[data-stub="display"]').exists()).toBe(true)
    expect(w.find('[data-stub="fees"]').exists()).toBe(false)

    await w.find('[data-testid="settings-tab-sales"]').trigger('click')
    expect(replace).toHaveBeenCalledWith({ query: { tab: 'sales' } })
    for (const s of ['fees', 'usd', 'deposit', 'limits', 'bank', 'terms']) expect(w.find(`[data-stub="${s}"]`).exists()).toBe(true)
    expect(w.find('[data-stub="display"]').exists()).toBe(false)

    await w.find('[data-testid="settings-tab-expo"]').trigger('click')
    expect(w.find('[data-stub="booths"]').exists()).toBe(true)
    expect(w.find('[data-stub="expo-dates"]').exists()).toBe(true)
    await w.find('[data-testid="settings-tab-outreach"]').trigger('click')
    expect(w.find('[data-stub="outreach"]').exists()).toBe(true)
    // The email templates of the campaign are a setting too.
    expect(w.find('[data-stub="templates"]').exists()).toBe(true)
  })

  it('falls back to the first group for an unknown tab', () => {
    route.query = { tab: 'nonsense' }
    expect(mountView().find('[data-stub="display"]').exists()).toBe(true)
  })
})
