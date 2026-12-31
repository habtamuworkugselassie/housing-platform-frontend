import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { reactive } from 'vue'
import { createI18n } from 'vue-i18n'
import AdminLedgerView from './AdminLedgerView.vue'
import LedgerFinanceEntries from './LedgerFinanceEntries.vue'
import LedgerIntegrity from './LedgerIntegrity.vue'
import LedgerPayouts from './LedgerPayouts.vue'
import SellerPayoutsView from './SellerPayoutsView.vue'
import { ledgerApi, payoutsApi } from './ledger.api'

// Not waiting to join a company: the workspace frame that asks the server is not part of this test.
vi.mock('@/features/workspace/pendingMembership', async (orig) => ({ ...(await orig<object>()), membershipReadOnly: (await import('vue')).ref(false) }))

vi.mock('./ledger.api', async (original) => ({
  ...(await original<typeof import('./ledger.api')>()),
  ledgerApi: {
    transactions: vi.fn(), transaction: vi.fn(), accounts: vi.fn(), statement: vi.fn(), trialBalance: vi.fn(), byPurpose: vi.fn(), types: vi.fn(),
    operation: vi.fn(), linkSummary: vi.fn(), journal: vi.fn(), prepare: vi.fn(), approve: vi.fn(), reject: vi.fn(), cancel: vi.fn(), integrity: vi.fn(), repair: vi.fn(), payables: vi.fn(), preparePayout: vi.fn()
  },
  payoutsApi: { mine: vi.fn(), saveAccount: vi.fn() }
}))
const route = reactive<{ query: Record<string, string> }>({ query: {} })
vi.mock('vue-router', () => ({ useRoute: () => route }))

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })
const LINK = { type: 'PROPERTY', typeTitle: 'Property', refId: 'p1', label: 'Bole 3BR', amount: 3200000 }
const TX = {
  id: 't1', referenceNumber: 'FE-20261214-ABC', operationId: 'op1', operationKind: 'PROPERTY_SALE', operationTitle: 'Bole 3BR', links: [LINK],
  type: 'FEE_RECEIVED', typeTitle: 'Service fee received', purpose: 'SERVICE_FEE', purposeTitle: 'Service fee',
  transactionDate: '2026-12-14T10:00:00', createdAt: '2026-12-14T10:00:00', description: 'Service fee for PPO-1', amount: 1150, currency: 'ETB',
  goodsVatAmount: null, baseAmount: null, baseCurrency: null, exchangeRate: null, sourceType: 'PROPERTY_FEE',
  orderReference: 'PPO-1', channel: 'GATEWAY', provider: 'CHAPA', externalReference: 'CH-1', payerName: 'Abebe Kebede', payeeName: 'Ayat Homes',
  relatedTransactionId: null, relationship: null, reversedById: null, items: null
}
const ITEMS = [
  { id: 'i1', lineNumber: 1, accountId: 'a1', accountCode: 'GATEWAY_CLEARING', purpose: 'SERVICE_FEE', purposeTitle: 'Service fee', accountNumber: 1010, accountTitle: 'Payment provider clearing', ownerType: 'PROVIDER', ownerName: 'CHAPA', debitAmount: 1150, creditAmount: 0, balanceAfter: 1150, description: null },
  { id: 'i2', lineNumber: 2, accountId: 'a2', accountCode: 'SERVICE_FEE_INCOME', purpose: 'SERVICE_FEE', purposeTitle: 'Service fee', accountNumber: 4010, accountTitle: 'Service fee income', ownerType: 'PLATFORM', ownerName: null, debitAmount: 0, creditAmount: 1000, balanceAfter: 1000, description: null },
  { id: 'i3', lineNumber: 3, accountId: 'a3', accountCode: 'VAT_PAYABLE', purpose: 'VAT', purposeTitle: 'VAT', accountNumber: 2040, accountTitle: 'VAT payable', ownerType: 'PLATFORM', ownerName: null, debitAmount: 0, creditAmount: 150, balanceAfter: 150, description: null }
]
const OPERATION = { id: 'op1', kind: 'PROPERTY_SALE', kindTitle: 'Property sale', reference: 'PPO-1', title: 'Bole 3BR', buyerName: 'Abebe Kebede', sellerName: 'Ayat Homes', openedAt: '2026-12-14T09:00:00', links: [LINK], transactions: [TX] }
const page = (content: unknown[]) => ({ content, totalElements: content.length, totalPages: 1, number: 0 })
const global = { plugins: [i18n], mocks: { $tr: (s: string) => s }, stubs: { AdminLayout: { template: '<div><slot /></div>' }, RouterLink: { props: ['to'], template: '<a><slot /></a>' } } }
const mountView = () => mount(AdminLedgerView, { global })

