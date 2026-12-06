/** Products & services marketplace: public browse, seller console, admin moderation. */
import api from '@/shared/api/client'

export type ListingKind = 'PRODUCT' | 'SERVICE'
export type PriceModel = 'FIXED' | 'PER_UNIT' | 'RANGE' | 'ON_REQUEST'
export type ListingStatus = 'DRAFT' | 'PENDING_REVIEW' | 'PUBLISHED' | 'PAUSED' | 'ARCHIVED'
export type AttributeType = 'NUMBER' | 'TEXT' | 'ENUM' | 'BOOLEAN'

export interface AttributeDef {
  key: string
  labelEn: string
  labelAm?: string | null
  type: AttributeType
  unit?: string | null
  options?: string[] | null
  required: boolean
  comparable: boolean
  filterable: boolean
}

export interface MarketCategory {
  id: string
  parentId: string | null
  slug: string
  nameEn: string
  nameAm: string | null
  kind: ListingKind
  allowedOrgTypes: string[]
  baseUnit: string | null
  attributes: AttributeDef[]
  tenderable: boolean
  sortOrder: number
  active: boolean
  publishedCount: number
  children: MarketCategory[]
}

export interface SellerSummary {
  id: string
  name: string
  type: string
  city: string | null
  logoUrl: string | null
  verified: boolean
  verificationLevel: string | null
  sample: boolean
  averageRating: number | null
  reviewCount: number | null
}

export interface ListingImage {
  id: string
  imageUrl: string
  caption: string | null
  displayOrder: number
  isPrimary: boolean
}

