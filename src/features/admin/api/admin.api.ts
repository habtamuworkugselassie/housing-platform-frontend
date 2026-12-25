/**
 * Admin API Service
 * 
 * API client for admin management endpoints.
 */
import api from '@/shared/api/client'
import type { AxiosResponse } from 'axios'
import type {
  AdminStats,
  UserManagementRequest,
  UserCreateRequest,
  OrganizationManagementRequest,
  OrganizationCreateRequest,
  OrganizationDocumentReviewsPatchRequest,
  OrganizationUpdateRequest,
  SupplierSubcategory,
  SupplierSubcategoryRequest,
  PropertyManagementRequest,
  AdminFilters,
  DisplaySettings,
  AdminExhibitionInterest,
  ProvisionOrganizationPrimaryUserPayload,
  OrganizationAccount,
  CreateOrganizationAccountRequest,
  SetAccountPasswordRequest,
  UpdateAccountStatusRequest,
  UserStatus
} from './admin.types'
// Pagination types
interface PageRequest {
  page?: number
  size?: number
  sort?: string
}

interface PaginatedResponse<T> {
  content: T[]
  totalElements: number
  totalPages: number
  size: number
  number: number
}

export type ExhibitionInterestsPage = PaginatedResponse<AdminExhibitionInterest>

export interface AppDebugState {
  on: boolean
  failures: number
}

/** One thing that failed on a phone, as the app reported it. */
export interface AppFailure {
  id: string
  occurredAt: string
  receivedAt?: string | null
  kind: string
  method?: string | null
  path?: string | null
  status?: number | null
  durationMs?: number | null
  message?: string | null
  detail?: string | null
  appVersion?: string | null
  appBuild?: string | null
  platform?: string | null
  osVersion?: string | null
  language?: string | null
  installId?: string | null
}