beforeEach(() => {
  Object.values(ledgerApi).forEach((f) => vi.mocked(f).mockReset())
  Object.values(payoutsApi).forEach((f) => vi.mocked(f).mockReset())
  route.query = {}
  vi.mocked(ledgerApi.types).mockResolvedValue([{ name: 'FEE_RECEIVED', shortCode: 'FE', title: 'Service fee received', family: 'RECEIPT', familyTitle: 'Money received' }])
  vi.mocked(ledgerApi.transactions).mockResolvedValue(page([TX]) as any)
  vi.mocked(ledgerApi.journal).mockResolvedValue([])
})

describe('AdminLedgerView', () => {
  it('lists transactions with what they were for and the record they concern, and filters by purpose', async () => {
    const w = mountView()
    await flushPromises()
    const row = w.find('[data-testid="ledger-row-FE-20261214-ABC"]')
    expect(row.text()).toContain('Service fee received')
    expect(row.text()).toContain('PPO-1')
    expect(row.text()).toContain('Bole 3BR')
    expect(row.text()).toContain('1,150')

    await w.find('[data-testid="ledger-purpose"]').setValue('VAT')
    await w.find('form').trigger('submit')
    await flushPromises()
    expect(vi.mocked(ledgerApi.transactions).mock.calls.at(-1)![0]).toMatchObject({ purpose: 'VAT' })
  })

  it('opens a transaction with its entries, its links, and everything else about the same sale', async () => {
    vi.mocked(ledgerApi.transaction).mockResolvedValue({ ...TX, items: ITEMS } as any)
    vi.mocked(ledgerApi.operation).mockResolvedValue(OPERATION as any)
    const w = mountView()
    await flushPromises()
    await w.find('[data-testid="ledger-row-FE-20261214-ABC"]').trigger('click')
    await flushPromises()

    const rows = w.findAll('[data-testid="ledger-items"] tbody tr')
    expect(rows).toHaveLength(3)
    expect(rows[2].text()).toContain('VAT payable')
    expect(w.find('[data-testid="ledger-links"]').text()).toContain('Bole 3BR')

    await w.find('[data-testid="ledger-open-operation"]').trigger('click')
    await flushPromises()
    expect(ledgerApi.operation).toHaveBeenCalledWith('op1')
    expect(w.find('[data-testid="ledger-operation"]').text()).toContain('Property sale')
    expect(w.findAll('[data-testid="ledger-operation-transactions"] tbody tr')).toHaveLength(1)
  })

  it('shows only one record\'s money when opened from a property, a listing or a tender', async () => {
    route.query = { linkType: 'PROPERTY', linkId: 'p1' }
    vi.mocked(ledgerApi.linkSummary).mockResolvedValue({ type: 'PROPERTY', typeTitle: 'Property', refId: 'p1', label: 'Bole 3BR', operations: [{ ...OPERATION, transactions: null }], totals: [{ purpose: 'PROPERTY_RESERVATION', purposeTitle: 'Property reservation', accountCode: 'CUSTOMER_FUNDS_HELD', accountNumber: 2010, accountTitle: 'Customer funds held', currency: 'ETB', debit: 0, credit: 32000, net: 32000 }] } as any)
    const w = mountView()
    await flushPromises()
    expect(ledgerApi.linkSummary).toHaveBeenCalledWith('PROPERTY', 'p1')
    expect(vi.mocked(ledgerApi.transactions).mock.calls.at(-1)![0]).toMatchObject({ linkType: 'PROPERTY', linkId: 'p1' })
    const banner = w.find('[data-testid="ledger-record"]')
    expect(banner.text()).toContain('Bole 3BR')
    expect(banner.text()).toContain('32,000')
    expect(banner.find('[data-testid="ledger-record-op-PPO-1"]').exists()).toBe(true)
  })

  it('sends a reversal for a second person to approve, and shows a refusal inside the pop-up', async () => {
    vi.mocked(ledgerApi.transaction).mockResolvedValue({ ...TX, items: ITEMS } as any)
    vi.mocked(ledgerApi.prepare).mockRejectedValueOnce({ response: { data: { message: 'Choose the transaction to reverse' } } }).mockResolvedValueOnce({} as any)
    const w = mountView()
    await flushPromises()
    await w.find('[data-testid="ledger-row-FE-20261214-ABC"]').trigger('click')
    await flushPromises()
    // No reason, no request.
    expect(w.find('[data-testid="reverse-confirm"]').attributes('disabled')).toBeDefined()
    await w.find('[data-testid="reverse-reason"]').setValue(' Wrong order ')
    await w.find('[data-testid="reverse-confirm"]').trigger('submit')
    await flushPromises()
    expect(ledgerApi.prepare).toHaveBeenCalledWith({ kind: 'REVERSAL', targetTransactionId: 't1', note: 'Wrong order' })
    expect(w.find('[data-testid="ledger-detail-error"]').text()).toContain('Choose the transaction')
    expect(w.find('[data-testid="ledger-detail"]').exists()).toBe(true)

    await w.find('[data-testid="reverse-reason"]').setValue('Wrong order')
    await w.find('[data-testid="reverse-confirm"]').trigger('submit')
    await flushPromises()
    expect(w.find('[data-testid="reverse-sent"]').exists()).toBe(true)
  })

  it('shows a reversal asked from the finance entries in the list behind the pop-up', async () => {
    vi.mocked(ledgerApi.transaction).mockResolvedValue({ ...TX, items: ITEMS } as any)
    vi.mocked(ledgerApi.prepare).mockResolvedValueOnce({} as any)
    const w = mountView()
    await flushPromises()
    await w.findAll('[role="tab"]').find((b) => b.text().includes('Finance entries'))!.trigger('click')
    await flushPromises()
    const loads = vi.mocked(ledgerApi.journal).mock.calls.length
    // A posted entry opens its transaction over the list.
    w.findComponent(LedgerFinanceEntries).vm.$emit('open', 't1')
    await flushPromises()
    await w.find('[data-testid="reverse-reason"]').setValue('Wrong order')
    await w.find('[data-testid="reverse-confirm"]').trigger('submit')
    await flushPromises()
    expect(ledgerApi.journal).toHaveBeenCalledTimes(loads + 1)
    expect(ledgerApi.journal).toHaveBeenLastCalledWith('PENDING')
  })

  it('reads a record\'s money again after a finance entry is approved', async () => {
    route.query = { linkType: 'PROPERTY', linkId: 'p1' }
    vi.mocked(ledgerApi.linkSummary).mockResolvedValue({ type: 'PROPERTY', typeTitle: 'Property', refId: 'p1', label: 'Bole 3BR', operations: [], totals: [] } as any)
    vi.mocked(ledgerApi.journal).mockResolvedValue([{ id: 'j1', kind: 'REVERSAL', kindTitle: 'Reversal', status: 'PENDING', amount: 1150, currency: 'ETB', feeAmount: null, provider: null, partyName: null, externalReference: null, occurredOn: null, note: null, lines: [], targetTransactionId: 't1', operationReference: 'PPO-1', operationTitle: null, preparedByName: 'finance.one@example.test', preparedAt: '2026-12-14T10:00:00', decidedByName: null, decidedAt: null, decisionNote: null, postedTransactionId: null, postedReference: null, mine: false }] as any)
    vi.mocked(ledgerApi.approve).mockResolvedValueOnce({} as any)
    const w = mountView()
    await flushPromises()
    await w.findAll('[role="tab"]').find((b) => b.text().includes('Finance entries'))!.trigger('click')
    await flushPromises()
    const reads = vi.mocked(ledgerApi.linkSummary).mock.calls.length
    await w.find('[data-testid="journal-approve"]').trigger('click')
    await flushPromises()
    expect(ledgerApi.linkSummary).toHaveBeenCalledTimes(reads + 1)
  })

  it('shows whether the trial balance is sound, with commitments listed apart', async () => {
    vi.mocked(ledgerApi.trialBalance).mockResolvedValue([{
      currency: 'ETB',
      rows: [{ accountCode: 'VAT_PAYABLE', accountNumber: 2040, accountTitle: 'VAT payable', category: 'LIABILITY', debit: 0, credit: 150 }],
      memoRows: [{ accountCode: 'COMMITMENTS', accountNumber: 9010, accountTitle: 'Commitments and waivers (memo)', category: 'MEMO', debit: 48000000, credit: 0 }],
      totalDebit: 150, totalCredit: 150, balanced: true
    }])
    const w = mountView()
    await flushPromises()
    await w.find('[data-testid="ledger-tab-trial"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="trial-state"]').text()).toBe('Debits equal credits')
    expect(w.find('[data-testid="trial-memo"]').text()).toContain('48,000,000')
    // The totals stay under the shared table.
    expect(w.find('[data-testid="trial-totals"]').text()).toContain('Total')
    expect(w.find('[data-testid="trial-totals"]').text()).toContain('150')
  })

  it('pages the transactions on the server, keeping the filters', async () => {
    vi.mocked(ledgerApi.transactions).mockResolvedValue({ content: [TX], totalElements: 60, totalPages: 3, number: 0 } as any)
    const w = mountView()
    await flushPromises()
    await w.find('[data-testid="ledger-purpose"]').setValue('VAT')
    await w.find('[data-testid="table-next"]').trigger('click')
    await flushPromises()
    const last = vi.mocked(ledgerApi.transactions).mock.calls.at(-1)!
    expect(last[0]).toMatchObject({ purpose: 'VAT' })
    expect(last[1]).toBe(1)
  })

  it('opens an account from the accounts table and reaches every page of its entries', async () => {
    const ACCOUNT = { id: 'a3', accountCode: 'VAT_PAYABLE', accountNumber: 2040, accountTitle: 'VAT payable', category: 'LIABILITY', ownerType: 'PLATFORM', ownerName: null, currency: 'ETB', balance: 150 }
    const ENTRY = { ...ITEMS[2], transactionId: 't1', referenceNumber: 'FE-20261214-ABC', transactionType: 'FEE_RECEIVED', transactionDate: '2026-12-14T10:00:00', orderReference: 'PPO-1' }
    vi.mocked(ledgerApi.accounts).mockResolvedValue([ACCOUNT] as any)
    vi.mocked(ledgerApi.statement).mockResolvedValue({ content: [ENTRY], totalElements: 150, totalPages: 2, number: 0 } as any)
    const w = mountView()
    await flushPromises()
    await w.find('[data-testid="ledger-tab-accounts"]').trigger('click')
    await flushPromises()
    await w.find('[data-testid="account-a3"]').trigger('click')
    await flushPromises()
    const popUp = w.find('[data-testid="ledger-statement"]')
    expect(popUp.text()).toContain('FE-20261214-ABC')
    await popUp.find('[data-testid="table-next"]').trigger('click')
    await flushPromises()
    expect(ledgerApi.statement).toHaveBeenLastCalledWith('a3', 1, 100)
  })
})

