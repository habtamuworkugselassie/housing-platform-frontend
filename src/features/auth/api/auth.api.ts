/**
 * Auth API Service
 * 
 * API client for authentication endpoints.
 * This is the contract between the frontend and backend auth API.
 */
import api from '@/shared/api/client'
import type {
  LoginRequest,
  RegisterRequest,
  AuthResponse,
  RefreshTokenResponse,
  ForgotPasswordRequest,
  ResetPasswordRequest,
  User,
  QuickRegisterRequest,
  GoogleLoginRequest,
  ChooseRoleRequest,
  ChangePasswordRequest,
  PaymentPreferencesRequest
} from './auth.types'

export const authApi = {
  /**
   * Login user
   */
  login: async (credentials: LoginRequest): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/login', credentials)
    return response.data
  },

  /**
   * Register new user
   */
  register: async (userData: RegisterRequest): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/register', userData)
    return response.data
  },

  /**
   * Minimal buyer registration (full name + phone; email/password optional). Signs the user in.
   */
  quickRegister: async (data: QuickRegisterRequest): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/quick-register', data)
    return response.data
  },

  /**
   * Sign in (or register as BUYER) with a Google ID token from Google Identity Services.
   */
  loginWithGoogle: async (data: GoogleLoginRequest): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/google', data)
    return response.data
  },

  /**
   * Onboarding: set the workspace role a new social-signin user chose, optionally joining an
   * existing approved company. Returns fresh tokens because the role (and scopes) changed.
   */
  chooseRole: async (data: ChooseRoleRequest): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/choose-role', data)
    return response.data
  },

  /**
   * Send a sign-in code for a phone number. The backend texts it (Brevo SMS) and emails it to the
   * address on the account, using whichever channels are configured.
   */
  // `phoneNumber` is the account's phone number or its email address; the API field keeps its name.
  requestOtpLogin: async (phoneNumber: string, lang?: 'en' | 'am'): Promise<void> => {
    await api.post('/auth/login/otp/send', lang ? { phoneNumber, lang } : { phoneNumber })
  },

  /**
   * Exchange a sign-in code for tokens.
   */
  // `phoneNumber` is the account's phone number or its email address; the API field keeps its name.
  confirmOtpLogin: async (phoneNumber: string, code: string): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/login/otp/confirm', { phoneNumber, code })
    return response.data
  },

  /**
   * Refresh access token
   */
  refreshToken: async (refreshToken: string): Promise<RefreshTokenResponse> => {
    const response = await api.post<RefreshTokenResponse>('/auth/refresh', {
      refreshToken
    })
    return response.data
  },

  /**
   * Current user (includes profileImageUrl from server — avoids stale localStorage URLs).
   */
  getCurrentUser: async (): Promise<User> => {
    const response = await api.get<User>('/users/me')
    return response.data
  },

  /** Sets a first password, or changes the current one. */
  changePassword: async (data: ChangePasswordRequest): Promise<User> => {
    const response = await api.post<User>('/users/me/password', data)
    return response.data
  },

  updatePaymentPreferences: async (data: PaymentPreferencesRequest): Promise<User> => {
    const response = await api.put<User>('/users/me/payment-preferences', data)
    return response.data
  },

  /**
   * Logout user (if backend supports it)
   */
  logout: async (): Promise<void> => {
    await api.post('/auth/logout')
  },

  /**
   * Request password reset email (link sent to email if account exists)
   */
  forgotPassword: async (data: ForgotPasswordRequest): Promise<void> => {
    await api.post('/auth/forgot-password', data)
  },

  /**
   * Reset password using token from email link
   */
  resetPassword: async (data: ResetPasswordRequest): Promise<void> => {
    await api.post('/auth/reset-password', data)
  },

}
