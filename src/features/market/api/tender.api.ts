/** Tenders and bids: public board, developer console, bidder console. */
import api from '@/shared/api/client'
import type { SellerSummary } from './market.api'

export type TenderStatus = 'DRAFT' | 'OPEN' | 'CLOSED' | 'UNDER_EVALUATION' | 'AWARDED' | 'CANCELLED'
export type TenderVisibility = 'PUBLIC' | 'INVITED'
export type EvaluationMethod = 'LOWEST_PRICE' | 'WEIGHTED'
export type BidStatus = 'DRAFT' | 'SUBMITTED' | 'WITHDRAWN' | 'SHORTLISTED' | 'REJECTED' | 'AWARDED'
export type VerificationLevel = 'NONE' | 'HALF' | 'FULL'

export interface TenderDocument {
  id: string
  fileName: string | null
  contentType: string | null
  caption: string | null
  url: string
}

export interface TenderQuestion {
  id: string
  organizationName: string | null
  mine: boolean
  question: string
  answer: string | null
  askedAt: string
  answeredAt: string | null
  published: boolean
}

export interface Eligibility {
  signedIn: boolean
  hasOrganization: boolean
  typeEligible: boolean
  verificationEligible: boolean
  invited: boolean
  owner: boolean
  canBid: boolean
  reason: string | null
}

export interface BidItem {
  id?: string
  description: string
  unit?: string | null
  quantity?: number | null
  unitPrice?: number | null
  lineTotal?: number | null
}

export interface BidVersion {
  versionNo: number
  totalAmount: number | null
  durationDays: number | null
  submittedAt: string
}

export interface Bid {
  id: string
  tenderId: string
  tenderReference: string
  tenderTitle: string
  bidder: SellerSummary
  status: BidStatus
  versionNo: number
  submittedAt: string | null
  unsealed: boolean
  totalAmount: number | null
  currency: string
  vatInclusive: boolean
  durationDays: number | null
  startAvailableFrom: string | null
  validityDays: number | null
  methodology: string | null
  team: string | null
  referencesText: string | null
  items: BidItem[]
  versions: BidVersion[]
  scorePrice: number | null
  scoreExperience: number | null
  scoreDuration: number | null
  scoreQuality: number | null
  scoreTotal: number | null
  evaluatorNotes: string | null
  updatedAt: string
}

export interface Tender {
  id: string
  reference: string
  developer: SellerSummary
  categoryId: string
  categorySlug: string
  categoryNameEn: string
  categoryNameAm: string | null
  title: string
  scopeEn: string | null
  scopeAm: string | null
  siteLocation: string | null
  region: string | null
  latitude: number | null
  longitude: number | null
  projectId: string | null
  budgetMin: number | null
  budgetMax: number | null
  currency: string
  budgetVisible: boolean
  eligibleOrgTypes: string[]
  minVerification: VerificationLevel
  requiredDocuments: string[]
  visibility: TenderVisibility
  evaluationMethod: EvaluationMethod
  weightPrice: number
  weightExperience: number
  weightDuration: number
  weightQuality: number
  status: TenderStatus
  publishedAt: string | null
  questionsDeadline: string | null
  submissionDeadline: string | null
  openingAt: string | null
  expectedAwardAt: string | null
  openedAt: string | null
  awardedAt: string | null
  awardedBidId: string | null
  awardedTo: string | null
  awardReason: string | null
  cancelReason: string | null
  acceptingBids: boolean
  bidCount: number
  invitationCount: number
  viewCount: number
  documents: TenderDocument[]
  questions: TenderQuestion[] | null
  eligibility: Eligibility | null
  myBid: Bid | null
  createdAt: string
  updatedAt: string
}

export interface TenderRequest {
  categoryId: string
  title: string
  scopeEn?: string
  scopeAm?: string
  siteLocation?: string
  region?: string
  latitude?: number | null
  longitude?: number | null
  projectId?: string | null
  budgetMin?: number | null
  budgetMax?: number | null
  currency?: string
  budgetVisible?: boolean
  eligibleOrgTypes?: string[]
  minVerification?: VerificationLevel
  requiredDocuments?: string[]
  visibility?: TenderVisibility
  evaluationMethod?: EvaluationMethod
  weightPrice?: number
  weightExperience?: number
  weightDuration?: number
  weightQuality?: number
  questionsDeadline?: string | null
  submissionDeadline?: string | null
  openingAt?: string | null
  expectedAwardAt?: string | null
  publish?: boolean
}

