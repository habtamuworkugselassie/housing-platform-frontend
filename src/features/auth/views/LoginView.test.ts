import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

vi.mock('vue-router', () => ({ useRouter: () => ({ push: vi.fn() }), useRoute: () => ({ query: {} }) }))
vi.mock('vue-i18n', async (orig) => ({ ...(await orig<object>()), useI18n: () => ({ t: (k: string) => k }) }))
vi.mock('@/features/auth', () => ({ useAuthStore: () => ({ login: vi.fn() }) }))
const forgotPassword = vi.fn()
vi.mock('../api/auth.api', () => ({ authApi: { forgotPassword: (...a: unknown[]) => forgotPassword(...a) } }))

import LoginView from './LoginView.vue'
import { answerDialog, dialogs } from '@/shared/dialogs'

const mountView = () =>
  mount(LoginView, {
    global: {
      mocks: { $t: (k: string) => k, $tr: (v: string) => v, $trv: (v: string) => v },
      stubs: { GoogleSignInButton: true, CountryCodePhoneInput: true, RouterLink: true }
    }
  })

describe('LoginView forgot password', () => {
  beforeEach(() => forgotPassword.mockReset().mockResolvedValue(undefined))

  it('emails the reset link to the address typed above and says to check the inbox', async () => {
    const w = mountView()
    await w.find('#username').setValue(' amir@example.com ')
    await w.find('[data-testid="forgot-password"]').trigger('click')
    await flushPromises()
    // Asks first, naming the address, and sends only once confirmed.
    expect(forgotPassword).not.toHaveBeenCalled()
    expect(dialogs.open[0].message).toContain('amir@example.com')
    answerDialog(dialogs.open[0].id, true)
    await flushPromises()
    expect(forgotPassword).toHaveBeenCalledWith({ email: 'amir@example.com' })
    expect(w.find('[data-testid="reset-sent"]').text()).toContain('Check your email inbox')
    expect(w.find('[data-testid="reset-sent"]').text()).toContain('amir@example.com')
  })

  it('sends nothing when the address is not confirmed', async () => {
    const w = mountView()
    await w.find('#username').setValue('amri@example.com')
    await w.find('[data-testid="forgot-password"]').trigger('click')
    await flushPromises()
    answerDialog(dialogs.open[0].id, false)
    await flushPromises()
    expect(forgotPassword).not.toHaveBeenCalled()
    expect(w.find('[data-testid="reset-sent"]').exists()).toBe(false)
  })

  it('asks for the email first when the box is empty', async () => {
    const w = mountView()
    await w.find('[data-testid="forgot-password"]').trigger('click')
    await flushPromises()
    expect(forgotPassword).not.toHaveBeenCalled()
    expect(w.text()).toContain('Type your email address above')
  })
})