describe('LedgerFinanceEntries', () => {
  const ENTRY = { id: 'j1', kind: 'PROVIDER_SETTLEMENT', kindTitle: 'Provider paid out to the bank', status: 'PENDING', amount: 64000, currency: 'ETB', feeAmount: 1600, provider: 'CHAPA', partyName: null, externalReference: 'STL-1', occurredOn: null, note: null, lines: [], targetTransactionId: null, operationReference: null, operationTitle: null, preparedByName: 'finance.one@example.test', preparedAt: '2026-12-14T10:00:00', decidedByName: null, decidedAt: null, decisionNote: null, postedTransactionId: null, postedReference: null, mine: false }
  const mountEntries = () => mount(LedgerFinanceEntries, { global })

  it('lets a second person approve an entry, and shows a refusal on that entry', async () => {
    vi.mocked(ledgerApi.journal).mockResolvedValue([ENTRY] as any)
    vi.mocked(ledgerApi.approve).mockRejectedValueOnce({ response: { data: { message: 'An entry is approved by a second person: you prepared this one' } } }).mockResolvedValueOnce({} as any)
    const w = mountEntries()
    await flushPromises()
    expect(w.find('[data-testid="journal-j1"]').text()).toContain('64,000')
    // A rejection needs a reason.
    expect(w.find('[data-testid="journal-reject"]').attributes('disabled')).toBeDefined()

    await w.find('[data-testid="journal-approve"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="journal-row-error"]').text()).toContain('second person')

    await w.find('[data-testid="journal-approve"]').trigger('click')
    await flushPromises()
    expect(ledgerApi.approve).toHaveBeenLastCalledWith('j1', undefined)
  })

  it('gives the person who prepared an entry no way to approve it, only to withdraw it', async () => {
    vi.mocked(ledgerApi.journal).mockResolvedValue([{ ...ENTRY, mine: true }] as any)
    const w = mountEntries()
    await flushPromises()
    expect(w.find('[data-testid="journal-approve"]').exists()).toBe(false)
    expect(w.find('[data-testid="journal-cancel"]').exists()).toBe(true)
  })

  it('prepares a provider payout from the pop-up and keeps a failure inside it', async () => {
    vi.mocked(ledgerApi.accounts).mockResolvedValue([])
    vi.mocked(ledgerApi.prepare).mockRejectedValueOnce({ response: { data: { message: 'Give the bank or provider reference of the money movement' } } }).mockResolvedValueOnce({} as any)
    const w = mountEntries()
    await flushPromises()
    await w.find('[data-testid="journal-new"]').trigger('click')
    await flushPromises()
    await w.find('[data-testid="journal-amount"]').setValue('64000')
    await w.find('[data-testid="journal-fee"]').setValue('1600')
    await w.find('[data-testid="journal-prepare"]').trigger('submit')
    await flushPromises()
    expect(w.find('[data-testid="journal-form-error"]').text()).toContain('reference')
    expect(w.find('[data-testid="journal-form"]').exists()).toBe(true)

    await w.find('[data-testid="journal-reference"]').setValue('STL-1')
    await w.find('[data-testid="journal-prepare"]').trigger('submit')
    await flushPromises()
    expect(vi.mocked(ledgerApi.prepare).mock.calls.at(-1)![0]).toMatchObject({ kind: 'PROVIDER_SETTLEMENT', amount: 64000, feeAmount: 1600, provider: 'CHAPA', externalReference: 'STL-1' })
    expect(w.find('[data-testid="journal-form"]').exists()).toBe(false)
  })
})

