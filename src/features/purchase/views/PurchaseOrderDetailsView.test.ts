import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import PurchaseOrderDetailsView from './PurchaseOrderDetailsView.vue'
import { purchaseApi } from '../api/purchase.api'

vi.mock('../api/purchase.api', () => ({ purchaseApi: { getById: vi.fn(), cancel: vi.fn(), getAgreement: vi.fn(), signAgreement: vi.fn(), updateFinancing: vi.fn(), waiveDeposit: vi.fn(), countersignAgreement: vi.fn() } }))
const confirmDialog = vi.fn()
vi.mock('@/shared/dialogs', () => ({ confirmDialog: (m: string) => confirmDialog(m) }))
vi.mock('@/i18n/autoText', () => ({ tr: (s: string) => s, trf: (s: string, v: Record<string, unknown> = {}) => s.replace(/\{\{(\w+)\}\}/g, (w: string, k: string) => String(v[k] ?? w)) }))
vi.mock('@/features/property/api/documents.api', () => ({ documentsApi: { forOrder: vi.fn().mockResolvedValue([]) } }))
const { depositConfirm, depositOutcome } = vi.hoisted(() => ({ depositConfirm: vi.fn(), depositOutcome: { value: null as string | null } }))
vi.mock('../composables/useDepositCheckout', async () => {
  const { ref } = await import('vue')
  const outcome = ref<string | null>(null)
  Object.defineProperty(depositOutcome, 'value', { get: () => outcome.value, set: (v) => (outcome.value = v) })
  return {
    isDepositReturn: (q: Record<string, string>) => q.deposit === 'return',
    useDepositCheckout: () => ({ starting: ref(false), confirming: ref(false), busy: ref(false), error: ref(null), outcome, pay: vi.fn(), confirmOnReturn: depositConfirm })
  }
})

const auth = { user: { id: 'seller-1' }, isAdmin: false, hasRole: (r: string) => r === 'REALTOR' }
vi.mock('@/features/auth', () => ({ useAuthStore: () => auth }))
const route = { name: 'SellerPurchaseOrderDetails', params: { id: 'o1' }, query: {} as Record<string, string> }
vi.mock('vue-router', () => ({ useRoute: () => route }))

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })

const order = (o: Record<string, unknown> = {}) => ({
  id: 'o1',
  orderNumber: 'PPO-2026-000001',
  status: 'PENDING_SELLER_REVIEW',
  purchaseType: 'CASH',
  property: { id: 'p1', title: 'Bole 3BR', city: 'Addis Ababa', unitNumber: 'A-12', realEstateCompanyName: 'Ayat Real Estate' },
  buyer: { id: 'buyer-1', fullName: 'Abebe Kebede', contactPhone: '+251911223344', contactEmail: 'abebe@example.com' },
  pricing: { listedPrice: 8500000, currency: 'ETB' },
  financing: null,
  deposit: null,
  agreements: [],
  statusHistory: [],
  warnings: [],
  buyerMessage: 'Can I view on Saturday?',
  pendingSignatures: 0,
  createdAt: '2026-09-18T10:00:00',
  expiresAt: '2026-09-25T10:00:00',
  ...o
})

/** Children with their own data loading are replaced; the page's own framing is what is tested. */
const Layout = { props: ['active'], template: '<div data-testid="layout" :data-active="active"><slot /></div>' }
function mountView(stubs: Record<string, unknown> = {}) {
  return mount(PurchaseOrderDetailsView, {
    global: {
      plugins: [i18n],
      mocks: { $tr: (s: string) => s, trf: (s: string, v: Record<string, unknown> = {}) => s.replace(/\{\{(\w+)\}\}/g, (w: string, k: string) => String(v[k] ?? w)) },
      stubs: {
        WorkspaceLayout: Layout,
        AdminLayout: Layout,
        RouterLink: { props: ['to'], template: '<a :data-to="typeof to === \'string\' ? to : JSON.stringify(to)"><slot /></a>' },
        BalanceCard: true,
        PropertyDocumentsList: true,
        SellerOrderActions: { template: '<div data-testid="seller-actions" />' },
        DepositMethodPicker: true,
        AgreementReviewPanel: true,
        ...stubs
      }
    }
  })
}

