import api from '@/shared/api/client'

export type JoinRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'WITHDRAWN'

export interface JoinRequest {
  id: string
  organizationId: string
  organizationName?: string
  userId: string
  applicantName?: string
  applicantEmail?: string
  requestedRole?: string
  status: JoinRequestStatus
  createdAt?: string
  decidedAt?: string
  decisionNote?: string
}

/**
 * Requests to join an existing company, and a company admin's decision on them. A user who joined
 * an existing company is read-only until their request is approved; the company's own admin
 * approves or declines, the applicant can withdraw their own.
 */
export const joinRequestsApi = {
  /** The signed-in user's own pending request, or null when there is none (204). */
  mine: async (): Promise<JoinRequest | null> => {
    const res = await api.get<JoinRequest>('/join-requests/mine')
    // 204 when none; anything without an id is not a request either.
    return res.status === 204 || !res.data?.id ? null : res.data
  },
  withdraw: async (requestId: string): Promise<void> => {
    await api.post(`/join-requests/${requestId}/withdraw`)
  },

  /** The company's join requests, for its own admin (pending by default). */
  listForCompany: async (organizationId: string, pendingOnly = true): Promise<JoinRequest[]> =>
    (await api.get<JoinRequest[]>(`/organizations/${organizationId}/join-requests`, { params: { pendingOnly } })).data,
  approve: async (organizationId: string, requestId: string): Promise<JoinRequest> =>
    (await api.post<JoinRequest>(`/organizations/${organizationId}/join-requests/${requestId}/approve`)).data,
  reject: async (organizationId: string, requestId: string, note?: string): Promise<JoinRequest> =>
    (await api.post<JoinRequest>(`/organizations/${organizationId}/join-requests/${requestId}/reject`, { note })).data,

  /** Platform admins: every company's pending requests (they decide for a company with no admin). */
  adminPending: async (): Promise<JoinRequest[]> => (await api.get<JoinRequest[]>('/admin/join-requests')).data,
  /** Super admins: the requests companies declined, for review. */
  adminDeclined: async (): Promise<JoinRequest[]> => (await api.get<JoinRequest[]>('/admin/join-requests/declined')).data
}

export const JOIN_REQUEST_STATUS_CLASS: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-800',
  APPROVED: 'bg-green-100 text-green-700',
  REJECTED: 'bg-red-100 text-red-700',
  WITHDRAWN: 'bg-gray-100 text-gray-600'
}
