/**
 * Cancelling, returning and disputing a sale. The rules are the same for property orders and
 * marketplace orders; the shapes here are shared by both.
 */
import api from '@/shared/api/client'

/** What cancelling now would send back to the buyer. */
export interface CancellationOutcome {
  paid: number
  refundAmount: number
  retainedAmount: number
  refundPercent: number
  basis: 'NOTHING_PAID' | 'BEFORE_ACCEPTANCE' | 'COOLING_OFF' | 'AFTER_COOLING_OFF' | 'SELLER_CANCELLED'
  coolingOffEndsAt: string | null
}

export interface CancellationTerms {
  buyerRefundPercent: number
  coolingOffDays: number
}

export interface RefundOwed {
  kind: 'PROPERTY_DEPOSIT' | 'PROPERTY_BALANCE' | 'MARKET_ORDER'
  orderId: string
  orderNumber: string
  paymentId: string | null
  amount: number
  currency: string
  buyerContact: string | null
  refundAccount: string | null
  since: string | null
}

export interface OpenDispute {
  kind: 'PROPERTY_ORDER' | 'MARKET_ORDER'
  orderId: string
  orderNumber: string
  openedBy: string
  reason: string
  openedAt: string | null
}

export const salesAdminApi = {
  terms: async (): Promise<CancellationTerms> => (await api.get<CancellationTerms>('/admin/sales/cancellation-terms')).data,
  /** Super admins only. */
  setTerms: async (terms: CancellationTerms): Promise<CancellationTerms> => (await api.put<CancellationTerms>('/admin/sales/cancellation-terms', terms)).data,
  refunds: async (): Promise<RefundOwed[]> => (await api.get<RefundOwed[]>('/admin/sales/refunds')).data,
  disputes: async (): Promise<OpenDispute[]> => (await api.get<OpenDispute[]>('/admin/sales/disputes')).data,
  /** Records that the money went back, by the kind of sale it was owed on. */
  refundSent: async (r: RefundOwed, reference: string): Promise<void> => {
    if (r.kind === 'PROPERTY_DEPOSIT') await api.post(`/admin/purchase-orders/${r.orderId}/deposit/refunded`, { refundReference: reference })
    else if (r.kind === 'PROPERTY_BALANCE') await api.post(`/admin/sales/refunds/property-balance/${r.paymentId}/sent`, { reference })
    else await api.post(`/admin/sales/refunds/market-order/${r.orderId}/sent`, { reference })
  },
  resolveDispute: async (d: OpenDispute, resolution: string, refundAmount?: number | null): Promise<void> => {
    const path = d.kind === 'PROPERTY_ORDER' ? 'property-order' : 'market-order'
    await api.post(`/admin/sales/disputes/${path}/${d.orderId}/resolve`, { resolution, refundAmount: refundAmount || null })
  }
}
