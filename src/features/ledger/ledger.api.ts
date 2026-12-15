/**
 * The double-entry ledger, for a super admin or a finance admin: every transaction, the accounts
 * and their balances, totals per purpose, and the trial balance. Nothing here edits a transaction.
 */
import api from '@/shared/api/client'

export type EntryPurpose =
  | 'PROPERTY_RESERVATION' | 'PROPERTY_PURCHASE' | 'MARKET_ORDER' | 'SPONSORSHIP' | 'SERVICE_FEE' | 'VAT' | 'CANCELLATION_RETAINED'
  | 'TENDER' | 'LOAN' | 'SETTLEMENT' | 'PROVIDER_CHARGES' | 'PAYOUT' | 'ADJUSTMENT'

/** What money can be for, in the order the filter lists them. */
export const PURPOSES: { value: EntryPurpose; title: string }[] = [
  { value: 'PROPERTY_RESERVATION', title: 'Property reservation' },
  { value: 'PROPERTY_PURCHASE', title: 'Property purchase' },
  { value: 'MARKET_ORDER', title: 'Marketplace order' },
  { value: 'SPONSORSHIP', title: 'Sponsorship payment' },
  { value: 'SERVICE_FEE', title: 'Service fee' },
  { value: 'VAT', title: 'VAT' },
  { value: 'CANCELLATION_RETAINED', title: 'Retained on cancellation' },
  { value: 'TENDER', title: 'Tender' },
  { value: 'LOAN', title: 'Bank loan' },
  { value: 'SETTLEMENT', title: 'Provider settlement' },
  { value: 'PROVIDER_CHARGES', title: 'Provider charges' },
  { value: 'PAYOUT', title: 'Payout to seller' },
  { value: 'ADJUSTMENT', title: 'Adjustment' }
]

export type LinkType = 'PROPERTY' | 'BUILDING' | 'MARKET_LISTING' | 'TENDER' | 'TENDER_BID' | 'QUOTE' | 'PROJECT' | 'BOQ' | 'SPONSORSHIP_PACKAGE' | 'BOOTH' | 'LOAN_APPLICATION' | 'AGENT'

/** A record a sale's money concerns: the property, each listing on an order, the tender. */
export interface LedgerLink { type: LinkType; typeTitle: string; refId: string; label: string | null; amount: number | null }

export interface LedgerItem {
  id: string
  lineNumber: number
  accountId: string
  accountCode: string
  purpose: EntryPurpose
  purposeTitle: string
  accountNumber: number
  accountTitle: string
  ownerType: 'PLATFORM' | 'PROVIDER' | 'USER' | 'ORGANIZATION'
  ownerName: string | null
  debitAmount: number
  creditAmount: number
  balanceAfter: number
  description: string | null
  transactionId: string | null
  referenceNumber: string | null
  transactionType: string | null
  transactionDate: string | null
  orderReference: string | null
}

export interface LedgerTransaction {
  id: string
  referenceNumber: string
  operationId: string
  operationKind: string
  operationTitle: string | null
  links: LedgerLink[]
  type: string
  typeTitle: string
  purpose: EntryPurpose
  purposeTitle: string
  transactionDate: string
  createdAt: string
  description: string
  amount: number
  currency: string
  goodsVatAmount: number | null
  baseAmount: number | null
  baseCurrency: string | null
  exchangeRate: number | null
  sourceType: string
  orderReference: string | null
  channel: 'GATEWAY' | 'BANK_TRANSFER' | 'DIRECT_TO_SELLER' | null
  provider: string | null
  externalReference: string | null
  payerName: string | null
  payeeName: string | null
  relatedTransactionId: string | null
  relationship: 'REVERSING' | null
  reversedById: string | null
  items: LedgerItem[] | null
}

export interface LedgerAccount {
  id: string
  accountCode: string
  accountNumber: number
  accountTitle: string
  category: 'ASSET' | 'LIABILITY' | 'INCOME' | 'EXPENSE' | 'EQUITY' | 'MEMO'
  ownerType: string
  ownerKey: string
  ownerName: string | null
  currency: string
  balance: number
}

