import api from '@/shared/api/client'
import type { PaginatedResponse } from '@/shared/types'
import type { PropertyDocument } from './documents.api'

/** The states of a verification case, as the server names them. */
export type VerificationStatus = 'DRAFT' | 'PENDING' | 'IN_REVIEW' | 'NEEDS_INFO' | 'VERIFIED' | 'REJECTED' | 'EXPIRED' | 'REVOKED'

/** What the seller states about the parcel and its owner. */
export interface VerificationDetails {
  subCity: string
  woreda: string
  houseNumber: string
  parcelUpic: string
  unitNumber: string
  titleDeedRef: string
  ownerName: string
  ownerFaydaNumber: string
  listedByRepresentative: boolean
}

export interface PropertyVerification extends Partial<VerificationDetails> {
  /** Null while the seller has not started a case. */
  id: string | null
  propertyId: string
  propertyTitle?: string
  propertyCity?: string
  status: VerificationStatus
  method?: string
  providerCode?: string
  confidenceLevel?: string
  jurisdictionCode?: string
  sellerKind?: 'COMPANY' | 'INDIVIDUAL'
  companyId?: string
  companyName?: string
  companyTin?: string
  companyVerificationLevel?: string
  infoRequest?: string
  rejectionReason?: string
  manualOverride?: boolean
  overrideReason?: string
  duplicateParcel?: boolean
  submittedAt?: string
  verifiedAt?: string
  expiresAt?: string
  createdAt?: string
  editable: boolean
  /** What is still needed before it can be sent; empty when it is ready. */
  missing?: string[]
  documents?: { document: PropertyDocument; changedSinceSubmitted: boolean }[]
  documentTypes?: { value: string; label: string; shownToBuyers: boolean }[]
  // reviewers only
  internalNotes?: string
  ownerMatch?: boolean
  parcelMatch?: boolean
  encumbranceChecked?: boolean
  poaValid?: boolean
  submittedByName?: string
  verifiedByName?: string
  sameParcel?: { verificationId: string; propertyId: string; propertyTitle: string; status: VerificationStatus }[]
  auditLog?: { fromStatus: VerificationStatus | null; toStatus: VerificationStatus; actorName: string | null; actorRole: string; notes: string | null; createdAt: string }[]
}

/** A reviewer's step: the note or reason, and for a verification the checklist. */
export interface VerificationDecision {
  note?: string
  ownerMatch?: boolean
  parcelMatch?: boolean
  encumbranceChecked?: boolean
  poaValid?: boolean
  validMonths?: number
}

/** A property's verification: the seller states and sends the case, a reviewer decides. */
export const verificationApi = {
  current: async (propertyId: string): Promise<PropertyVerification> => (await api.get<PropertyVerification>(`/properties/${propertyId}/verification`)).data,
  save: async (propertyId: string, details: Partial<VerificationDetails>): Promise<PropertyVerification> =>
    (await api.put<PropertyVerification>(`/properties/${propertyId}/verification`, details)).data,
  submit: async (propertyId: string): Promise<PropertyVerification> => (await api.post<PropertyVerification>(`/properties/${propertyId}/verification/submit`)).data,

  /** `params` is the shared table's request (`pageParams`). */
  adminList: async (params: Record<string, unknown> = {}): Promise<PaginatedResponse<PropertyVerification>> =>
    (await api.get<PaginatedResponse<PropertyVerification>>('/admin/property-verifications', { params })).data,
  adminGet: async (id: string): Promise<PropertyVerification> => (await api.get<PropertyVerification>(`/admin/property-verifications/${id}`)).data,
  adminCount: async (): Promise<number> => Number((await api.get<{ waiting: number }>('/admin/property-verifications/count')).data?.waiting) || 0,
  /** start-review, request-info, verify, override, reject, revoke. */
  act: async (id: string, step: string, decision: VerificationDecision = {}): Promise<PropertyVerification> =>
    (await api.post<PropertyVerification>(`/admin/property-verifications/${id}/${step}`, decision)).data,
  saveNotes: async (id: string, note: string): Promise<PropertyVerification> => (await api.put<PropertyVerification>(`/admin/property-verifications/${id}/notes`, { note })).data
}

/** A state as it is read: NEEDS_INFO -> "Needs info". Translated with `$trv` where it is shown. */
export const statusWords = (status?: string | null) => {
  const s = (status || '').toLowerCase().replace(/_/g, ' ')
  return s ? s[0].toUpperCase() + s.slice(1) : ''
}

export const VERIFICATION_STATUS_CLASS: Record<string, string> = {
  DRAFT: 'bg-gray-100 text-gray-700',
  PENDING: 'bg-amber-100 text-amber-800',
  IN_REVIEW: 'bg-blue-100 text-blue-800',
  NEEDS_INFO: 'bg-orange-100 text-orange-800',
  VERIFIED: 'bg-green-100 text-green-700',
  REJECTED: 'bg-red-100 text-red-700',
  EXPIRED: 'bg-gray-200 text-gray-700',
  REVOKED: 'bg-red-100 text-red-700'
}
