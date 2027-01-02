/**
 * Auth API Types
 * 
 * Type definitions for authentication API contracts.
 */

export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest {
  email: string
  password: string
  firstName: string
  lastName: string
  phoneNumber?: string
  role: 'BUYER' | 'REALTOR' | 'BANKER' | 'SUPPLIER'
  /** Approved organization on the marketplace, when joining an existing org */
  organizationId?: string
}

export interface AuthResponse {
  accessToken: string
  refreshToken: string
  userId: string
  email: string
  firstName: string
  lastName: string
  roles: string[]
  scopes: string[]
  /** Organization the account belongs to, when the server includes it at sign-in. */
  organizationId?: string | null
  /** True only when this sign-in just created the account — the client shows the role-choice step. */
  newUser?: boolean
  /** The account signed in with the shared starting password and must choose its own. */
  passwordChangeRequired?: boolean
}

/** Picking a workspace role during onboarding (after a Google/Apple sign-in opened a buyer account). */
export interface ChooseRoleRequest {
  role: 'BUYER' | 'REALTOR' | 'BANKER' | 'SUPPLIER'
  organizationId?: string | null
}

export interface RefreshTokenResponse {
  accessToken: string
  refreshToken: string
}

export interface ForgotPasswordRequest {
  email: string
}

export interface ResetPasswordRequest {
  token: string
  newPassword: string
}

export interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  phoneNumber?: string
  /** From GET /users/me or profile-image upload; use /api/v1/uploads/... for new uploads */
  profileImageUrl?: string | null
  roles: string[]
  scopes: string[]
  /** Real-estate company / bank the account belongs to, from GET /users/me. */
  organizationId?: string | null
  /** False: no password yet (signed up while ordering, or with Google). Null: not recorded. */
  passwordSet?: boolean | null
  /** Payment method preselected at checkout. */
  preferredPaymentMethod?: PaymentMethodPreference | null
  /** Mobile-money number Chapa is prefilled with for wallet payments. */
  paymentPhone?: string | null
}

export type PaymentMethodPreference = 'TELEBIRR' | 'CBE_BIRR' | 'MPESA' | 'AWASH_BIRR' | 'CARD'

export interface ChangePasswordRequest {
  /** Needed only when the account already has a password. */
  currentPassword?: string
  newPassword: string
}

export interface PaymentPreferencesRequest {
  preferredPaymentMethod: PaymentMethodPreference | null
  paymentPhone: string | null
}

/** Minimal buyer sign-up used from the purchase flow: name + phone, the rest optional. */
export interface QuickRegisterRequest {
  fullName: string
  /** Optional when an email is given: the account needs one of the two. */
  phoneNumber?: string
  email?: string
  password?: string
}

export interface GoogleLoginRequest {
  idToken: string
}