export interface TrialRow { accountCode: string; accountNumber: number; accountTitle: string; category: string; debit: number; credit: number }

export interface TrialBalance {
  currency: string
  rows: TrialRow[]
  /** Commitments and waivers: no money, listed apart and not in the totals. */
  memoRows: TrialRow[]
  totalDebit: number
  totalCredit: number
  balanced: boolean
}

export interface PurposeSummary {
  purpose: EntryPurpose
  purposeTitle: string
  accountCode: string
  accountNumber: number
  accountTitle: string
  currency: string
  debit: number
  credit: number
  net: number
}

export interface LedgerType { name: string; shortCode: string; title: string; family: string; familyTitle: string }
export interface Page<T> { content: T[]; totalElements: number; totalPages: number; number: number }
export interface LedgerFilter { from?: string; to?: string; type?: string; purpose?: string; channel?: string; q?: string; linkType?: string; linkId?: string; operationId?: string }

/** A sale or deal with what it concerns and every transaction recorded for it. */
export interface LedgerOperation {
  id: string
  kind: string
  kindTitle: string
  reference: string | null
  title: string | null
  buyerName: string | null
  sellerName: string | null
  openedAt: string
  links: LedgerLink[]
  transactions: LedgerTransaction[] | null
}

/** The money of one property, listing, tender or other linked record. */
export interface LinkSummary { type: LinkType; typeTitle: string; refId: string; label: string | null; operations: LedgerOperation[]; totals: PurposeSummary[] }

export type JournalKind = 'PROVIDER_SETTLEMENT' | 'SELLER_PAYOUT' | 'VAT_REMITTED' | 'RETAINED_RELEASED' | 'OFFLINE_SPONSORSHIP_PAYMENT' | 'MANUAL_JOURNAL' | 'REVERSAL'
export type JournalStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED'

/** What finance can prepare by hand here. Offline sponsorship payments are raised from the reservation. */
export const JOURNAL_KINDS: { value: JournalKind; title: string }[] = [
  { value: 'PROVIDER_SETTLEMENT', title: 'Provider paid out to the bank' },
  { value: 'SELLER_PAYOUT', title: 'Payout to a seller' },
  { value: 'VAT_REMITTED', title: 'VAT paid to the tax authority' },
  { value: 'RETAINED_RELEASED', title: 'Release a retained share' },
  { value: 'MANUAL_JOURNAL', title: 'Manual entry' }
]

export interface JournalLine { accountCode: string; ownerType?: string | null; ownerId?: string | null; ownerName?: string | null; debit?: number | null; credit?: number | null; note?: string | null }

export interface JournalInput {
  kind: JournalKind
  amount?: number | null
  currency?: string
  feeAmount?: number | null
  provider?: string
  partyType?: string
  partyId?: string
  partyName?: string
  externalReference?: string
  occurredOn?: string
  note?: string
  lines?: JournalLine[]
  targetTransactionId?: string
}

export interface JournalRequest {
  id: string
  kind: JournalKind
  kindTitle: string
  status: JournalStatus
  amount: number | null
  currency: string | null
  feeAmount: number | null
  provider: string | null
  partyName: string | null
  externalReference: string | null
  occurredOn: string | null
  note: string | null
  lines: JournalLine[]
  targetTransactionId: string | null
  operationReference: string | null
  operationTitle: string | null
  preparedByName: string | null
  preparedAt: string
  decidedByName: string | null
  decidedAt: string | null
  decisionNote: string | null
  postedTransactionId: string | null
  postedReference: string | null
  /** True when the reader prepared it, and so cannot approve it. */
  mine: boolean
}

export interface FactGap { idempotencyKey: string; type: string; orderReference: string | null; amount: number; currency: string; recordedAmount: number | null }
export interface IntegrityReport {
  checkedAt: string
  healthy: boolean
  books: { name: string; expected: number; recorded: number; gaps: FactGap[] }[]
  accountMismatches: { accountId: string; account: string; owner: string | null; stored: number; computed: number }[]
  unbalancedTransactions: string[]
  trialBalanced: boolean
}

