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

export const adminSeedApi = {
  async confirmedStatus(): Promise<SeedStatus> {
    return (await api.get<SeedStatus>('/admin/seed/confirmed-sponsors')).data
  },
  async loadConfirmed(): Promise<SeedReport> {
    return (await api.post<SeedReport>('/admin/seed/confirmed-sponsors')).data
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
