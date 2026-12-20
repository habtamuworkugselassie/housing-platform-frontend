import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import OrganizationAccountsPanel from './OrganizationAccountsPanel.vue'
import { adminApi } from '@/features/admin/api/admin.api'

vi.mock('@/features/auth', () => ({ useAuthStore: () => ({ hasRole: (r: string) => r === 'SUPER_ADMIN' }) }))
vi.mock('@/features/admin/api/admin.api', () => ({
  adminApi: { getOrganizationAccounts: vi.fn(), createOrganizationAccount: vi.fn(), setOrganizationAccountPassword: vi.fn(), unlinkOrganizationAccount: vi.fn() }
}))

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })
const account = { id: 'a1', firstName: 'Sara', lastName: 'Bekele', email: 'sara@example.com', phoneNumber: null, status: 'ACTIVE', primaryContact: true }

async function mountPanel() {
  const w = mount(OrganizationAccountsPanel, {
    props: { organizationId: 'o1' },
    global: { plugins: [i18n], stubs: { CountryCodePhoneInput: true } }
  })
  await flushPromises()
  return w
}

describe('OrganizationAccountsPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(adminApi.getOrganizationAccounts).mockResolvedValue([account] as never)
  })

  it('keeps both forms out of the panel until their button is pressed', async () => {
    const w = await mountPanel()
    expect(w.find('form').exists()).toBe(false)
    expect(w.find('[data-testid="account-create-open"]').exists()).toBe(true)
    expect(w.find('[data-testid="account-password-a1-open"]').exists()).toBe(true)
  })

  it('issues a login in a pop-up above the organization one; a failure stays inside it', async () => {
    const w = await mountPanel()
    await w.find('[data-testid="account-create-open"]').trigger('click')
    const popup = w.find('[data-testid="account-create-popup"]')
    expect(popup.exists()).toBe(true)
    expect(popup.element.parentElement?.className).toContain('z-[130]')
    await popup.find('#acc-first').setValue('Abel')
    await popup.find('#acc-last').setValue('Tesfaye')
    await popup.find('#acc-email').setValue('abel@example.com')

    // The password rule is checked before the request, and said in the pop-up.
    await popup.find('#acc-pass').setValue('short')
    await popup.find('form').trigger('submit')
    await flushPromises()
    expect(adminApi.createOrganizationAccount).not.toHaveBeenCalled()
    expect(w.find('[data-testid="account-create-error"]').exists()).toBe(true)

    await popup.find('#acc-pass').setValue('Passw0rdOk')
    vi.mocked(adminApi.createOrganizationAccount).mockRejectedValueOnce({ response: { data: { message: 'Email already in use' } } })
    await popup.find('form').trigger('submit')
    await flushPromises()
    expect(w.find('[data-testid="account-create-popup"] [data-testid="account-create-error"]').text()).toContain('Email already in use')
    expect((w.find('#acc-email').element as HTMLInputElement).value).toBe('abel@example.com')

    vi.mocked(adminApi.createOrganizationAccount).mockResolvedValueOnce({} as never)
    await w.find('[data-testid="account-create-popup"] form').trigger('submit')
    await flushPromises()
    expect(adminApi.createOrganizationAccount).toHaveBeenLastCalledWith('o1', expect.objectContaining({ email: 'abel@example.com', password: 'Passw0rdOk', firstName: 'Abel' }))
    expect(w.find('[data-testid="account-create-popup"]').exists()).toBe(false)
    expect(adminApi.getOrganizationAccounts).toHaveBeenCalledTimes(2)
  })

  it('sets a password in a pop-up; a failure stays inside it', async () => {
    const w = await mountPanel()
    await w.find('[data-testid="account-password-a1-open"]').trigger('click')
    const popup = w.find('[data-testid="account-password-a1-popup"]')
    expect(popup.exists()).toBe(true)
    expect(popup.element.parentElement?.className).toContain('z-[130]')
    await popup.find('#pw-a1').setValue('Passw0rdOk')
    vi.mocked(adminApi.setOrganizationAccountPassword).mockRejectedValueOnce({ response: { data: { message: 'Not allowed' } } })
    await popup.find('form').trigger('submit')
    await flushPromises()
    expect(w.find('[data-testid="account-password-a1-popup"] [data-testid="account-password-error"]').text()).toContain('Not allowed')

    vi.mocked(adminApi.setOrganizationAccountPassword).mockResolvedValueOnce({} as never)
    await w.find('[data-testid="account-password-a1-popup"] form').trigger('submit')
    await flushPromises()
    expect(adminApi.setOrganizationAccountPassword).toHaveBeenLastCalledWith('o1', 'a1', 'Passw0rdOk')
    expect(w.find('[data-testid="account-password-a1-popup"]').exists()).toBe(false)
  })

  it('lists the accounts in the shared table, the buttons in its last column', async () => {
    const w = await mountPanel()
    expect(w.find('[data-testid="accounts-table"]').exists()).toBe(true)
    const row = w.find('[data-testid="account-a1"]')
    expect(row.text()).toContain('Sara Bekele')
    expect(row.text()).toContain('sara@example.com')
    expect(row.text()).toContain('admin.accountsPrimaryBadge')
    expect(row.text()).toContain('admin.accountsStatus_ACTIVE')
    expect(row.findAll('td').at(-1)!.find('[data-testid="account-password-a1-open"]').exists()).toBe(true)
    // One search box: the table's own.
    expect(w.findAll('input[type="search"]')).toHaveLength(1)
  })

  it('asks before unlinking, in the row', async () => {
    vi.mocked(adminApi.unlinkOrganizationAccount).mockResolvedValueOnce({} as never)
    const w = await mountPanel()
    await w.find('[data-testid="account-unlink-a1"]').trigger('click')
    expect(adminApi.unlinkOrganizationAccount).not.toHaveBeenCalled()
    expect(w.find('[data-testid="account-a1"] [data-testid="account-unlink-confirm-a1"]').exists()).toBe(true)
    await w.find('[data-testid="account-unlink-yes-a1"]').trigger('click')
    await flushPromises()
    expect(adminApi.unlinkOrganizationAccount).toHaveBeenCalledWith('o1', 'a1')
  })
})