export interface MarketListing {
  id: string
  slug: string
  kind: ListingKind
  categoryId: string
  categorySlug: string
  categoryNameEn: string
  categoryNameAm: string | null
  baseUnit: string | null
  title: string
  descriptionEn: string | null
  descriptionAm: string | null
  priceModel: PriceModel
  unitPrice: number | null
  priceFrom: number | null
  priceTo: number | null
  currency: string
  unit: string | null
  vatInclusive: boolean
  minOrderQty: number | null
  stockQty: number | null
  leadTimeDays: number | null
  deliveryAreas: string[]
  serviceArea: string | null
  brand: string | null
  status: ListingStatus
  featured: boolean
  sample: boolean
  viewCount: number
  enquiryCount: number
  ratingAvg: number | null
  ratingCount: number
  attributes: Record<string, string | number | boolean>
  images: ListingImage[]
  seller: SellerSummary
  publishedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface ListingPage {
  content: MarketListing[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export interface ListingRequest {
  categoryId: string
  title: string
  descriptionEn?: string
  descriptionAm?: string
  priceModel?: PriceModel
  unitPrice?: number | null
  priceFrom?: number | null
  priceTo?: number | null
  currency?: string
  unit?: string
  vatInclusive?: boolean
  minOrderQty?: number | null
  stockQty?: number | null
  leadTimeDays?: number | null
  deliveryAreas?: string[]
  serviceArea?: string
  brand?: string
  attributes?: Record<string, string | number | boolean | null>
  publish?: boolean
}

export interface SearchParams {
  kind?: ListingKind
  category?: string
  q?: string
  priceMin?: number
  priceMax?: number
  verified?: boolean
  inStock?: boolean
  region?: string
  organizationId?: string
  sort?: string
  page?: number
  size?: number
  /** attribute facets: { grade: '42.5N', bagWeightKg: '40..60' } */
  attrs?: Record<string, string>
}

export interface PricePoint {
  recordedAt: string
  unitPrice: number | null
  priceFrom: number | null
  priceTo: number | null
  currency: string
}

export interface CompareResponse {
  category: MarketCategory
  listings: MarketListing[]
  normalisedPrice: Record<string, number | null>
  best: Record<string, string>
}

export interface MarketSummary {
  products: number
  services: number
  sellers: number
  categories: number
}

function searchQuery(p: SearchParams): Record<string, unknown> {
  const { attrs, ...rest } = p
  const q: Record<string, unknown> = { ...rest }
  if (attrs) for (const [k, v] of Object.entries(attrs)) if (v) q[`attr.${k}`] = v
  return q
}

export const marketApi = {
  async categories(): Promise<MarketCategory[]> {
    return (await api.get<MarketCategory[]>('/market/categories')).data
  },
  async summary(): Promise<MarketSummary> {
    return (await api.get<MarketSummary>('/market/summary')).data
  },
  async search(params: SearchParams): Promise<ListingPage> {
    return (await api.get<ListingPage>('/market/listings', { params: searchQuery(params) })).data
  },
  async detail(slug: string): Promise<MarketListing> {
    return (await api.get<MarketListing>(`/market/listings/${encodeURIComponent(slug)}`)).data
  },
  async priceHistory(id: string): Promise<PricePoint[]> {
    return (await api.get<PricePoint[]>(`/market/listings/${id}/price-history`)).data
  },
  async compare(ids: string[]): Promise<CompareResponse> {
    return (await api.get<CompareResponse>('/market/listings/compare', { params: { ids: ids.join(',') } })).data
  },
  async byOrganization(organizationId: string): Promise<MarketListing[]> {
    return (await api.get<MarketListing[]>(`/market/organizations/${organizationId}/listings`)).data
  }
}

export const sellerApi = {
  async categories(): Promise<MarketCategory[]> {
    return (await api.get<MarketCategory[]>('/seller/categories')).data
  },
  async listings(): Promise<MarketListing[]> {
    return (await api.get<MarketListing[]>('/seller/listings')).data
  },
  async one(id: string): Promise<MarketListing> {
    return (await api.get<MarketListing>(`/seller/listings/${id}`)).data
  },
  async create(body: ListingRequest): Promise<MarketListing> {
    return (await api.post<MarketListing>('/seller/listings', body)).data
  },
  async update(id: string, body: Partial<ListingRequest>): Promise<MarketListing> {
    return (await api.put<MarketListing>(`/seller/listings/${id}`, body)).data
  },
  async publish(id: string): Promise<MarketListing> {
    return (await api.post<MarketListing>(`/seller/listings/${id}/publish`)).data
  },
  async pause(id: string): Promise<MarketListing> {
    return (await api.post<MarketListing>(`/seller/listings/${id}/pause`)).data
  },
  async archive(id: string): Promise<void> {
    await api.delete(`/seller/listings/${id}`)
  },
  async bulkPrice(ids: string[], change: { percent?: number; unitPrice?: number }): Promise<number> {
    return (await api.patch<{ updated: number }>('/seller/listings/prices', { ids, ...change })).data.updated
  },
  async addImages(id: string, files: File[]): Promise<MarketListing> {
    const form = new FormData()
    files.forEach((f) => form.append('files', f))
    return (await api.post<MarketListing>(`/seller/listings/${id}/images`, form)).data
  },
  async removeImage(id: string, imageId: string): Promise<MarketListing> {
    return (await api.delete<MarketListing>(`/seller/listings/${id}/images/${imageId}`)).data
  }
}

export const adminMarketApi = {
  async categories(): Promise<MarketCategory[]> {
    return (await api.get<MarketCategory[]>('/admin/market/categories')).data
  },
  async createCategory(body: Partial<MarketCategory>): Promise<MarketCategory> {
    return (await api.post<MarketCategory>('/admin/market/categories', body)).data
  },
  async updateCategory(id: string, body: Partial<MarketCategory>): Promise<MarketCategory> {
    return (await api.put<MarketCategory>(`/admin/market/categories/${id}`, body)).data
  },
  async deleteCategory(id: string): Promise<void> {
    await api.delete(`/admin/market/categories/${id}`)
  },
  async listings(params: { status?: ListingStatus | ''; q?: string; page?: number; size?: number } = {}): Promise<ListingPage> {
    return (await api.get<ListingPage>('/admin/market/listings', { params })).data
  },
  async approve(id: string, featured?: boolean): Promise<MarketListing> {
    return (await api.post<MarketListing>(`/admin/market/listings/${id}/approve`, featured === undefined ? {} : { featured })).data
  },
  async reject(id: string, reason?: string): Promise<MarketListing> {
    return (await api.post<MarketListing>(`/admin/market/listings/${id}/reject`, { reason })).data
  },
  async feature(id: string, featured: boolean): Promise<MarketListing> {
    return (await api.post<MarketListing>(`/admin/market/listings/${id}/feature`, null, { params: { featured } })).data
  }
}

/** Display price for a listing card or detail header. */
export function priceLabel(l: MarketListing, t: (k: string, p?: Record<string, unknown>) => string): string {
  const fmt = (n: number) => `${l.currency} ${Math.round(n).toLocaleString()}`
  switch (l.priceModel) {
    case 'FIXED':
      return l.unitPrice != null ? fmt(l.unitPrice) : t('market.onRequest')
    case 'PER_UNIT':
      return l.unitPrice != null ? `${fmt(l.unitPrice)}${l.unit ? ' / ' + l.unit : ''}` : t('market.onRequest')
    case 'RANGE':
      return l.priceFrom != null ? t('market.priceFrom', { price: fmt(l.priceFrom) }) : t('market.onRequest')
    default:
      return t('market.onRequest')
  }
}

export const COMPARE_KEY = 'ebc.compare'

export function readCompare(): string[] {
  try {
    const raw = localStorage.getItem(COMPARE_KEY)
    const ids = raw ? JSON.parse(raw) : []
    return Array.isArray(ids) ? ids.filter((x) => typeof x === 'string').slice(0, 4) : []
  } catch {
    return []
  }
}

export function writeCompare(ids: string[]) {
  try {
    localStorage.setItem(COMPARE_KEY, JSON.stringify(ids.slice(0, 4)))
  } catch {
    /* private mode: the tray still works for the page session */
  }
}