export interface Invitation {
  id: string
  organizationId: string
  organizationName: string
  organizationType: string
  verificationLevel: string | null
  source: 'AUTO_MATCH' | 'MANUAL'
  notifiedAt: string | null
  viewedAt: string | null
  declinedAt: string | null
  bidSubmitted: boolean
}

export interface BidRequest {
  totalAmount?: number | null
  vatInclusive?: boolean
  durationDays?: number | null
  startAvailableFrom?: string | null
  validityDays?: number | null
  methodology?: string
  team?: string
  referencesText?: string
  items?: BidItem[]
}

export interface TenderPage {
  content: Tender[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export interface TenderSummary {
  open: number
  awarded: number
  developers: number
}

export interface BidPrefs {
  autoInvite: boolean
  categoryIds: string[]
}

export const tenderApi = {
  async board(params: { category?: string; region?: string; q?: string; status?: TenderStatus | null; organizationId?: string; page?: number; size?: number }): Promise<TenderPage> {
    return (await api.get<TenderPage>('/market/tenders', { params })).data
  },
  async summary(): Promise<TenderSummary> {
    return (await api.get<TenderSummary>('/market/tenders/summary')).data
  },
  async detail(reference: string): Promise<Tender> {
    return (await api.get<Tender>(`/market/tenders/${encodeURIComponent(reference)}`)).data
  }
}

export const developerTenderApi = {
  async mine(): Promise<Tender[]> {
    return (await api.get<Tender[]>('/developer/tenders')).data
  },
  async one(id: string): Promise<Tender> {
    return (await api.get<Tender>(`/developer/tenders/${id}`)).data
  },
  async create(body: TenderRequest): Promise<Tender> {
    return (await api.post<Tender>('/developer/tenders', body)).data
  },
  async update(id: string, body: TenderRequest): Promise<Tender> {
    return (await api.put<Tender>(`/developer/tenders/${id}`, body)).data
  },
  async publish(id: string): Promise<Tender> {
    return (await api.post<Tender>(`/developer/tenders/${id}/publish`)).data
  },
  async cancel(id: string, reason?: string): Promise<Tender> {
    return (await api.post<Tender>(`/developer/tenders/${id}/cancel`, { reason })).data
  },
  async close(id: string): Promise<Tender> {
    return (await api.post<Tender>(`/developer/tenders/${id}/close`)).data
  },
  /** Takes bids again until a new deadline. The server refuses once bids were opened and read. */
  async reopen(id: string, submissionDeadline: string): Promise<Tender> {
    return (await api.post<Tender>(`/developer/tenders/${id}/reopen`, { submissionDeadline })).data
  },
  async invite(id: string, organizationIds: string[]): Promise<Tender> {
    return (await api.post<Tender>(`/developer/tenders/${id}/invite`, { organizationIds })).data
  },
  async invitations(id: string): Promise<Invitation[]> {
    return (await api.get<Invitation[]>(`/developer/tenders/${id}/invitations`)).data
  },
  async answer(id: string, questionId: string, answer: string, publish = true): Promise<Tender> {
    return (await api.post<Tender>(`/developer/tenders/${id}/questions/${questionId}/answer`, { answer, publish })).data
  },
  async addDocuments(id: string, files: File[], captions?: string[]): Promise<Tender> {
    const fd = new FormData()
    files.forEach((f) => fd.append('files', f))
    ;(captions || []).forEach((c) => fd.append('captions', c))
    return (await api.post<Tender>(`/developer/tenders/${id}/documents`, fd, { headers: { 'Content-Type': 'multipart/form-data' } })).data
  },
  async removeDocument(id: string, docId: string): Promise<Tender> {
    return (await api.delete<Tender>(`/developer/tenders/${id}/documents/${docId}`)).data
  },
  async bids(id: string): Promise<Bid[]> {
    return (await api.get<Bid[]>(`/developer/tenders/${id}/bids`)).data
  },
  async score(id: string, bidId: string, body: { experience?: number | null; duration?: number | null; quality?: number | null; notes?: string }): Promise<Bid> {
    return (await api.post<Bid>(`/developer/tenders/${id}/bids/${bidId}/score`, body)).data
  },
  async shortlist(id: string, bidId: string, value = true): Promise<Bid> {
    return (await api.post<Bid>(`/developer/tenders/${id}/bids/${bidId}/shortlist`, null, { params: { value } })).data
  },
  async rejectBid(id: string, bidId: string, reason?: string): Promise<Bid> {
    return (await api.post<Bid>(`/developer/tenders/${id}/bids/${bidId}/reject`, { reason })).data
  },
  async award(id: string, bidId: string, reason?: string, messageToOthers?: string): Promise<Tender> {
    return (await api.post<Tender>(`/developer/tenders/${id}/award`, { bidId, reason, messageToOthers })).data
  }
}

export const bidApi = {
  async invitations(): Promise<Tender[]> {
    return (await api.get<Tender[]>('/bids/invitations')).data
  },
  async mine(): Promise<Bid[]> {
    return (await api.get<Bid[]>('/bids/mine')).data
  },
  async decline(tenderId: string): Promise<Tender> {
    return (await api.post<Tender>(`/bids/tenders/${tenderId}/decline`)).data
  },
  async draft(tenderId: string): Promise<Bid> {
    return (await api.get<Bid>(`/bids/tenders/${tenderId}/draft`)).data
  },
  async saveDraft(tenderId: string, body: BidRequest): Promise<Bid> {
    return (await api.put<Bid>(`/bids/tenders/${tenderId}/draft`, body)).data
  },
  async submit(tenderId: string, body?: BidRequest): Promise<Bid> {
    return (await api.post<Bid>(`/bids/tenders/${tenderId}/submit`, body ?? null)).data
  },
  async withdraw(tenderId: string): Promise<Bid> {
    return (await api.post<Bid>(`/bids/tenders/${tenderId}/withdraw`)).data
  },
  async ask(tenderId: string, question: string): Promise<Tender> {
    return (await api.post<Tender>(`/bids/tenders/${tenderId}/questions`, { question })).data
  },
  async prefs(): Promise<BidPrefs> {
    return (await api.get<BidPrefs>('/bids/settings')).data
  },
  async savePrefs(body: Partial<BidPrefs>): Promise<BidPrefs> {
    return (await api.put<BidPrefs>('/bids/settings', body)).data
  }
}

export const ORG_TYPES = ['CONTRACTOR', 'FINISHING_CONTRACTOR', 'CONSULTANT_ARCHITECT', 'SUPPLIER'] as const

/** Days (fractional) until a deadline; negative once passed. */
export function daysUntil(iso: string | null | undefined): number | null {
  if (!iso) return null
  return (new Date(iso).getTime() - Date.now()) / 86400000
}

export function budgetLabel(t: Pick<Tender, 'budgetMin' | 'budgetMax' | 'currency'>): string | null {
  if (t.budgetMin == null && t.budgetMax == null) return null
  const f = (n: number) => `${t.currency} ${Math.round(n).toLocaleString()}`
  if (t.budgetMin != null && t.budgetMax != null) return `${f(t.budgetMin)} – ${f(t.budgetMax)}`
  return f((t.budgetMin ?? t.budgetMax) as number)
}

export const adminTenderApi = {
  async list(params: { status?: TenderStatus | null; q?: string; page?: number; size?: number }): Promise<TenderPage> {
    return (await api.get<TenderPage>('/admin/market/tenders', { params })).data
  },
  async one(id: string): Promise<Tender> {
    return (await api.get<Tender>(`/admin/market/tenders/${id}`)).data
  },
  async bids(id: string): Promise<Bid[]> {
    return (await api.get<Bid[]>(`/admin/market/tenders/${id}/bids`)).data
  },
  async cancel(id: string, reason?: string): Promise<Tender> {
    return (await api.post<Tender>(`/admin/market/tenders/${id}/cancel`, { reason })).data
  }
}
