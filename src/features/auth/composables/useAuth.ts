/**
 * Auth Composable
 * 
 * Business logic for authentication.
 * Separated from the store to allow reuse and testing.
 */
import { setMustChangePassword } from '../passwordChange'
import { ref, computed, type Ref } from 'vue'
import { defineStore } from 'pinia'
import { sanitizeProfileImageUrl } from '@/shared/api/client'
import { authApi } from '../api/auth.api'
import { forgetGoogleSelection } from '@/features/purchase/composables/useGoogleIdentity'
import type {
  LoginRequest,
  RegisterRequest,
  ChooseRoleRequest,
  AuthResponse,
  RefreshTokenResponse,
  User
} from '../api/auth.types'

export const useAuthStore = defineStore('auth', () => {
  const user: Ref<User | null> = ref(null)
  const token: Ref<string | null> = ref(localStorage.getItem('accessToken'))
  const refreshTokenValue: Ref<string | null> = ref(localStorage.getItem('refreshToken'))

  const isAuthenticated = computed(() => !!token.value)
  
  const hasRole = (role: string): boolean => {
    return user.value?.roles?.includes(role) || false
  }

  const hasScope = (scope: string): boolean => {
    return user.value?.scopes?.includes(scope) || false
  }

  /**
   * SUPER_ADMIN is a superset of ADMIN: the backend mints the `admin` scope for it
   * (AuthenticationServiceImpl.mapRoleToScopes) but the role array carries only
   * SUPER_ADMIN, so checking hasRole('ADMIN') alone locks super admins out of the UI.
   */
  const isAdmin = computed(() => hasRole('ADMIN') || hasRole('SUPER_ADMIN'))

  /**
   * An organization account that is not a realtor, banker or admin: exhibitors and sponsors
   * provisioned from a paid reservation. Their home is the exhibitor portal.
   */
  const isExhibitor = computed(
    () =>
      Boolean(user.value?.organizationId) &&
      !isAdmin.value &&
      !hasRole('REALTOR') &&
      !hasRole('BANKER')
  )

  const hydrateUser = async (): Promise<void> => {
    if (!token.value) return
    try {
      const me = await authApi.getCurrentUser()
      const roles = Array.isArray(me.roles)
        ? (me.roles as unknown as string[])
        : user.value?.roles ?? []
      user.value = {
        id: String(me.id),
        email: me.email,
        firstName: me.firstName,
        lastName: me.lastName,
        phoneNumber: me.phoneNumber ?? user.value?.phoneNumber,
        profileImageUrl: sanitizeProfileImageUrl(me.profileImageUrl ?? undefined),
        roles,
        scopes: user.value?.scopes ?? [],
        // The server sends null when the account has no company (e.g. a join request declined).
        organizationId:
          'organizationId' in me
            ? (me as { organizationId?: string | null }).organizationId ?? null
            : user.value?.organizationId ?? null,
        passwordSet: me.passwordSet ?? null,
        preferredPaymentMethod: me.preferredPaymentMethod ?? null,
        paymentPhone: me.paymentPhone ?? null
      }
      localStorage.setItem('user', JSON.stringify(user.value))
    } catch {
      // Network or 401 — keep minimal user from setAuth / storage
    }
  }

  const login = async (credentials: LoginRequest): Promise<AuthResponse> => {
    try {
      const authData = await authApi.login(credentials)
      setAuth(authData)
      setMustChangePassword(authData.passwordChangeRequired === true)
      await hydrateUser()
      return authData
    } catch (error: any) {
      throw error.response?.data || error
    }
  }

  const register = async (userData: RegisterRequest): Promise<AuthResponse> => {
    try {
      const authData = await authApi.register(userData)
      setAuth(authData)
      await hydrateUser()
      return authData
    } catch (error: any) {
      const errorData = error.response?.data || { message: error.message || 'Registration failed' }
      const enhancedError = {
        ...errorData,
        response: error.response,
        message: errorData.message || error.message || 'Registration failed'
      }
      throw enhancedError
    }
  }

  /**
   * Onboarding: set the workspace role a new social-signin user chose (optionally joining a
   * company). The server reissues tokens because the role changed, so we re-seat auth and refresh
   * the profile for the new roles/organization.
   */
  const chooseRole = async (data: ChooseRoleRequest): Promise<AuthResponse> => {
    try {
      const authData = await authApi.chooseRole(data)
      setAuth(authData)
      await hydrateUser()
      return authData
    } catch (error: any) {
      throw error.response?.data || error
    }
  }

  const logout = async (): Promise<void> => {
    try {
      await authApi.logout()
    } catch (error) {
      // Ignore logout errors
      console.error('Logout error:', error)
    } finally {
      setMustChangePassword(false)
      token.value = null
      refreshTokenValue.value = null
      user.value = null
      localStorage.removeItem('accessToken')
      localStorage.removeItem('refreshToken')
      localStorage.removeItem('user')
      forgetGoogleSelection()
    }
  }

  const refreshToken = async (): Promise<RefreshTokenResponse> => {
    if (!refreshTokenValue.value) {
      throw new Error('No refresh token available')
    }

    try {
      const response = await authApi.refreshToken(refreshTokenValue.value)
      token.value = response.accessToken
      refreshTokenValue.value = response.refreshToken
      localStorage.setItem('accessToken', response.accessToken)
      localStorage.setItem('refreshToken', response.refreshToken)
      return response
    } catch (error: any) {
      // Refresh failed, clear auth state
      await logout()
      throw error.response?.data || error
    }
  }

  const setAuth = (authData: AuthResponse): void => {
    token.value = authData.accessToken
    refreshTokenValue.value = authData.refreshToken
    user.value = {
      id: authData.userId,
      email: authData.email,
      firstName: authData.firstName,
      lastName: authData.lastName,
      roles: authData.roles || [],
      scopes: authData.scopes || [],
      organizationId: authData.organizationId ?? null
    }
    localStorage.setItem('accessToken', authData.accessToken)
    localStorage.setItem('refreshToken', authData.refreshToken)
    localStorage.setItem('user', JSON.stringify(user.value))
  }

  /**
   * Re-reads the account after the server changed its role or company (a join request withdrawn or
   * declined): new tokens for the new role, then the profile.
   */
  const reloadAccount = async (): Promise<void> => {
    if (!refreshTokenValue.value) return
    setAuth((await authApi.refreshToken(refreshTokenValue.value)) as unknown as AuthResponse)
    await hydrateUser()
  }

  const loadUserFromStorage = (): void => {
    const storedUser = localStorage.getItem('user')
    if (storedUser) {
      const parsed = JSON.parse(storedUser) as User
      user.value = {
        ...parsed,
        profileImageUrl: sanitizeProfileImageUrl(parsed.profileImageUrl)
      }
    }
  }

  // Load user from storage on initialization, then refresh profile from API (correct profileImageUrl)
  loadUserFromStorage()
  if (token.value) {
    void hydrateUser()
  }

  return {
    user,
    token,
    refreshToken: refreshTokenValue,
    isAuthenticated,
    hasRole,
    hasScope,
    isAdmin,
    isExhibitor,
    login,
    register,
    chooseRole,
    logout,
    refreshTokenMethod: refreshToken,
    setAuth,
    hydrateUser,
    reloadAccount
  }
})