export interface PayoutAccount { bankName: string; accountName: string | null; accountNumber: string; branch: string | null; updatedAt?: string | null }
/** What one seller is owed in one currency. */
export interface Payable {
  ownerType: string
  ownerId: string
  ownerName: string | null
  currency: string
  /** Net of buyers' money the seller holds; below zero when the seller owes the platform. */
  owed: number
  heldBySeller: number
  awaitingApproval: number
  available: number
  lastPayoutAt: string | null
  lastPayoutAmount: number | null
  account: PayoutAccount | null
}
export interface PayoutInput { ownerId: string; currency: string; amount: number | null; externalReference: string; occurredOn?: string; note?: string }
export interface SellerPayoutLine { id: string; date: string; referenceNumber: string; type: string; title: string; detail?: string | null; orderReference: string | null; externalReference: string | null; currency: string; added: number; taken: number; balanceAfter: number }
export interface SellerPayouts {
  account: PayoutAccount | null
  balances: { currency: string; owed: number; heldBySeller: number; onItsWay: number; paidOut: number }[]
  lines: SellerPayoutLine[]
}

const base = '/admin/ledger'
const clean = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v != null))

export const ledgerApi = {
  transactions: (filter: LedgerFilter, page = 0, size = 25) => api.get<Page<LedgerTransaction>>(`${base}/transactions`, { params: clean({ ...filter, page, size }) }).then((r) => r.data),
  transaction: (id: string) => api.get<LedgerTransaction>(`${base}/transactions/${id}`).then((r) => r.data),
  accounts: () => api.get<LedgerAccount[]>(`${base}/accounts`).then((r) => r.data),
  statement: (accountId: string, page = 0, size = 25) => api.get<Page<LedgerItem>>(`${base}/accounts/${accountId}/statement`, { params: { page, size } }).then((r) => r.data),
  trialBalance: () => api.get<TrialBalance[]>(`${base}/trial-balance`).then((r) => r.data),
  byPurpose: () => api.get<PurposeSummary[]>(`${base}/by-purpose`).then((r) => r.data),
  types: () => api.get<LedgerType[]>(`${base}/types`).then((r) => r.data),
  operation: (id: string) => api.get<LedgerOperation>(`${base}/operations/${id}`).then((r) => r.data),
  linkSummary: (type: string, refId: string) => api.get<LinkSummary>(`${base}/links/${type}/${refId}`).then((r) => r.data),

  // Finance entries: one person prepares, a different person approves.
  journal: (status?: JournalStatus) => api.get<JournalRequest[]>(`${base}/journal`, { params: clean({ status }) }).then((r) => r.data),
  prepare: (input: JournalInput) => api.post<JournalRequest>(`${base}/journal`, input).then((r) => r.data),
  approve: (id: string, note?: string) => api.post<JournalRequest>(`${base}/journal/${id}/approve`, { note }).then((r) => r.data),
  reject: (id: string, note: string) => api.post<JournalRequest>(`${base}/journal/${id}/reject`, { note }).then((r) => r.data),
  cancel: (id: string) => api.post<JournalRequest>(`${base}/journal/${id}/cancel`).then((r) => r.data),

  // Payouts to sellers: prepared against what the ledger owes them, posted on a second person's approval.
  payables: () => api.get<Payable[]>(`${base}/payouts`).then((r) => r.data),
  preparePayout: (input: PayoutInput) => api.post<JournalRequest>(`${base}/payouts`, input).then((r) => r.data),

  integrity: () => api.get<IntegrityReport>(`${base}/integrity`).then((r) => r.data),
  /** Records every fact the modules know and the ledger does not. Safe to run again. */
  repair: () => api.post<{ recorded: number; stillOpen: number }>(`${base}/integrity/repair`).then((r) => r.data)
}

/** A seller's own money: what the platform owes their company and has paid it. */
export const payoutsApi = {
  mine: () => api.get<SellerPayouts>('/payouts/mine').then((r) => r.data),
  saveAccount: (account: { bankName: string; accountName?: string; accountNumber: string; branch?: string }) => api.put<PayoutAccount>('/payouts/account', account).then((r) => r.data)
}