export const adminApi = {
  /**
   * Get admin dashboard statistics
   * Returns the full AxiosResponse so useApi.execute can extract response.data
   */
  getStats: async (): Promise<AxiosResponse<AdminStats>> => {
    const response = await api.get('/admin/stats')
    return response
  },

  /**
   * Exhibition interest leads (public form submissions), paginated. Admin only.
   */
  inviteLeadToReserve: async (interestId: string): Promise<AxiosResponse<any>> => {
    return api.post(`/admin/exhibition-interests/${interestId}/invite-to-reserve`)
  },

  getExhibitionInterests: async (
    pageRequest?: PageRequest & { q?: string; type?: string }
  ): Promise<AxiosResponse<ExhibitionInterestsPage>> => {
    const response = await api.get<ExhibitionInterestsPage>('/admin/exhibition-interests', {
      params: pageRequest || {}
    })
    return response
  },

  /**
   * Verify exhibition lead: create primary org user (admin-chosen password) and mark contact verified.
   */
  verifyExhibitionInterestContact: async (
    interestId: string,
    body: ProvisionOrganizationPrimaryUserPayload
  ): Promise<AdminExhibitionInterest> => {
    const response = await api.put<AdminExhibitionInterest>(
      `/admin/exhibition-interests/${interestId}/verify-contact`,
      body
    )
    return response.data
  },

  /**
   * Get all users with pagination and filters
   * Returns the full AxiosResponse so useApi.execute can extract response.data
   */
  getUsers: async (filters, pageRequest): Promise<AxiosResponse<any>> => {
    const params = { ...filters, ...pageRequest }
    const response = await api.get('/users', { params })
    return response
  },

  /**
   * Create user (admin only). Any role including ADMIN is allowed.
   */
  createUser: async (body: UserCreateRequest): Promise<AxiosResponse<any>> => {
    return api.post('/users', body)
  },

  /**
   * Update user (admin)
   */
  updateUser: async (id: string, user: UserManagementRequest): Promise<AxiosResponse<any>> => {
    return api.put(`/users/${id}`, user)
  },

  /**
   * Get all organizations with filters
   * Returns the full AxiosResponse so useApi.execute can extract response.data
   */
  getOrganizations: async (filters?: AdminFilters): Promise<AxiosResponse<any[]>> => {
    const response = await api.get('/organizations', { params: filters || {} })
    return response
  },

  /**
   * Approve organization
   */
  setOrganizationSample: async (id: string, sample: boolean): Promise<any> => {
    const response = await api.patch(`/organizations/${id}/sample`, { sample })
    return response.data
  },

  approveOrganization: async (id: string): Promise<any> => {
    const response = await api.put(`/organizations/${id}/approve`)
    return response.data
  },

  /**
   * Reject organization
   */
  rejectOrganization: async (id: string, reason: string): Promise<any> => {
    const response = await api.put(`/organizations/${id}/reject`, reason ? { reason } : {})
    return response.data
  },

  /**
   * Create organization (admin only) – register organization with full details (e.g. REAL_ESTATE_COMPANY, BANK, SUPPLIER, CONTRACTOR, DEVELOPER)
   */
  createOrganization: async (body: OrganizationCreateRequest): Promise<any> => {
    const response = await api.post('/admin/organizations', body)
    return response.data
  },

  /**
   * Update organization (admin can update any organization)
   */
  updateOrganization: async (id: string, body: OrganizationUpdateRequest): Promise<any> => {
    const response = await api.put(`/organizations/${id}`, body)
    return response.data
  },

  /**
   * Admin only: partial update of document review status/comments.
   */
  patchOrganizationDocumentReviews: async (
    id: string,
    body: OrganizationDocumentReviewsPatchRequest
  ): Promise<any> => {
    const response = await api.patch(`/organizations/${id}/document-reviews`, body)
    return response.data
  },

  /**
   * Get organization by ID (includes logo and media)
   */
  getOrganizationById: async (id: string): Promise<any> => {
    const response = await api.get(`/organizations/${id}`)
    return response.data
  },

  patchOrganizationSupplierSubcategories: async (
    id: string,
    body: { supplierSubcategoryIds: string[] }
  ): Promise<any> => {
    const response = await api.patch(`/organizations/${id}/supplier-subcategories`, body)
    return response.data
  },

  getSupplierSubcategoriesPublic: async (): Promise<SupplierSubcategory[]> => {
    const response = await api.get<SupplierSubcategory[]>('/supplier-subcategories')
    return response.data
  },

  getSupplierSubcategoriesAdmin: async (): Promise<SupplierSubcategory[]> => {
    const response = await api.get<SupplierSubcategory[]>('/supplier-subcategories/admin')
    return response.data
  },

  createSupplierSubcategory: async (
    body: SupplierSubcategoryRequest
  ): Promise<SupplierSubcategory> => {
    const response = await api.post<SupplierSubcategory>('/supplier-subcategories', body)
    return response.data
  },

  updateSupplierSubcategory: async (
    id: string,
    body: SupplierSubcategoryRequest
  ): Promise<SupplierSubcategory> => {
    const response = await api.put<SupplierSubcategory>(`/supplier-subcategories/${id}`, body)
    return response.data
  },

  deleteSupplierSubcategory: async (id: string): Promise<void> => {
    await api.delete(`/supplier-subcategories/${id}`)
  },

  /**
   * Upload organization media (logo, images, videos). Use FormData: files + mediaKind (LOGO | IMAGE | VIDEO).
   * Returns full AxiosResponse so useApi.execute can extract response.data (updated organization).
   */
  uploadOrganizationMedia: async (
    id: string,
    files: File[],
    mediaKind: 'LOGO' | 'IMAGE' | 'VIDEO' = 'IMAGE'
  ): Promise<AxiosResponse<any>> => {
    const formData = new FormData()
    files.forEach((f) => formData.append('files', f))
    formData.append('mediaKind', mediaKind)
    // Do not set Content-Type: let the browser set multipart/form-data with boundary
    const response = await api.post(`/organizations/${id}/media`, formData)
    return response
  },

  /**
   * Delete organization media attachment.
   * Returns full AxiosResponse so useApi.execute can extract response.data (updated organization).
   */
  deleteOrganizationMedia: async (id: string, attachmentId: string): Promise<AxiosResponse<any>> => {
    const response = await api.delete(`/organizations/${id}/media/${attachmentId}`)
    return response
  },

  /**
   * Upload organization document (business registration, license, VAT, TIN).
   * documentType: BUSINESS_REGISTRATION | LICENSE | VAT_REGISTRATION | TIN_REGISTRATION.
   */
  uploadOrganizationDocument: async (
    id: string,
    documentType: 'BUSINESS_REGISTRATION' | 'LICENSE' | 'VAT_REGISTRATION' | 'TIN_REGISTRATION',
    file: File
  ): Promise<AxiosResponse<any>> => {
    const formData = new FormData()
    formData.append('documentType', documentType)
    formData.append('file', file)
    const response = await api.post(`/organizations/${id}/documents`, formData)
    return response
  },

  /**
   * Suspend organization (admin only)
   */
  suspendOrganization: async (id: string, reason?: string): Promise<any> => {
    const response = await api.put(`/organizations/${id}/suspend`, reason != null ? { reason } : {})
    return response.data
  },

  /**
   * Reactivate suspended organization and its sponsorship applications (admin only)
   */
  reactivateOrganization: async (id: string): Promise<any> => {
    const response = await api.put(`/organizations/${id}/reactivate`)
    return response.data
  },

  /**
   * Get active sponsorship packages (for assign dropdown)
   */
  getActiveSponsorships: async (): Promise<any[]> => {
    const response = await api.get('/sponsorships/active')
    return response.data
  },

  /**
   * Get sponsorship applications for an organization (admin)
   */
  getSponsorshipApplicationsByOrganization: async (organizationId: string): Promise<any[]> => {
    const response = await api.get(`/sponsorships/applications/organization/${organizationId}`)
    return response.data
  },

  /**
   * All pending marketplace sponsorship applications (admin). For Exhibition Leads / review queues.
   */
  getPendingSponsorshipApplications: async (): Promise<any[]> => {
    const response = await api.get('/sponsorships/applications/pending')
    return response.data
  },

  /**
   * Assign organization to sponsorship (admin) – create application, optional auto-approve
   */
  assignOrganizationToSponsorship: async (body: {
    organizationId: string
    sponsorshipId: string
    startDate: string
    endDate: string
    notes?: string
    amount?: number
    paymentReference?: string
    autoApprove?: boolean
  }): Promise<any> => {
    const response = await api.post('/sponsorships/applications/admin', body)
    return response.data
  },

  /**
   * Approve sponsorship application (admin)
   */
  approveSponsorshipApplication: async (applicationId: string, notes?: string): Promise<any> => {
    const response = await api.put(`/sponsorships/applications/${applicationId}/approve`, {
      notes: notes ?? 'Approved by admin'
    })
    return response.data
  },

  verifyOrganizationForSponsorshipApplication: async (applicationId: string): Promise<any> => {
    const response = await api.put(
      `/sponsorships/applications/${applicationId}/verify-organization`
    )
    return response.data
  },

  verifyUserForSponsorshipApplication: async (
    applicationId: string,
    body?: ProvisionOrganizationPrimaryUserPayload | null
  ): Promise<any> => {
    const response = await api.put(
      `/sponsorships/applications/${applicationId}/verify-user`,
      body ?? undefined
    )
    return response.data
  },

  /**
   * Reject sponsorship application (admin)
   */
  rejectSponsorshipApplication: async (applicationId: string, reason: string): Promise<any> => {
    const response = await api.put(`/sponsorships/applications/${applicationId}/reject`, {
      reason
    })
    return response.data
  },

  /**
   * Cancel approved sponsorship application (admin)
   */
  cancelSponsorshipApplication: async (applicationId: string): Promise<void> => {
    await api.put(`/sponsorships/applications/${applicationId}/cancel`)
  },

  /**
   * Get all properties with filters
   */
  /** `filters` may be the shared table's whole request (`pageParams`). */
  getProperties: async (filters, pageRequest = {}) => {
    const params = { ...filters, ...pageRequest }
    const response = await api.get('/properties', { params })
    return response.data
  },

  /**
   * Get property by ID (full details including images)
   */
  getPropertyById: async (id: string): Promise<any> => {
    const response = await api.get(`/properties/${id}`)
    return response.data
  },

  /**
   * Create property (admin can create for any real estate company)
   */
  createProperty: async (property: PropertyManagementRequest): Promise<any> => {
    const response = await api.post('/properties', property)
    return response.data
  },

  /**
   * Update property (admin can update any property)
   */
  updateProperty: async (id: string, property: PropertyManagementRequest): Promise<any> => {
    const response = await api.put(`/properties/${id}`, property)
    return response.data
  },

  /**
   * Upload property media (images/videos)
   */
  uploadPropertyMedia: async (propertyId: string, files: File[]): Promise<any> => {
    const formData = new FormData()
    files.forEach((f) => formData.append('files', f))
    // Do not set Content-Type: let the browser set multipart/form-data with boundary
    const response = await api.post(`/properties/${propertyId}/images`, formData)
    return response.data
  },

  /**
   * Create simplified property financing offer (bank + coverage percentage)
   */
  createPropertyFinancingOffer: async (
    propertyId: string,
    bankId: string,
    coveragePercentage: number
  ): Promise<any> => {
    const response = await api.post(
      `/properties/${propertyId}/financing-offers`,
      { coveragePercentage },
      { params: { bankId } }
    )
    return response.data
  },

  /**
   * Get financing offers linked to a property
   */
  getPropertyFinancingOffers: async (propertyId: string): Promise<any[]> => {
    const response = await api.get(`/properties/${propertyId}/financing-offers`)
    return Array.isArray(response.data) ? response.data : []
  },

  /**
   * Delete a property with its pictures, documents, tour and reviews. Refused when it has
   * purchase orders.
   */
  deleteProperty: async (propertyId: string): Promise<void> => {
    await api.delete(`/properties/${propertyId}`)
  },

  /**
   * Delete property image
   */
  deletePropertyImage: async (propertyId: string, imageId: string): Promise<any> => {
    const response = await api.delete(`/properties/${propertyId}/images/${imageId}`)
    return response.data
  },

  /**
   * Get all buildings
   */
  getBuildings: async (filters?: AdminFilters): Promise<any[]> => {
    const response = await api.get('/buildings', { params: filters })
    return response.data
  },

  /**
   * Create building (admin can create for any real estate company)
   */
  createBuilding: async (companyId: string, building: any): Promise<any> => {
    const response = await api.post(`/buildings/companies/${companyId}`, building)
    return response.data
  },

  /**
   * Update building (admin can update any building)
   */
  updateBuilding: async (companyId: string, buildingId: string, building: any): Promise<any> => {
    const response = await api.put(`/buildings/${buildingId}/companies/${companyId}`, building)
    return response.data
  },

  /**
   * Delete building
   */
  deleteBuilding: async (companyId: string, buildingId: string): Promise<void> => {
    await api.delete(`/buildings/${buildingId}/companies/${companyId}`)
  },

  /**
   * Get all construction projects
   */
  /** `filters` may be the shared table's whole request (`pageParams`). */
  getConstructionProjects: async (filters, pageRequest = {}) => {
    const params = { ...filters, ...pageRequest }
    const response = await api.get('/construction-projects', { params })
    return response.data
  },

  /**
   * Get all loan applications
   */
  /** `filters` may be the shared table's whole request (`pageParams`). */
  getLoanApplications: async (filters, pageRequest = {}) => {
    const params = { ...filters, ...pageRequest }
    const response = await api.get('/loan-applications', { params })
    return response.data
  },

  /**
   * Get all credit products
   */
  getCreditProducts: async (filters?: AdminFilters): Promise<any[]> => {
    const response = await api.get('/credit-products', { params: filters })
    return response.data
  },

  /** Landing page carousel / sidebar rotation timings (admin) */
  getDisplaySettings: async (): Promise<DisplaySettings> => {
    const response = await api.get<DisplaySettings>('/admin/display-settings')
    return response.data
  },

  updateDisplaySettings: async (body: DisplaySettings): Promise<DisplaySettings> => {
    const response = await api.put<DisplaySettings>('/admin/display-settings', body)
    return response.data
  },

  /** The first and last day of the Expo (super admin). Answers with the display settings. */
  updateExpoDates: async (body: { startDate: string; endDate: string }): Promise<DisplaySettings> => {
    const response = await api.put<DisplaySettings>('/admin/display-settings/expo-dates', body)
    return response.data
  },

  // --- The app's debugging --------------------------------------------------
  /** Whether testing builds of the app are asked to report what fails, and how many reports are kept. */
  appDebug: async (): Promise<AppDebugState> => (await api.get<AppDebugState>('/admin/app-debug')).data,

  setAppDebug: async (on: boolean): Promise<AppDebugState> => (await api.put<AppDebugState>('/admin/app-debug', { on })).data,

  /** What phones reported: a page, as the shared table asks for it. */
  appFailures: async (params: Record<string, unknown>) => (await api.get('/admin/app-debug/failures', { params })).data,

  clearAppFailures: async (): Promise<AppDebugState> => (await api.delete<AppDebugState>('/admin/app-debug/failures')).data,

  // --- Exhibition visitor video feedback moderation -------------------------
  /** The whole request of the shared table (`pageParams`), or the older status, page and size. */
  listVideoFeedback: async (status: string | Record<string, unknown> = '', page = 0, size = 25) => {
    const params: Record<string, unknown> = typeof status === 'object' ? { ...status } : { page, size }
    if (typeof status === 'string' && status) params.status = status
    const response = await api.get('/admin/exhibition/video-feedback', { params })
    return response.data
  },
  approveVideoFeedback: async (id: string) =>
    (await api.put(`/admin/exhibition/video-feedback/${id}/approve`)).data,
  rejectVideoFeedback: async (id: string) =>
    (await api.put(`/admin/exhibition/video-feedback/${id}/reject`)).data,
  deleteVideoFeedback: async (id: string) =>
    (await api.delete(`/admin/exhibition/video-feedback/${id}`)).data,

  // --- Live broadcast moderation --------------------------------------------
  /** The whole request of the shared table (`pageParams`), or the older status, page and size. */
  listLiveBroadcasts: async (status: string | Record<string, unknown> = '', page = 0, size = 25) => {
    const params: Record<string, unknown> = typeof status === 'object' ? { ...status } : { page, size }
    if (typeof status === 'string' && status) params.status = status
    const response = await api.get('/admin/exhibition/live', { params })
    return response.data
  },
  approveLiveBroadcast: async (id: string) =>
    (await api.put(`/admin/exhibition/live/${id}/approve`)).data,
  rejectLiveBroadcast: async (id: string) =>
    (await api.put(`/admin/exhibition/live/${id}/reject`)).data,
  endLiveBroadcast: async (id: string) =>
    (await api.put(`/admin/exhibition/live/${id}/end`)).data,
  /** After a report: ends the broadcast if it is live and stops offering its replay. */
  takeDownLiveBroadcast: async (id: string) =>
    (await api.put(`/admin/exhibition/live/${id}/take-down`)).data,
  createLiveIngress: async (id: string, type = 'RTMP') =>
    (await api.post(`/admin/exhibition/live/${id}/ingress`, null, { params: { type } })).data,

  // --- Social simulcast (re-stream a live broadcast to YouTube/Facebook/TikTok) ---
  startSimulcast: async (id: string, targetIds: string[] = []) =>
    (await api.post(`/admin/exhibition/live/${id}/simulcast`, { targetIds })).data,
  stopSimulcast: async (id: string) =>
    (await api.delete(`/admin/exhibition/live/${id}/simulcast`)).data,
  listSimulcastTargets: async () =>
    (await api.get('/admin/exhibition/simulcast-targets')).data,
  createSimulcastTarget: async (payload: {
    platform: string
    label: string
    rtmpUrl: string
    streamKey: string
    enabled: boolean
  }) => (await api.post('/admin/exhibition/simulcast-targets', payload)).data,
  updateSimulcastTarget: async (
    id: string,
    payload: { platform: string; label: string; rtmpUrl: string; streamKey?: string; enabled: boolean }
  ) => (await api.put(`/admin/exhibition/simulcast-targets/${id}`, payload)).data,
  deleteSimulcastTarget: async (id: string) =>
    (await api.delete(`/admin/exhibition/simulcast-targets/${id}`)).data,

  // --- Company logins (Admin -> Organizations -> Accounts) ------------------
  // Listing is ADMIN_SECURED; every mutation below is SUPER_ADMIN_SECURED and
  // returns 403 for a plain admin. Callers gate the controls on the role.

  /** List the logins issued to an organization. Readable by any admin. */
  getOrganizationAccounts: async (organizationId: string): Promise<OrganizationAccount[]> => {
    const response = await api.get<OrganizationAccount[]>(
      `/organizations/${organizationId}/users`
    )
    return response.data
  },

  /** Issue a new login for the organization. Super admin only. */
  createOrganizationAccount: async (
    organizationId: string,
    body: CreateOrganizationAccountRequest
  ): Promise<OrganizationAccount> => {
    const response = await api.post<OrganizationAccount>(
      `/organizations/${organizationId}/users`,
      body
    )
    return response.data
  },

  /** Set an account's password. Super admin only. */
  setOrganizationAccountPassword: async (
    organizationId: string,
    userId: string,
    password: string
  ): Promise<OrganizationAccount> => {
    const body: SetAccountPasswordRequest = { password }
    const response = await api.put<OrganizationAccount>(
      `/organizations/${organizationId}/users/${userId}/password`,
      body
    )
    return response.data
  },

  /** Activate or suspend an account. Super admin only. */
  setOrganizationAccountStatus: async (
    organizationId: string,
    userId: string,
    status: UserStatus
  ): Promise<OrganizationAccount> => {
    const body: UpdateAccountStatusRequest = { status }
    const response = await api.put<OrganizationAccount>(
      `/organizations/${organizationId}/users/${userId}/status`,
      body
    )
    return response.data
  },

  /** Promote an account to the organization's primary contact. Super admin only. */
  makeOrganizationAccountPrimaryContact: async (
    organizationId: string,
    userId: string
  ): Promise<OrganizationAccount> => {
    const response = await api.put<OrganizationAccount>(
      `/organizations/${organizationId}/users/${userId}/primary-contact`,
      {}
    )
    return response.data
  },

  /** Unlink an account from the organization. Super admin only. */
  unlinkOrganizationAccount: async (
    organizationId: string,
    userId: string
  ): Promise<void> => {
    await api.delete(`/organizations/${organizationId}/users/${userId}`)
  }
}