describe('LedgerIntegrity', () => {
  const report = (gaps: unknown[]) => ({ checkedAt: '2026-12-14T10:00:00', healthy: !gaps.length, books: [{ name: 'Property sales', expected: 8, recorded: 8 - gaps.length, gaps }], accountMismatches: [], unbalancedTransactions: [], trialBalanced: true })

  it('lists what is missing and records it on request', async () => {
    vi.mocked(ledgerApi.integrity)
      .mockResolvedValueOnce(report([{ idempotencyKey: 'k1', type: 'FUNDS_RECEIVED', orderReference: 'PPO-9', amount: 32000, currency: 'ETB', recordedAmount: null }]) as any)
      .mockResolvedValueOnce(report([]) as any)
    vi.mocked(ledgerApi.repair).mockResolvedValue({ recorded: 1, stillOpen: 0 })
    const w = mount(LedgerIntegrity, { global })
    await flushPromises()
    expect(w.find('[data-testid="integrity-state"]').text()).toBe('Needs attention')
    // The gaps are the shared table: one row per missing fact, nothing to type into but its search.
    const gap = w.find('[data-testid="integrity-gaps"] [data-testid="integrity-gap-k1"]')
    expect(gap.element.tagName).toBe('TR')
    expect(gap.text()).toContain('PPO-9')
    expect(gap.text()).toContain('FUNDS_RECEIVED')
    expect(gap.text()).toContain('not recorded')
    expect(gap.findAll('button, input, select, textarea')).toHaveLength(0)
    expect(w.find('[data-testid="integrity-book-Property sales"]').text()).toContain('8')

    await w.find('[data-testid="integrity-repair"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="integrity-notice"]').text()).toContain('1 missing fact(s) recorded')
    expect(w.find('[data-testid="integrity-state"]').text()).toBe('Nothing missing')
    expect(w.find('[data-testid="integrity-gaps"]').exists()).toBe(false)
    expect(w.emitted('repaired')).toHaveLength(1)
  })
})

