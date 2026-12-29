import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createI18n } from 'vue-i18n'
import { ref } from 'vue'
import en from '@/i18n/locales/en.json'
import GoogleSignInButton from './GoogleSignInButton.vue'
import { authApi } from '../api/auth.api'
import { useAuthStore } from '@/features/auth'

let available = true
let credential: (token: string) => void = () => {}
vi.mock('@/features/purchase/composables/useGoogleIdentity', () => ({
  useGoogleIdentity: () => ({ available: ref(available), loading: ref(false), error: ref(null), renderButton: vi.fn(async (_el: HTMLElement, cb: (t: string) => void) => void (credential = cb)) })
}))
vi.mock('../api/auth.api', () => ({ authApi: { loginWithGoogle: vi.fn(), getCurrentUser: vi.fn() } }))

const i18n = createI18n({ legacy: false, locale: 'en', messages: { en } })
const show = () => mount(GoogleSignInButton, { global: { plugins: [i18n] } })

describe('GoogleSignInButton', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    available = true
    vi.mocked(authApi.getCurrentUser).mockReset()
  })

  it('signs the person in with the Google account they pick and tells the page', async () => {
    vi.mocked(authApi.loginWithGoogle).mockResolvedValue({ accessToken: 'a', refreshToken: 'r', userId: 'u1', email: 'x@gmail.com', firstName: 'X', lastName: 'Y', roles: ['BUYER'] } as any)
    const auth = useAuthStore()
    const setAuth = vi.spyOn(auth, 'setAuth')
    const w = show()
    await flushPromises()
    expect(w.find('[data-testid="google-button"]').exists()).toBe(true)
    // Our own button face, the same for everyone: never Google's "Continue as <name>".
    expect(w.find('[data-testid="google-button-face"]').text()).toBe('Continue with Google')
    credential('google-id-token')
    await flushPromises()
    expect(authApi.loginWithGoogle).toHaveBeenCalledWith({ idToken: 'google-id-token' })
    expect(setAuth).toHaveBeenCalled()
    expect(w.emitted('signed-in')).toHaveLength(1)
    // A returning account is not new, so the page skips the role-choice step.
    expect(w.emitted('signed-in')?.[0]).toEqual([{ newUser: false }])
  })

  it('tells the page a brand-new account should choose its workspace role', async () => {
    vi.mocked(authApi.loginWithGoogle).mockResolvedValue({ accessToken: 'a', refreshToken: 'r', userId: 'u1', email: 'x@gmail.com', firstName: 'X', lastName: 'Y', roles: ['BUYER'], newUser: true } as any)
    const w = show()
    await flushPromises()
    credential('google-id-token')
    await flushPromises()
    expect(w.emitted('signed-in')?.[0]).toEqual([{ newUser: true }])
  })

  it('reads the whole profile before telling the page, so the header shows the photo and the phone without a reload', async () => {
    vi.mocked(authApi.loginWithGoogle).mockResolvedValue({ accessToken: 'a', refreshToken: 'r', userId: 'u1', email: 'x@gmail.com', firstName: 'X', lastName: 'Y', roles: ['BUYER'] } as any)
    vi.mocked(authApi.getCurrentUser).mockResolvedValueOnce({ id: 'u1', email: 'x@gmail.com', firstName: 'X', lastName: 'Y', roles: ['BUYER'], phoneNumber: '+251911000000', profileImageUrl: '/api/v1/uploads/users/u1.jpg', preferredPaymentMethod: 'TELEBIRR' } as any)
    const auth = useAuthStore()
    const w = show()
    await flushPromises()
    credential('google-id-token')
    await flushPromises()
    expect(auth.user).toMatchObject({ phoneNumber: '+251911000000', profileImageUrl: '/api/v1/uploads/users/u1.jpg', preferredPaymentMethod: 'TELEBIRR' })
    expect(w.emitted('signed-in')).toHaveLength(1)
  })

  it('still signs the person in when the profile cannot be read', async () => {
    vi.mocked(authApi.loginWithGoogle).mockResolvedValue({ accessToken: 'a', refreshToken: 'r', userId: 'u1', email: 'x@gmail.com', firstName: 'X', lastName: 'Y', roles: ['BUYER'] } as any)
    vi.mocked(authApi.getCurrentUser).mockRejectedValueOnce(new Error('network'))
    const auth = useAuthStore()
    const w = show()
    await flushPromises()
    credential('google-id-token')
    await flushPromises()
    expect(auth.user?.email).toBe('x@gmail.com')
    expect(w.emitted('signed-in')).toHaveLength(1)
    expect(w.find('[data-testid="google-error"]').exists()).toBe(false)
  })

  it('says so on the page when Google sign-in fails, and signs nobody in', async () => {
    vi.mocked(authApi.loginWithGoogle).mockRejectedValue({ response: { data: { message: 'This Google account is not verified' } } })
    const w = show()
    await flushPromises()
    credential('bad')
    await flushPromises()
    expect(w.find('[data-testid="google-error"]').text()).toBe('This Google account is not verified')
    expect(w.emitted('signed-in')).toBeUndefined()
  })

  it('shows nothing where Google sign-in is not configured', async () => {
    available = false
    const w = show()
    await flushPromises()
    expect(w.find('[data-testid="google-sign-in"]').exists()).toBe(false)
  })
})
