/** Products & services marketplace: public browse, seller console, admin moderation. */
import type { CancellationOutcome } from '@/features/sales/sales.api'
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

export interface ListingDocument {
  id: string
  url: string
  fileName: string
  caption: string | null
  contentType: string | null
  displayOrder: number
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
  /** Flat charge per order; 0 is free delivery, null is quoted per order. */
  deliveryFee?: number | null
  /** Days in transit after dispatch. */
  deliveryDays?: number | null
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
  documents?: ListingDocument[]
  scopeOfWork?: string | null
  deliverables?: string | null
  professionalLicence?: string | null
  yearsExperience?: number | null
  portfolioUrl?: string | null
  seller: SellerSummary
  returnPolicy?: ReturnPolicy | null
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
  deliveryFee?: number | null
  deliveryDays?: number | null
  deliveryAreas?: string[]
  serviceArea?: string
  brand?: string
  attributes?: Record<string, string | number | boolean | null>
  scopeOfWork?: string
  deliverables?: string
  professionalLicence?: string
  yearsExperience?: number | null
  portfolioUrl?: string
  /** Admin only: the organization the listing is created for. */
  organizationId?: string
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

export interface ReturnPolicy {
  type: 'NOT_PERMITTED' | 'FINITE_WINDOW'
  windowDays: number | null
  fees: 'FREE' | 'CUSTOMER_PAYS' | null
  notes: string | null
}

export const sellerApi = {
  async returnPolicy(): Promise<ReturnPolicy> {
    return (await api.get<ReturnPolicy>('/seller/return-policy')).data
  },
  async saveReturnPolicy(body: ReturnPolicy): Promise<ReturnPolicy> {
    return (await api.put<ReturnPolicy>('/seller/return-policy', body)).data
  },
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
  },
  async addDocuments(id: string, files: File[], captions: string[] = []): Promise<MarketListing> {
    const form = new FormData()
    files.forEach((f) => form.append('files', f))
    captions.forEach((c) => form.append('captions', c))
    return (await api.post<MarketListing>(`/seller/listings/${id}/documents`, form)).data
  },
  async removeDocument(id: string, documentId: string): Promise<MarketListing> {
    return (await api.delete<MarketListing>(`/seller/listings/${id}/documents/${documentId}`)).data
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
  async create(body: ListingRequest): Promise<MarketListing> {
    return (await api.post<MarketListing>('/admin/market/listings', body)).data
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

// ------------------------------------------------------------------ quotes & orders (phase 2)

export type QuoteRequestStatus = 'OPEN' | 'QUOTED' | 'ACCEPTED' | 'DECLINED' | 'CANCELLED' | 'EXPIRED'
export type QuoteStatus = 'SENT' | 'ACCEPTED' | 'REJECTED' | 'WITHDRAWN' | 'EXPIRED'
export type OrderStatus = 'PLACED' | 'ACCEPTED' | 'PAID' | 'DISPATCHED' | 'DELIVERED' | 'COMPLETED' | 'REJECTED' | 'CANCELLED'
export type PaymentMethod = 'ONLINE' | 'BANK_TRANSFER' | 'ON_DELIVERY'
export type PaymentStatus = 'NONE' | 'PENDING' | 'SUBMITTED' | 'PAID' | 'FAILED'

export interface ListingRef {
  id: string
  slug: string
  title: string
  unit: string | null
  imageUrl: string | null
  unitPrice: number | null
  currency: string
  vatInclusive: boolean
}

export interface BuyerSummary {
  userId: string
  name: string | null
  email: string | null
  phone: string | null
  organizationId: string | null
  organizationName: string | null
}

export interface Quote {
  id: string
  requestId: string
  unitPrice: number
  quantity: number
  total: number
  currency: string
  vatInclusive: boolean
  leadTimeDays: number | null
  validUntil: string | null
  notes: string | null
  status: QuoteStatus
  expired: boolean
  orderId: string | null
  createdAt: string
}

export interface QuoteRequest {
  id: string
  listing: ListingRef
  seller: SellerSummary
  buyer: BuyerSummary | null
  quantity: number | null
  unit: string | null
  message: string | null
  deliveryRegion: string | null
  neededBy: string | null
  status: QuoteRequestStatus
  declineReason: string | null
  expiresAt: string | null
  quotes: Quote[]
  createdAt: string
  updatedAt: string
}

export interface QuoteRequestCreate {
  listingId: string
  quantity?: number | null
  unit?: string
  message?: string
  deliveryRegion?: string
  neededBy?: string | null
}

export interface QuoteCreate {
  unitPrice: number
  quantity: number
  vatInclusive?: boolean
  leadTimeDays?: number | null
  validUntil?: string | null
  notes?: string
}

export interface OrderItem {
  id: string
  listingId: string | null
  boqItemId?: string | null
  listingSlug: string | null
  title: string
  unit: string | null
  quantity: number
  unitPrice: number
  vatInclusive: boolean
  lineTotal: number
  imageUrl: string | null
}

export interface ProjectStockRow {
  projectId: string
  projectName: string | null
  listingId: string | null
  title: string
  unit: string | null
  received: number
  onTheWay: number
  receivedValue: number
  currency: string
}

export interface BoqOrderRequest {
  boqId: string
  lines: { boqItemId: string; quantity: number }[]
  paymentMethod: PaymentMethod
  deliveryAddress?: string
  deliveryRegion?: string
  contactPhone?: string
  contactEmail?: string
  notes?: string
}

export interface OrderHistory {
  status: OrderStatus
  note: string | null
  actorUserId: string | null
  at: string
}

export interface BankAccount {
  bankName: string
  accountName: string | null
  accountNumber: string
  branch: string | null
}

export interface ProductOrder {
  id: string
  orderNumber: string
  seller: SellerSummary
  buyer: BuyerSummary | null
  quoteId: string | null
  projectId?: string | null
  projectName?: string | null
  boqId?: string | null
  status: OrderStatus
  paymentMethod: PaymentMethod
  paymentStatus: PaymentStatus
  currency: string
  subtotal: number
  vatAmount: number
  feeMarkupPercent: number | null
  feeMarkupAmount: number
  feeVatRate: number | null
  feeVatAmount: number
  feeTotal: number
  total: number
  deliveryAddress: string | null
  deliveryRegion: string | null
  contactPhone: string | null
  contactEmail: string | null
  notes: string | null
  sellerNote: string | null
  rejectReason: string | null
  cancelReason: string | null
  checkoutUrl: string | null
  checkoutAvailable: boolean
  onlineMaxPerPayment: number | null
  onlineMethods: string[]
  bankAccount: BankAccount | null
  /** The seller's own account, for a transfer sent straight to them. */
  sellerBankAccount?: BankAccount | null
  /** For a transfer already reported: whose account it was sent to. */
  paidTo?: 'SELLER' | 'PLATFORM' | null
  transferReference: string
  paymentReference: string | null
  paidAt: string | null
  hasSlip: boolean
  slipFileName: string | null
  acceptedAt: string | null
  dispatchedAt: string | null
  deliveredAt: string | null
  completedAt: string | null
  items: OrderItem[]
  history: OrderHistory[]
  actions: string[]
  /** Who cancelled the order. */
  cancelledBy?: 'BUYER' | 'SELLER' | 'ADMIN' | null
  cancelRefundPercent?: number | null
  coolingOffDays?: number | null
  refundStatus?: 'NONE' | 'PENDING' | 'REFUNDED'
  refundAmount?: number | null
  retainedAmount?: number | null
  refundReference?: string | null
  refundedAt?: string | null
  refundAccount?: string | null
  /** The seller's return policy as it applies to this order. */
  returnPermitted?: boolean
  returnWindowDays?: number | null
  returnWindowEndsAt?: string | null
  returnStatus?: 'REQUESTED' | 'APPROVED' | 'DECLINED' | 'RECEIVED' | null
  returnReason?: string | null
  returnDecisionNote?: string | null
  disputeStatus?: 'OPEN' | 'RESOLVED' | null
  disputeReason?: string | null
  disputeOpenedBy?: 'BUYER' | 'SELLER' | 'ADMIN' | null
  disputeResolution?: string | null
  createdAt: string
  updatedAt: string
}

export interface ProductOrderCreate {
  listingId?: string
  quoteId?: string
  quantity?: number | null
  paymentMethod: PaymentMethod
  preferredMethod?: string | null
  deliveryAddress?: string
  deliveryRegion?: string
  contactPhone?: string
  contactEmail?: string
  notes?: string
}

export interface OrderPage {
  content: ProductOrder[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export interface SellerOrderStats {
  placed: number
  accepted: number
  paid: number
  dispatched: number
  openQuotes: number
}

export const orderApi = {
  async requestQuote(body: QuoteRequestCreate): Promise<QuoteRequest> {
    return (await api.post<QuoteRequest>('/market/quotes', body)).data
  },
  async myQuotes(): Promise<QuoteRequest[]> {
    return (await api.get<QuoteRequest[]>('/market/quotes')).data
  },
  async quote(id: string): Promise<QuoteRequest> {
    return (await api.get<QuoteRequest>(`/market/quotes/${id}`)).data
  },
  async cancelQuote(id: string): Promise<QuoteRequest> {
    return (await api.post<QuoteRequest>(`/market/quotes/${id}/cancel`)).data
  },
  async acceptQuote(id: string, quoteId: string, body: ProductOrderCreate): Promise<ProductOrder> {
    return (await api.post<ProductOrder>(`/market/quotes/${id}/accept/${quoteId}`, body)).data
  },
  async place(body: ProductOrderCreate): Promise<ProductOrder> {
    return (await api.post<ProductOrder>('/market/orders', body)).data
  },
  async mine(): Promise<ProductOrder[]> {
    return (await api.get<ProductOrder[]>('/market/orders')).data
  },
  /** What the buyer would get back by cancelling now; nothing is changed. */
  async cancellationPreview(id: string): Promise<CancellationOutcome> {
    return (await api.get<CancellationOutcome>(`/market/orders/${id}/cancellation-preview`)).data
  },
  /** Ask to send delivered goods back, within the seller's return window. */
  async requestReturn(id: string, reason: string): Promise<ProductOrder> {
    return (await api.post<ProductOrder>(`/market/orders/${id}/return`, { reason })).data
  },
  /** Buyer or seller asks the platform to review a delivered order. */
  async openDispute(id: string, reason: string): Promise<ProductOrder> {
    return (await api.post<ProductOrder>(`/market/orders/${id}/dispute`, { reason })).data
  },
  async setRefundAccount(id: string, account: string): Promise<ProductOrder> {
    return (await api.post<ProductOrder>(`/market/orders/${id}/refund-account`, { reason: account })).data
  },
  /** Orders the bill-of-quantities lines from their suppliers: one order per supplier. */
  async fromBoq(body: BoqOrderRequest): Promise<{ orders: ProductOrder[]; total: number }> {
    return (await api.post<{ orders: ProductOrder[]; total: number }>('/market/orders/from-boq', body)).data
  },
  async forMyProjects(): Promise<ProductOrder[]> {
    return (await api.get<ProductOrder[]>('/market/orders/projects')).data
  },
  async projectStock(): Promise<ProjectStockRow[]> {
    return (await api.get<ProjectStockRow[]>('/market/orders/projects/stock')).data
  },
  async forProject(projectId: string): Promise<ProductOrder[]> {
    return (await api.get<ProductOrder[]>(`/market/orders/project/${projectId}`)).data
  },
  async one(id: string): Promise<ProductOrder> {
    return (await api.get<ProductOrder>(`/market/orders/${id}`)).data
  },
  async cancel(id: string, reason?: string): Promise<ProductOrder> {
    return (await api.post<ProductOrder>(`/market/orders/${id}/cancel`, { reason })).data
  },
  async checkout(id: string, method?: string | null): Promise<{ orderId: string; checkoutUrl: string | null; paymentStatus: PaymentStatus }> {
    return (await api.post(`/market/orders/${id}/checkout`, null, { params: method ? { method } : {} })).data
  },
  async confirmPayment(id: string): Promise<ProductOrder> {
    return (await api.post<ProductOrder>(`/market/orders/${id}/confirm-payment`)).data
  },
  async uploadSlip(id: string, file: File, reference?: string, paidTo?: 'SELLER' | 'PLATFORM'): Promise<ProductOrder> {
    const fd = new FormData()
    fd.append('file', file)
    if (reference) fd.append('reference', reference)
    if (paidTo) fd.append('paidTo', paidTo)
    return (await api.post<ProductOrder>(`/market/orders/${id}/slip`, fd, { headers: { 'Content-Type': 'multipart/form-data' } })).data
  },
  async confirmDelivery(id: string, note?: string): Promise<ProductOrder> {
    return (await api.post<ProductOrder>(`/market/orders/${id}/confirm-delivery`, { note })).data
  },
  slipUrl(id: string): string {
    return `/api/v1/market/orders/${id}/slip`
  }
}

export const sellerOrderApi = {
  async quotes(): Promise<QuoteRequest[]> {
    return (await api.get<QuoteRequest[]>('/seller/quotes')).data
  },
  async sendQuote(id: string, body: QuoteCreate): Promise<QuoteRequest> {
    return (await api.post<QuoteRequest>(`/seller/quotes/${id}/quote`, body)).data
  },
  async declineQuote(id: string, reason?: string): Promise<QuoteRequest> {
    return (await api.post<QuoteRequest>(`/seller/quotes/${id}/decline`, { reason })).data
  },
  async orders(status?: OrderStatus | null): Promise<ProductOrder[]> {
    return (await api.get<ProductOrder[]>('/seller/orders', { params: status ? { status } : {} })).data
  },
  async stats(): Promise<SellerOrderStats> {
    return (await api.get<SellerOrderStats>('/seller/orders/stats')).data
  },
  async one(id: string): Promise<ProductOrder> {
    return (await api.get<ProductOrder>(`/seller/orders/${id}`)).data
  },
  async accept(id: string, note?: string): Promise<ProductOrder> {
    return (await api.post<ProductOrder>(`/seller/orders/${id}/accept`, { note })).data
  },
  async reject(id: string, reason?: string): Promise<ProductOrder> {
    return (await api.post<ProductOrder>(`/seller/orders/${id}/reject`, { reason })).data
  },
  async confirmPayment(id: string, reference?: string): Promise<ProductOrder> {
    return (await api.post<ProductOrder>(`/seller/orders/${id}/confirm-payment`, { reference })).data
  },
  async approveReturn(id: string, note?: string): Promise<ProductOrder> {
    return (await api.post<ProductOrder>(`/seller/orders/${id}/return/approve`, { reason: note })).data
  },
  async declineReturn(id: string, reason: string): Promise<ProductOrder> {
    return (await api.post<ProductOrder>(`/seller/orders/${id}/return/decline`, { reason })).data
  },
  /** The goods are back with the seller; the buyer's full refund becomes due. */
  async returnReceived(id: string): Promise<ProductOrder> {
    return (await api.post<ProductOrder>(`/seller/orders/${id}/return/received`)).data
  },
  async dispatch(id: string, note?: string): Promise<ProductOrder> {
    return (await api.post<ProductOrder>(`/seller/orders/${id}/dispatch`, { note })).data
  },
  slipUrl(id: string): string {
    return `/api/v1/seller/orders/${id}/slip`
  }
}

export const adminSampleApi = {
  async present(): Promise<boolean> {
    return (await api.get<{ present: boolean }>('/admin/market/sample-data')).data.present
  },
  async seed(): Promise<Record<string, number>> {
    return (await api.post<Record<string, number>>('/admin/market/sample-data')).data
  },
  async developerPresent(): Promise<boolean> {
    return (await api.get<{ present: boolean }>('/admin/market/sample-data/developer')).data.present
  },
  async seedDeveloper(): Promise<Record<string, number>> {
    return (await api.post<Record<string, number>>('/admin/market/sample-data/developer')).data
  },
  async remove(): Promise<Record<string, number>> {
    return (await api.delete<Record<string, number>>('/admin/market/sample-data')).data
  }
}

export const adminOrderApi = {
  async list(params: { status?: OrderStatus | null; q?: string; page?: number; size?: number }): Promise<OrderPage> {
    return (await api.get<OrderPage>('/admin/market/orders', { params })).data
  },
  /** `paidTo`: whose account a bank transfer actually arrived in, when the admin corrects it. */
  async confirmPayment(id: string, reference?: string, paidTo?: 'SELLER' | 'PLATFORM'): Promise<ProductOrder> {
    return (await api.post<ProductOrder>(`/admin/market/orders/${id}/confirm-payment`, { reference, paidTo })).data
  },
  async cancel(id: string, reason?: string): Promise<ProductOrder> {
    return (await api.post<ProductOrder>(`/admin/market/orders/${id}/cancel`, { reason })).data
  }
}

/** Fixed-price products can be ordered directly; everything else goes through a quote. */
export function canOrderNow(l: Pick<MarketListing, 'kind' | 'priceModel' | 'unitPrice' | 'stockQty'>): boolean {
  return l.kind === 'PRODUCT' && (l.priceModel === 'FIXED' || l.priceModel === 'PER_UNIT') && l.unitPrice != null && (l.stockQty == null || l.stockQty > 0)
}

export function money(amount: number | null | undefined, currency = 'ETB'): string {
  if (amount == null) return '—'
  return `${currency} ${Number(amount).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`
}