describe('LedgerPayouts', () => {
  const ACCOUNT = { bankName: 'Awash Bank', accountName: 'Derba Supplies', accountNumber: '0133777', branch: 'Bole', updatedAt: new Date().toISOString() }
  const OWED = { ownerType: 'ORGANIZATION', ownerId: 's1', ownerName: 'Derba Supplies', currency: 'ETB', owed: 9500, heldBySeller: 0, awaitingApproval: 0, available: 9500, lastPayoutAt: null, lastPayoutAmount: null, account: ACCOUNT }
  const OWES = { ...OWED, ownerId: 's2', ownerName: 'Ayat Homes', owed: -500, available: 0, account: null }

  it('lists what sellers are owed and records a payout for a second person to approve', async () => {
    vi.mocked(ledgerApi.payables).mockResolvedValueOnce([OWED, OWES] as any).mockResolvedValueOnce([{ ...OWED, awaitingApproval: 6000, available: 3500 }, OWES] as any)
    vi.mocked(ledgerApi.preparePayout).mockRejectedValueOnce({ response: { data: { message: 'At most 9500 ETB can be paid out to this seller' } } }).mockResolvedValueOnce({} as any)
    const w = mount(LedgerPayouts, { global })
    await flushPromises()
    // A seller who collected the sale themselves owes the platform, and cannot be paid.
    expect(w.find('[data-testid="payable-s2"] [data-testid="owes-platform"]').exists()).toBe(true)
    expect(w.find('[data-testid="pay-s2"]').exists()).toBe(false)
    // The shared table: its Actions column is the last one.
    expect(w.findAll('[data-testid="data-table"] thead th').at(-1)!.text()).toBe('Actions')

    await w.find('[data-testid="pay-s1"]').trigger('click')
    const form = w.find('[data-testid="payout-form"]')
    expect(form.text()).toContain('0133777')
    // The account was changed today: finance is told to check before sending.
    expect(form.find('[data-testid="payout-account-changed"]').text()).toContain('Check with the seller')
    expect((form.find('[data-testid="payout-amount"]').element as HTMLInputElement).value).toBe('9500')
    await form.find('[data-testid="payout-amount"]').setValue(6000)
    await form.find('[data-testid="payout-reference"]').setValue('FT-77')
    await form.find('form').trigger('submit')
    await flushPromises()
    // Refused by the server: said in the pop-up, which stays open.
    expect(w.find('[data-testid="payout-form-error"]').text()).toContain('At most 9500')
    await w.find('[data-testid="payout-form"] form').trigger('submit')
    await flushPromises()
    expect(ledgerApi.preparePayout).toHaveBeenLastCalledWith(expect.objectContaining({ ownerId: 's1', currency: 'ETB', amount: 6000, externalReference: 'FT-77' }))
    expect(w.find('[data-testid="payout-form"]').exists()).toBe(false)
    expect(w.find('[data-testid="payout-notice"]').text()).toContain('second person')
    expect(w.find('[data-testid="payable-s1"]').text()).toContain('3,500')
  })
})