describe('PurchaseOrderDetailsView', () => {
  beforeEach(() => {
    vi.mocked(purchaseApi.getById).mockReset()
    auth.user = { id: 'seller-1' }
    auth.isAdmin = false
    auth.hasRole = (r: string) => r === 'REALTOR'
    route.name = 'SellerPurchaseOrderDetails'
  })

  it('gives the seller its own framing: menu entry, way back, status text, buyer details and actions', async () => {
    vi.mocked(purchaseApi.getById).mockResolvedValue(order() as any)
    const w = mountView()
    await flushPromises()

    expect(w.find('[data-testid="layout"]').attributes('data-active')).toBe('purchaseOrdersReceived')
    expect(w.find('[data-testid="back-link"]').attributes('data-to')).toBe('/workspace/properties/purchase-orders')
    expect(w.find('[data-testid="back-link"]').text()).toBe('purchase.seller.title')
    expect(w.find('[data-testid="status-help"]').text()).toBe('purchase.seller.statusHelp.PENDING_SELLER_REVIEW')

    const buyer = w.find('[data-testid="buyer-card"]')
    expect(buyer.text()).toContain('Abebe Kebede')
    expect(buyer.text()).toContain('Can I view on Saturday?')
    expect(buyer.find('a[href="tel:+251911223344"]').exists()).toBe(true)
    expect(buyer.find('a[href="mailto:abebe@example.com"]').exists()).toBe(true)
    expect(w.find('[data-testid="seller-actions"]').exists()).toBe(true)
    expect(w.text()).toContain('PPO-2026-000001')
    expect(w.text()).toContain('Bole 3BR')
  })

  it('keeps the buyer on its own page, even at the same address', async () => {
    auth.user = { id: 'buyer-1' }
    auth.hasRole = (r: string) => r === 'BUYER'
    route.name = 'PurchaseOrderDetails'
    vi.mocked(purchaseApi.getById).mockResolvedValue(order() as any)
    const w = mountView()
    await flushPromises()

    expect(w.find('[data-testid="layout"]').attributes('data-active')).toBe('purchases')
    expect(w.find('[data-testid="back-link"]').attributes('data-to')).toBe('/workspace/purchases')
    expect(w.find('[data-testid="status-help"]').text()).toBe('purchase.statusHelp.PENDING_SELLER_REVIEW')
    expect(w.find('[data-testid="buyer-card"]').exists()).toBe(false)
    expect(w.find('[data-testid="seller-actions"]').exists()).toBe(false)
  })

  it('treats a seller who followed a notification to the buyer address as the seller', async () => {
    route.name = 'PurchaseOrderDetails'
    vi.mocked(purchaseApi.getById).mockResolvedValue(order() as any)
    const w = mountView()
    await flushPromises()
    expect(w.find('[data-testid="layout"]').attributes('data-active')).toBe('purchaseOrdersReceived')
    expect(w.find('[data-testid="buyer-card"]').exists()).toBe(true)
  })

  it('recognises the seller by the company the property belongs to, whatever kind of company it is', async () => {
    // A contractor that also sells property: no REALTOR role, but the order is its own.
    auth.user = { id: 'seller-1', organizationId: 'org-1' } as any
    auth.hasRole = (r: string) => r === 'SUPPLIER'
    vi.mocked(purchaseApi.getById).mockResolvedValue(order({ property: { id: 'p1', title: 'Bole 3BR', realEstateCompanyId: 'org-1' } }) as any)
    const own = mountView()
    await flushPromises()
    expect(own.find('[data-testid="buyer-card"]').exists()).toBe(true)
    expect(own.find('[data-testid="seller-actions"]').exists()).toBe(true)

    // Someone from another company is not the seller of this order, whatever their role.
    auth.user = { id: 'other-1', organizationId: 'org-2' } as any
    auth.hasRole = (r: string) => r === 'REALTOR'
    const other = mountView()
    await flushPromises()
    expect(other.find('[data-testid="seller-actions"]').exists()).toBe(false)
  })

  it('confirms a deposit once when the buyer returns from the payment page, without reloading in a loop', async () => {
    auth.user = { id: 'buyer-1' }
    auth.hasRole = (r: string) => r === 'BUYER'
    route.name = 'PurchaseOrderDetails'
    route.query = { deposit: 'return' }
    const deposit = { id: 'd1', amount: 1200, currency: 'ETB', status: 'PAID', methods: [] }
    vi.mocked(purchaseApi.getById).mockResolvedValue(order({ deposit: { ...deposit, status: 'PENDING' } }) as any)
    depositConfirm.mockReset()
    depositConfirm.mockImplementation(async () => {
      depositOutcome.value = 'paid'
      return deposit
    })
    const w = mountView()
    await flushPromises()
    await flushPromises()

    expect(depositConfirm).toHaveBeenCalledTimes(1)
    // One load to show the order, one quiet refresh after the payment is confirmed. No more.
    expect(purchaseApi.getById).toHaveBeenCalledTimes(2)
    expect(w.text()).toContain('purchase.deposit.outcome.paid')
    route.query = {}
  })

  it('sends an admin back to the admin order list', async () => {
    auth.user = { id: 'admin-1' }
    auth.isAdmin = true
    auth.hasRole = () => false
    vi.mocked(purchaseApi.getById).mockResolvedValue(order() as any)
    const w = mountView()
    await flushPromises()
    expect(w.find('[data-testid="back-link"]').attributes('data-to')).toBe('/admin/purchase-orders')
  })
  it('asks the new financed amount in a pop-up and shows a failure inside it', async () => {
    auth.user = { id: 'buyer-1' }
    auth.hasRole = () => false
    route.name = 'PurchaseOrderDetails'
    const financing = { bankName: 'CBE', creditProductName: 'Home loan', financingStatus: 'REJECTED', financedAmount: 5000000, cashPortionAmount: 3500000, financingCoverageRatio: 0.6, financingMode: 'PARTIAL', appliedInterestRate: 12, tenureMonths: 120, estimatedMonthlyInstallment: 70000, minFinanceableAmount: 1000000 }
    const rejected = order({ status: 'FINANCING_REJECTED', purchaseType: 'BANK_FINANCED', financing })
    vi.mocked(purchaseApi.getById).mockResolvedValue(rejected as any)
    vi.mocked(purchaseApi.updateFinancing).mockReset()
    vi.mocked(purchaseApi.updateFinancing).mockRejectedValueOnce({ response: { data: { message: 'Below the minimum' } } }).mockResolvedValueOnce(order({ status: 'AWAITING_FINANCING', purchaseType: 'BANK_FINANCED', financing }) as any)
    const w = mountView()
    await flushPromises()
    // The input is not in the page until the buyer opens it.
    expect(w.find('#reapply-amount').exists()).toBe(false)
    await w.find('[data-testid="reapply-open"]').trigger('click')
    expect((w.find('#reapply-amount').element as HTMLInputElement).value).toBe('4000000')
    await w.find('#reapply-amount').setValue(3000000)
    await w.find('[data-testid="reapply-popup"] form').trigger('submit')
    await flushPromises()
    expect(purchaseApi.updateFinancing).toHaveBeenCalledWith('o1', { financedAmount: 3000000 })
    expect(w.find('[data-testid="reapply-popup"] [data-testid="reapply-error"]').text()).toBe('Below the minimum')
    expect(w.findAll('[role="alert"]')).toHaveLength(1)
    await w.find('[data-testid="reapply-popup"] form').trigger('submit')
    await flushPromises()
    expect(w.find('[data-testid="reapply-popup"]').exists()).toBe(false)
  })

  it('reads the balance again when the seller accepts: the card was loaded before there was one', async () => {
    const reload = vi.fn()
    vi.mocked(purchaseApi.getById).mockResolvedValue(order() as any)
    const w = mountView({
      BalanceCard: { template: '<div />', methods: { reload } },
      SellerOrderActions: { emits: ['updated'], template: '<button data-testid="accepted" @click="$emit(\'updated\', accepted)" />', data: () => ({ accepted: order({ status: 'AWAITING_PAYMENT' }) }) }
    })
    await flushPromises()
    expect(reload).not.toHaveBeenCalled()
    await w.find('[data-testid="accepted"]').trigger('click')
    await flushPromises()
    expect(reload).toHaveBeenCalledTimes(1)
  })

  describe('what an admin does on an order', () => {
    const DEPOSIT = { status: 'DUE', amount: 85000, currency: 'ETB', checkoutAvailable: true, termsPending: false }
    const AGREEMENT = { id: 'a1', title: 'Promise to Purchase', templateVersion: 2, providerName: 'Ethio Build Connect', status: 'PENDING_PROVIDER_SIGNATURE', contentHash: 'abcdef0123456789abcdef' }
    beforeEach(() => {
      auth.isAdmin = true
      auth.user = { id: 'admin-1' }
      auth.hasRole = () => false
      confirmDialog.mockReset()
      vi.mocked(purchaseApi.waiveDeposit).mockReset()
      vi.mocked(purchaseApi.countersignAgreement).mockReset()
    })

    it('waives an unpaid deposit with a reason, in a pop-up that shows a refusal', async () => {
      vi.mocked(purchaseApi.getById).mockResolvedValue(order({ status: 'ACCEPTED', deposit: DEPOSIT }) as any)
      vi.mocked(purchaseApi.waiveDeposit).mockRejectedValueOnce({ response: { data: { message: 'The deposit is already paid; refund it instead of waiving it' } } }).mockResolvedValueOnce({} as any)
      const w = mountView()
      await flushPromises()
      await w.find('[data-testid="waive-deposit-open"]').trigger('click')
      // No reason, no waiver.
      expect(w.find('[data-testid="waive-submit"]').attributes('disabled')).toBeDefined()
      await w.find('[data-testid="waive-reason"]').setValue(' Returning customer ')
      await w.find('[data-testid="waive-deposit-popup"] form').trigger('submit')
      await flushPromises()
      expect(purchaseApi.waiveDeposit).toHaveBeenCalledWith('o1', 'Returning customer')
      expect(w.find('[data-testid="waive-error"]').text()).toContain('already paid')
      await w.find('[data-testid="waive-deposit-popup"] form').trigger('submit')
      await flushPromises()
      expect(w.find('[data-testid="waive-deposit-popup"]').exists()).toBe(false)
      expect(purchaseApi.getById).toHaveBeenCalledTimes(2) // the order is read again
    })

    it('does not offer to waive a deposit that is paid, nor to anyone who is not an admin', async () => {
      vi.mocked(purchaseApi.getById).mockResolvedValue(order({ status: 'ACCEPTED', deposit: { ...DEPOSIT, status: 'PAID' } }) as any)
      const paid = mountView()
      await flushPromises()
      expect(paid.find('[data-testid="waive-deposit-open"]').exists()).toBe(false)

      auth.isAdmin = false
      vi.mocked(purchaseApi.getById).mockResolvedValue(order({ status: 'ACCEPTED', deposit: DEPOSIT, agreements: [AGREEMENT] }) as any)
      const seller = mountView()
      await flushPromises()
      expect(seller.find('[data-testid="waive-deposit-open"]').exists()).toBe(false)
      expect(seller.find('[data-testid="countersign-a1"]').exists()).toBe(false)
    })

    it('countersigns an agreement waiting for the provider, after confirming', async () => {
      vi.mocked(purchaseApi.getById).mockResolvedValue(order({ status: 'ACCEPTED', agreements: [AGREEMENT] }) as any)
      const w = mountView()
      await flushPromises()

      confirmDialog.mockResolvedValue(false)
      await w.find('[data-testid="countersign-a1"]').trigger('click')
      await flushPromises()
      expect(purchaseApi.countersignAgreement).not.toHaveBeenCalled()

      confirmDialog.mockResolvedValue(true)
      vi.mocked(purchaseApi.countersignAgreement).mockRejectedValueOnce({ response: { data: { message: "Agreement is not awaiting the provider's signature" } } })
      await w.find('[data-testid="countersign-a1"]').trigger('click')
      await flushPromises()
      expect(purchaseApi.countersignAgreement).toHaveBeenCalledWith('a1')
      expect(w.find('[data-testid="countersign-error"]').text()).toContain('not awaiting')
    })
  })
})
