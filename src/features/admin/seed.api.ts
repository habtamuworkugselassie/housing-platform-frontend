import api from '@/shared/api/client'
import { adminSampleApi } from '@/features/market/api/market.api'

export interface SeedCompany {
  key: string
  name: string | null
  seed: boolean
  loaded: boolean
  organizationStatus: string | null
  tier: string | null
  reservation: string | null
  reservationStatus: string | null
  booths: string[]
  amount: number | null
  amountPaid: number | null
  application: string | null
}
export interface SeedStatus {
  companies: number
  loaded: number
  details: SeedCompany[]
}
export interface SeedCompanyReport {
  key: string
  name: string
  organization: 'created' | 'existing' | 'skipped'
  buildingsAdded: number
  listingsAdded: number
  reservation: string | null
  booths: string[]
  notes: string[]
  amount: number | null
  application: string | null
  blockedBooths: SeedBlockedBooth[]
}
export interface SeedBlockedBooth {
  code: string
  status: string
  heldBy: string | null
  heldByCompany: string | null
}
export interface SeedReport {
  companies: number
  organizationsCreated: number
  details: SeedCompanyReport[]
}
export interface SampleSummary {
  organizations: number
  listings: number
  quoteRequests: number
  orders: number
  tenders: number
  bids: number
}
export interface SampleKept {
  kind: string
  name: string
  reason: string
}
export interface SampleState {
  present: boolean
  developerPresent: boolean
  preview: { willRemove: SampleSummary; kept: SampleKept[] } | null
}

export interface PurgeOrg {
  id: string
  name: string
  type: string | null
  status: string | null
  sample: boolean
  registrationNumber: string | null
  source: 'sample' | 'confirmed' | 'registered'
  createdAt: string | null
}
export interface PurgeAffected {
  table: string
  action: string
  rows: number
}
export interface PurgePreview {
  id: string
  name: string
  status: string | null
  sample: boolean
  blocked: boolean
  blockedReason: string | null
  rowsDeleted: number
  affected: PurgeAffected[]
}
export interface PurgeResult {
  name: string
  rowsDeleted: number
  rowsUnlinked: number
  affected: PurgeAffected[]
}

export const adminSeedApi = {
  async organizations(q?: string): Promise<PurgeOrg[]> {
    return (await api.get<PurgeOrg[]>('/admin/seed/organizations', { params: q ? { q } : {} })).data
  },
  async previewOrganization(id: string): Promise<PurgePreview> {
    return (await api.get<PurgePreview>(`/admin/seed/organizations/${id}/preview`)).data
  },
  async deleteOrganization(id: string, confirmName: string): Promise<PurgeResult> {
    return (await api.delete<PurgeResult>(`/admin/seed/organizations/${id}`, { params: { confirmName } })).data
  },
  async confirmedStatus(): Promise<SeedStatus> {
    return (await api.get<SeedStatus>('/admin/seed/confirmed-sponsors')).data
  },
  async loadConfirmed(approve = false): Promise<SeedReport> {
    return (await api.post<SeedReport>('/admin/seed/confirmed-sponsors', null, { params: { approve } })).data
  },
  async loadConfirmedExcel(file: File, approve = false): Promise<SeedReport> {
    const form = new FormData()
    form.append('file', file)
    return (await api.post<SeedReport>('/admin/seed/confirmed-sponsors/excel', form, { params: { approve }, headers: { 'Content-Type': 'multipart/form-data' } })).data
  },
  async confirmedTemplate(): Promise<Blob> {
    return (await api.get<Blob>('/admin/seed/confirmed-sponsors/template', { responseType: 'blob' })).data
  },
  async sample(): Promise<SampleState> {
    return (await api.get<SampleState>('/admin/seed/sample')).data
  },
  async addSample(): Promise<void> {
    await adminSampleApi.seed()
  },
  async addDeveloperDemo(): Promise<void> {
    await adminSampleApi.seedDeveloper()
  },
  async removeSample(): Promise<SampleSummary> {
    return (await api.delete<SampleSummary>('/admin/seed/sample')).data
  }
}