describe('SellerPayoutsView', () => {
  const sellerGlobal = { ...global, stubs: { ...global.stubs, WorkspaceLayout: { template: '<div><slot /></div>' }, WorkspaceNav: true } }
  const MINE = {
    account: null,
    balances: [{ currency: 'ETB', owed: 3500, heldBySeller: 0, onItsWay: 0, paidOut: 6000 }],
    lines: [
      { id: 'l2', date: '2026-12-15T10:00:00', referenceNumber: 'SO-1', type: 'SELLER_PAYOUT', title: 'Paid out to a seller', orderReference: null, externalReference: 'FT-77', currency: 'ETB', added: 0, taken: 6000, balanceAfter: 3500 },
      { id: 'l1', date: '2026-12-14T10:00:00', referenceNumber: 'SS-1', type: 'SALE_SETTLED', title: 'Sale completed', orderReference: 'MO-1', externalReference: null, currency: 'ETB', added: 9500, taken: 0, balanceAfter: 9500 }
    ]
  }

  it('shows a seller what they are owed, each sale and payout, and takes their bank account', async () => {
    vi.mocked(payoutsApi.mine).mockResolvedValue(structuredClone(MINE) as any)
    vi.mocked(payoutsApi.saveAccount).mockRejectedValueOnce({ response: { data: { message: 'Enter the account number' } } }).mockResolvedValueOnce({ bankName: 'Awash Bank', accountName: null, accountNumber: '0133777', branch: null })
    const w = mount(SellerPayoutsView, { global: sellerGlobal })
    await flushPromises()
    expect(w.find('[data-testid="owed-ETB"]').text()).toContain('Owed to you')
    expect(w.find('[data-testid="owed-ETB"]').text()).toContain('3,500')
    expect(w.find('[data-testid="payout-line-SELLER_PAYOUT"]').text()).toContain('FT-77')
    expect(w.find('[data-testid="payout-line-SALE_SETTLED"]').text()).toContain('MO-1')
    // Newest first, as the server sent them, in the shared table.
    expect(w.findAll('[data-testid="payout-lines"] tbody tr')).toHaveLength(2)
    expect(w.find('[data-testid="payout-lines"] tbody tr').text()).toContain('FT-77')

    await w.find('[data-testid="payout-account-edit"]').trigger('click')
    await w.find('[data-testid="account-bank"]').setValue('Awash Bank')
    await w.find('[data-testid="account-number"]').setValue('0133777')
    await w.find('[data-testid="payout-account-form"] form').trigger('submit')
    await flushPromises()
    expect(w.find('[data-testid="account-error"]').text()).toBe('Enter the account number')
    await w.find('[data-testid="payout-account-form"] form').trigger('submit')
    await flushPromises()
    expect(payoutsApi.saveAccount).toHaveBeenLastCalledWith({ bankName: 'Awash Bank', accountName: undefined, accountNumber: '0133777', branch: undefined })
    expect(w.find('[data-testid="payout-account-form"]').exists()).toBe(false)
    expect(w.find('[data-testid="payout-account"]').text()).toContain('0133777')
  })

  it('tells a seller who collected their sales themselves what they owe', async () => {
    vi.mocked(payoutsApi.mine).mockResolvedValue({ ...MINE, balances: [{ currency: 'ETB', owed: -500, heldBySeller: 0, onItsWay: 0, paidOut: 0 }], lines: [] } as any)
    const w = mount(SellerPayoutsView, { global: sellerGlobal })
    await flushPromises()
    expect(w.find('[data-testid="owed-ETB"]').text()).toContain('You owe Ethio Build Connect')
    expect(w.find('[data-testid="owed-ETB"]').text()).toContain('500')
  })
})
