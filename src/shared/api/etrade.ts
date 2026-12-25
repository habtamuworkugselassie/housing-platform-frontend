/**
 * eTrade (Ministry of Trade, https://etrade.gov.et) business lookup by TIN, proxied by the backend
 * (GET /api/v1/admin/etrade/... for an admin's check of one of our organizations, GET /api/v1/etrade/businesses/{tin} for a company's own form). The backend handles the portal's TLS quirks, Referer requirement and
 * caching; the frontend only renders.
 */
import api from './client'
import { tr } from '@/i18n/autoText'

export type EtradeLicenseStatus = 'ACTIVE' | 'EXPIRED' | 'NOT_YET_VALID' | 'UNKNOWN'

export interface EtradeLegalCondition {
  code: string
  name?: string | null
  nameAmharic?: string | null
}

export interface EtradeAssociate {
  name?: string | null
  nameAmharic?: string | null
  position?: string | null
  mobilePhone?: string | null
  regularPhone?: string | null
  photoDataUrl?: string | null
}

export interface EtradeSector {
  code?: number | null
  description?: string | null
}

export interface EtradeLicensedBusiness {
  id?: string | null
  tradeName?: string | null
  tradeNameAmharic?: string | null
  licenseNumber?: string | null
  dateRegistered?: string | null
  dateRegisteredRaw?: string | null
  renewalDate?: string | null
  renewalDateRaw?: string | null
  renewedFrom?: string | null
  renewedFromRaw?: string | null
  renewedTo?: string | null
  renewedToRaw?: string | null
  licenseStatus: EtradeLicenseStatus
  sectors: EtradeSector[]
}

export interface EtradeBusinessDetails {
  tin: string
  businessName?: string | null
  businessNameAmharic?: string | null
  legalCondition?: EtradeLegalCondition | null
  registrationNumber?: string | null
  registrationDate?: string | null
  registrationDateRaw?: string | null
  paidUpCapital?: number | null
  associates: EtradeAssociate[]
  businesses: EtradeLicensedBusiness[]
  hasActiveLicense: boolean
  fetchedAt?: string | null
  sourceUrl?: string | null
}

export interface EtradeVerificationChecks {
  nameMatches?: boolean | null
  licenseNumberMatches?: boolean | null
  registrationNumberMatches?: boolean | null
  licenseActive?: boolean | null
}

export interface EtradeOrganizationVerification {
  organizationId: string
  tin: string
  found: boolean
  details?: EtradeBusinessDetails | null
  checks?: EtradeVerificationChecks | null
}

/** Ten digits, separators tolerated; mirrors the backend rule so we can validate before calling. */
export function normalizeTin(raw: string | null | undefined): string | null {
  const digits = (raw ?? '').replace(/[\s\-/.]/g, '')
  return /^\d{10}$/.test(digits) ? digits : null
}

export const etradeApi = {
  /** 404 when eTrade has no record for the TIN; 400 for a malformed TIN; 502 when eTrade is down. */
  async lookupBusiness(tin: string, includePhotos = false): Promise<EtradeBusinessDetails> {
    const { data } = await api.get(`/etrade/businesses/${encodeURIComponent(tin)}`, {
      params: includePhotos ? { includePhotos: true } : undefined
    })
    return data
  },

  /** An admin checks one of our organizations (the admin address). */
  async verifyOrganization(organizationId: string): Promise<EtradeOrganizationVerification> {
    const { data } = await api.get(`/admin/etrade/organizations/${organizationId}/verification`)
    return data
  }
}

/** What to tell the person when a lookup fails, in plain words. */
export function etradeErrorMessage(err: any): string {
  const status = err?.response?.status
  if (status === 400) return err?.response?.data?.message || tr('The TIN must be ten digits.')
  if (status === 404) return tr('eTrade has no business registered under this TIN.')
  if (status === 403) return tr('You are not allowed to check this organization.')
  if (status === 502 || status === 503 || status === 504) return tr('eTrade could not be reached. Try again in a few minutes.')
  return err?.response?.data?.message || tr('The eTrade check could not be completed.')
}
