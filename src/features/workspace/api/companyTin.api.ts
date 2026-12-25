import api from '@/shared/api/client'
import type { PaginatedResponse } from '@/shared/types'
import type { EtradeBusinessDetails } from '@/shared/api/etrade'

export type TinChangeStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED'
/** What eTrade gave for the new TIN: a record, no record, or no answer at all. */
export type TinEtradeOutcome = 'FOUND' | 'NOT_FOUND' | 'UNAVAILABLE'

export interface TinChange {
  id: string
  organizationId: string
  organizationName?: string
  currentTin?: string
  requestedTin: string
  reason?: string
  status: TinChangeStatus
  etradeOutcome: TinEtradeOutcome
  etradeBusinessName?: string
  etradeNameMatches?: boolean
  etradeLicenseActive?: boolean
  etradeCheckedAt?: string
  /** The record eTrade returned when it was asked (admins, one request). */
  etradeSnapshot?: EtradeBusinessDetails
  tinUsedByOther: boolean
  requestedByName?: string
  reviewedByName?: string
  reviewedAt?: string
  reviewNote?: string
  createdAt: string
}

export interface TinStatus {
  tin: string | null
  /** A TIN others rely on: it changes with a request, not by typing over it. */
  locked: boolean
  pending: TinChange | null
  history: TinChange[]
}

/** A company's TIN: where it stands, asking for a change, documents from eTrade; and the admins' queue. */
export const companyTinApi = {
  status: async (organizationId: string): Promise<TinStatus> => (await api.get<TinStatus>(`/organizations/${organizationId}/tin`)).data,
  /** A company whose TIN is not relied on yet writes it directly (ten digits). */
  setTin: async (organizationId: string, tin: string): Promise<TinStatus> => (await api.put<TinStatus>(`/organizations/${organizationId}/tin`, { tin })).data,
  request: async (organizationId: string, tin: string, reason: string): Promise<TinChange> =>
    (await api.post<TinChange>(`/organizations/${organizationId}/tin-changes`, { tin, reason })).data,
  cancel: async (organizationId: string, changeId: string): Promise<TinChange> =>
    (await api.post<TinChange>(`/organizations/${organizationId}/tin-changes/${changeId}/cancel`)).data,
  /** Writes the eTrade record as the registration and licence documents the company lacks. */
  documentsFromEtrade: async (organizationId: string): Promise<{ added: string[]; notOnEtrade: string[] }> =>
    (await api.post(`/organizations/${organizationId}/etrade-documents`)).data,

  /** `params` is the shared table's request (`pageParams`). */
  adminList: async (params: Record<string, unknown> = {}): Promise<PaginatedResponse<TinChange>> =>
    (await api.get<PaginatedResponse<TinChange>>('/admin/organization-tin-changes', { params })).data,
  adminGet: async (id: string): Promise<TinChange> => (await api.get<TinChange>(`/admin/organization-tin-changes/${id}`)).data,
  adminCount: async (): Promise<number> => Number((await api.get<{ waiting: number }>('/admin/organization-tin-changes/count')).data?.waiting) || 0,
  act: async (id: string, step: 'recheck' | 'approve' | 'reject', note?: string): Promise<TinChange> =>
    (await api.post<TinChange>(`/admin/organization-tin-changes/${id}/${step}`, { note })).data
}

export const TIN_CHANGE_STATUS_CLASS: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-800',
  APPROVED: 'bg-green-100 text-green-700',
  REJECTED: 'bg-red-100 text-red-700',
  CANCELLED: 'bg-gray-100 text-gray-600'
}

/** What eTrade said about a TIN, in words. Translated where it is shown. */
export function etradeOutcomeWords(c: Pick<TinChange, 'etradeOutcome' | 'etradeNameMatches'>): string {
  if (c.etradeOutcome === 'NOT_FOUND') return 'eTrade has no record of this TIN'
  if (c.etradeOutcome === 'UNAVAILABLE') return 'eTrade could not be asked'
  return c.etradeNameMatches === false ? 'On eTrade under another name' : 'On eTrade'
}
