<template>
  <WorkspaceLayout active="overview" :badges="badges">
    <!-- Company header -->
    <section class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6" data-testid="company-header">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex min-w-0 items-center gap-4">
          <div class="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
            <img v-if="org?.logoUrl" :src="mediaUrl(org.logoUrl)" :alt="org.name" class="h-full w-full object-contain" />
            <span v-else class="material-icons text-3xl text-gray-600" aria-hidden="true">storefront</span>
          </div>
          <div class="min-w-0">
            <p class="text-xs font-semibold uppercase tracking-[0.2em] text-primary-700">{{ $t('workspace.eyebrow') }}</p>
            <h1 class="truncate text-2xl font-extrabold tracking-tight sm:text-3xl">{{ org?.name || $t('workspace.hello', { name: auth.user?.firstName || '' }) }}</h1>
            <p v-if="org" class="mt-1 flex flex-wrap items-center gap-2 text-xs">
              <span class="text-gray-600">{{ orgTypeLabel }}</span>
              <span class="rounded-full px-2 py-0.5 font-semibold" :class="org.status === 'APPROVED' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'" data-testid="org-status">{{ org.status === 'APPROVED' ? $t('exhibitor.live') : $t('exhibitor.underReview') }}</span>
              <span v-if="org.sponsorshipType" class="rounded-full bg-gold-400 px-2 py-0.5 font-bold text-primary-950">{{ $t('workspace.sponsor', { tier: org.sponsorshipType }) }}</span>
              <VerifiedBadge v-if="org.verificationLevel" :level="org.verificationLevel" size="sm" />
            </p>
            <p v-else class="mt-1 text-sm text-gray-600">{{ $t('workspace.subtitle') }}</p>
            <p v-if="org" class="mt-1 text-sm text-gray-600">{{ kindIntro }}</p>
          </div>
        </div>
        <div v-if="org" class="flex flex-wrap gap-2">
          <router-link :to="localized(companyPath(org))" class="btn btn-outline"><span class="material-icons" aria-hidden="true">open_in_new</span>{{ $t('exhibitor.viewPublic') }}</router-link>
          <router-link :to="localized('/workspace/company')" class="btn btn-secondary"><span class="material-icons" aria-hidden="true">badge</span>{{ $t('workspace.companyProfile') }}</router-link>
        </div>
      </div>
    </section>

    <!-- An account with no company is a buyer's workspace: its orders, quotes and purchases
         below, and a quiet invitation to register a company for those who also sell. -->
    <section v-if="!org && !loading" class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-gray-300 bg-white px-5 py-4" data-testid="no-org">
      <p class="min-w-0 flex-1 text-sm text-gray-600">{{ $t('workspace.emptyText') }}</p>
      <router-link :to="localized('/workspace/register-company')" class="btn btn-outline"><span class="material-icons" aria-hidden="true">add_business</span>{{ $t('directory.listYourCompany') }}</router-link>
    </section>

    <template v-if="org || personal || loading">
      <!-- KPI tiles -->
      <section class="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4" data-testid="kpis">
        <router-link v-for="k in kpis" :key="k.key" :to="localized(k.to)" class="hover-lift rounded-2xl border border-gray-200 bg-white p-4 hover:border-primary-300 sm:p-5" :data-testid="`kpi-${k.key}`">
          <div class="flex items-center gap-3">
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-700"><span class="material-icons" aria-hidden="true">{{ k.icon }}</span></span>
            <div class="min-w-0">
              <p class="truncate text-xs font-medium text-gray-500">{{ k.label }}</p>
              <p class="text-2xl font-extrabold text-gray-900" data-testid="kpi-value">{{ loading ? '…' : k.value }}</p>
            </div>
          </div>
          <p v-if="k.sub" class="mt-2 text-xs" :class="k.subTone === 'warn' ? 'font-semibold text-amber-700' : 'text-gray-500'">{{ k.sub }}</p>
        </router-link>
      </section>

      <div class="grid gap-6 lg:grid-cols-3">
        <!-- Needs attention -->
        <section class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm lg:col-span-2" data-testid="attention">
          <div class="flex items-center justify-between gap-3">
            <h2 class="text-lg font-bold">{{ $t('workspace.attention') }}</h2>
            <span v-if="attention.length" class="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">{{ attention.length }}</span>
          </div>
          <p v-if="loading" class="mt-3 text-sm text-gray-500">{{ $t('common.loading') }}</p>
          <p v-else-if="!attention.length" class="mt-3 text-sm text-gray-500">{{ $t('workspace.allClear') }}</p>
          <ul v-else class="mt-3 divide-y divide-gray-100">
            <li v-for="a in attention" :key="a.key">
              <router-link :to="localized(a.to)" class="flex items-center gap-3 py-2.5 hover:text-primary-700" :data-testid="`attention-${a.key}`">
                <span class="material-icons !text-[20px]" :class="a.tone === 'warn' ? 'text-amber-600' : 'text-primary-600'" aria-hidden="true">{{ a.icon }}</span>
                <span class="min-w-0 flex-1 text-sm font-medium">{{ a.label }}</span>
                <span class="material-icons !text-[18px] text-gray-500" aria-hidden="true">chevron_right</span>
              </router-link>
            </li>
          </ul>
        </section>

        <!-- Quick actions -->
        <section class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm" data-testid="quick-actions">
          <h2 class="text-lg font-bold">{{ $t('workspace.quickActions') }}</h2>
          <div class="mt-3 flex flex-col gap-2">
            <router-link v-for="q in quickActions" :key="q.key" :to="localized(q.to)" class="btn w-full" :class="q.primary ? 'btn-primary' : 'btn-outline'"><span class="material-icons" aria-hidden="true">{{ q.icon }}</span>{{ q.label }}</router-link>
          </div>
        </section>
      </div>

      <!-- Recent activity -->
      <section class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm" data-testid="activity">
        <h2 class="text-lg font-bold">{{ $t('workspace.recentActivity') }}</h2>
        <p v-if="loading" class="mt-3 text-sm text-gray-500">{{ $t('common.loading') }}</p>
        <p v-else-if="!activity.length" class="mt-3 text-sm text-gray-500">{{ $t('workspace.noActivity') }}</p>
        <ul v-else class="mt-3 divide-y divide-gray-100">
          <li v-for="e in activity" :key="e.key">
            <router-link :to="localized(e.to)" class="flex items-start gap-3 py-2.5 hover:text-primary-700">
              <span class="material-icons !text-[20px] text-gray-500" aria-hidden="true">{{ e.icon }}</span>
              <span class="min-w-0 flex-1">
                <span class="block truncate text-sm font-medium">{{ e.label }}</span>
                <span class="block text-xs text-gray-500">{{ e.meta }}</span>
              </span>
              <time class="shrink-0 text-xs text-gray-500" :datetime="e.at">{{ relative(e.at) }}</time>
            </router-link>
          </li>
        </ul>
      </section>

      <!-- Everything you can do -->
      <section v-for="g in groups.filter((x) => x.key !== 'company')" :key="g.key" data-testid="workspace-group">
        <h2 class="text-base font-bold text-gray-700">{{ g.label }}</h2>
        <div class="mt-2 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <router-link v-for="i in g.items" :key="i.key" :to="localized(i.to)" class="hover-lift flex items-center gap-3 rounded-2xl border border-gray-200 bg-white p-4 hover:border-primary-300" :data-testid="`ws-${i.key}`">
            <span class="material-icons !text-2xl text-primary-600" aria-hidden="true">{{ i.icon }}</span>
            <span class="min-w-0">
              <span class="block truncate font-semibold">{{ i.label }}</span>
              <span class="hidden text-xs text-gray-500 sm:block">{{ i.text }}</span>
            </span>
          </router-link>
        </div>
      </section>
    </template>
  </WorkspaceLayout>
</template>

<script setup>
import { companyPath } from '@/shared/publicPaths'
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/features/auth'
import api, { mediaUrl } from '@/shared/api/client'
import { VerifiedBadge } from '@/shared/components'
import { useDynamicSeo } from '@/shared/composables/useDynamicSeo'
import { orderApi, sellerApi, sellerOrderApi } from '@/features/market/api/market.api'
import { purchaseApi } from '@/features/purchase/api/purchase.api'
import { bidApi, developerTenderApi } from '@/features/market/api/tender.api'
import WorkspaceLayout from '../components/WorkspaceLayout.vue'
import { workspaceGroups } from '../workspaceSections'
import { useWorkspaceOrgStore } from '../useWorkspaceOrg'

const { t, locale } = useI18n()
const route = useRoute()
const auth = useAuthStore()
const store = useWorkspaceOrgStore()
useDynamicSeo(computed(() => ({ title: `${t('workspace.title')} - Ethio Build Connect`, description: t('workspace.subtitle'), pagePath: route.path })))

const org = computed(() => store.org)
const kind = computed(() => store.kind)
const groups = computed(() => workspaceGroups(auth, t, org.value?.type || null))
const seller = computed(() => auth.hasRole('SUPPLIER') || auth.hasRole('REALTOR'))
const developer = computed(() => auth.hasRole('REALTOR'))
const banker = computed(() => auth.hasRole('BANKER'))
const bidder = computed(() => Boolean(auth.user?.organizationId) && !banker.value && !auth.isAdmin)
/** No company behind the account: the workspace shows what the person buys, not what a company sells. */
const personal = computed(() => !auth.user?.organizationId && !auth.isAdmin)

const loading = ref(true)
// What a buyer has going on: marketplace orders and quote requests, property purchase orders.
const myOrders = ref([])
const myQuotes = ref([])
const myPurchases = ref([])
const OPEN_ORDER = ['PLACED', 'ACCEPTED', 'PAID', 'DISPATCHED']
const OPEN_PURCHASE = ['PENDING_SELLER_REVIEW', 'AWAITING_FINANCING', 'FINANCING_APPROVED', 'FINANCING_PARTIALLY_APPROVED', 'FINANCING_REJECTED', 'AWAITING_PAYMENT']
const openMyOrders = computed(() => myOrders.value.filter((o) => OPEN_ORDER.includes(o.status)).length)
const openMyPurchases = computed(() => myPurchases.value.filter((o) => OPEN_PURCHASE.includes(o.status)).length)
const quotesWithOffers = computed(() => myQuotes.value.filter((q) => q.status === 'QUOTED' || (q.quotes || []).some((x) => x.status === 'SENT')).length)
const listings = ref([])
const quotes = ref([])
const orders = ref([])
const stats = ref(null)
const invitations = ref([])
const bids = ref([])
const myTenders = ref([])
const properties = ref(0)
const purchaseOrdersPending = ref(0)
const projects = ref(0)
const materialOrdersPending = ref(0)
const bank = ref({ products: 0, offers: 0, loansPending: 0 })

const orgTypeLabel = computed(() => (org.value?.type ? t(`tender.orgType.${org.value.type}`) : ''))
const kindIntro = computed(() => t(`workspace.intro.${kind.value}`))

const published = computed(() => listings.value.filter((l) => l.status === 'PUBLISHED').length)
const pendingReview = computed(() => listings.value.filter((l) => l.status === 'PENDING_REVIEW').length)
const openQuotes = computed(() => quotes.value.filter((q) => q.status === 'OPEN').length)
const ordersToAct = computed(() => (stats.value ? (stats.value.placed || 0) + (stats.value.paid || 0) : orders.value.filter((o) => o.status === 'PLACED' || o.status === 'PAID').length))
const openInvitations = computed(() => invitations.value.filter((i) => i.status === 'OPEN'))
const submittedBids = computed(() => bids.value.filter((b) => b.status === 'SUBMITTED' || b.status === 'SHORTLISTED').length)
const openTenders = computed(() => myTenders.value.filter((x) => x.status === 'OPEN' || x.status === 'UNDER_EVALUATION').length)

/** KPI tiles per organization kind; each is a link into the portal section it counts. */
const kpis = computed(() => {
  const tile = (key, icon, label, value, to, sub = '', warn = false) => ({ key, icon, label, value, to, sub, subTone: warn ? 'warn' : '' })
  const listingsTile = () => tile('listings', 'sell', t('workspace.kpi.listings'), published.value, '/workspace/marketplace/listings', pendingReview.value ? t('workspace.kpi.pendingReview', { n: pendingReview.value }) : t('workspace.kpi.live'), pendingReview.value > 0)
  const quotesTile = () => tile('quotes', 'request_quote', t('workspace.kpi.quotes'), openQuotes.value, '/workspace/marketplace/quotes', openQuotes.value ? t('workspace.kpi.awaitingReply') : t('workspace.kpi.noneOpen'), openQuotes.value > 0)
  const ordersTile = () => tile('orders', 'shopping_bag', t('workspace.kpi.orders'), ordersToAct.value, '/workspace/marketplace/orders', stats.value ? t('workspace.kpi.ordersSub', { d: stats.value.dispatched || 0 }) : '', ordersToAct.value > 0)
  const invitationsTile = () => tile('invitations', 'mark_email_unread', t('workspace.kpi.invitations'), openInvitations.value.length, '/workspace/bids', submittedBids.value ? t('workspace.kpi.bidsSub', { n: submittedBids.value }) : t('workspace.kpi.noBids'))
  const tendersTile = () => tile('tenders', 'gavel', t('workspace.kpi.myTenders'), openTenders.value, '/workspace/my-tenders', t('workspace.kpi.tendersSub', { n: myTenders.value.length }))
  const propertiesTile = () => tile('properties', 'home_work', t('workspace.kpi.properties'), properties.value, '/dashboard', t('workspace.kpi.propertiesSub'))
  const purchaseTile = () => tile('purchaseOrders', 'receipt_long', t('workspace.kpi.purchaseOrders'), purchaseOrdersPending.value, '/workspace/properties/purchase-orders', purchaseOrdersPending.value ? t('workspace.kpi.purchaseOrdersSub') : t('workspace.kpi.noneOpen'), purchaseOrdersPending.value > 0)
  const projectsTile = () => tile('projects', 'foundation', t('workspace.kpi.projects'), projects.value, '/workspace/construction/projects', t('workspace.kpi.projectsSub'))
  const materialTile = () => tile('materialOrders', 'move_to_inbox', t('workspace.kpi.materialOrders'), materialOrdersPending.value, '/workspace/construction/orders', materialOrdersPending.value ? t('workspace.kpi.materialOrdersSub') : t('workspace.kpi.noneOpen'), materialOrdersPending.value > 0)
  if (personal.value) {
    return [
      tile('myPurchases', 'receipt_long', t('workspace.buyer.purchases'), myPurchases.value.length, '/workspace/purchases', openMyPurchases.value ? t('workspace.buyer.inProgress', { n: openMyPurchases.value }) : t('workspace.buyer.purchasesSub'), openMyPurchases.value > 0),
      tile('myOrders', 'shopping_bag', t('workspace.buyer.orders'), myOrders.value.length, '/workspace/marketplace/my-orders', openMyOrders.value ? t('workspace.buyer.inProgress', { n: openMyOrders.value }) : t('workspace.buyer.ordersSub'), openMyOrders.value > 0),
      tile('myQuotes', 'forum', t('workspace.buyer.quotes'), myQuotes.value.length, '/workspace/marketplace/my-quotes', quotesWithOffers.value ? t('workspace.buyer.quotesAnswered', { n: quotesWithOffers.value }) : t('workspace.buyer.quotesSub'), quotesWithOffers.value > 0)
    ]
  }
  switch (kind.value) {
    case 'developer':
      return [developer.value ? propertiesTile() : null, developer.value ? purchaseTile() : null, developer.value ? tendersTile() : null, seller.value ? quotesTile() : null].filter(Boolean)
    case 'supplier':
      return [seller.value ? listingsTile() : null, seller.value ? quotesTile() : null, seller.value ? ordersTile() : null, bidder.value ? invitationsTile() : null].filter(Boolean)
    case 'builder':
      return [seller.value ? listingsTile() : null, seller.value ? quotesTile() : null, bidder.value ? invitationsTile() : null, projectsTile()].filter(Boolean)
    case 'bank':
      return [
        tile('creditProducts', 'credit_card', t('workspace.kpi.creditProducts'), bank.value.products, '/workspace/banking', t('workspace.kpi.creditProductsSub')),
        tile('financingOffers', 'local_offer', t('workspace.kpi.financingOffers'), bank.value.offers, '/workspace/banking', t('workspace.kpi.financingOffersSub')),
        tile('loanApplications', 'fact_check', t('workspace.kpi.loanApplications'), bank.value.loansPending, '/workspace/banking/loan-applications', bank.value.loansPending ? t('workspace.kpi.loanApplicationsSub') : t('workspace.kpi.noneOpen'), bank.value.loansPending > 0)
      ]
    case 'insurance':
    case 'media':
    case 'other':
      return [seller.value ? listingsTile() : null, seller.value ? quotesTile() : null, bidder.value ? invitationsTile() : null].filter(Boolean)
    default:
      return [seller.value ? listingsTile() : null, seller.value ? quotesTile() : null, seller.value ? ordersTile() : null, bidder.value ? invitationsTile() : null].filter(Boolean)
  }
})

const badges = computed(() => ({ quotes: openQuotes.value || undefined, orders: ordersToAct.value || undefined, bids: openInvitations.value.length || undefined, purchaseOrdersReceived: purchaseOrdersPending.value || undefined, loanApplications: bank.value.loansPending || undefined, materialOrders: materialOrdersPending.value || undefined }))

const attention = computed(() => {
  const list = []
  // A buyer's next steps on its property orders: pay the deposit, sign what is waiting.
  for (const o of myPurchases.value.filter((x) => OPEN_PURCHASE.includes(x.status))) {
    const title = o.property?.title || o.orderNumber
    if (o.deposit && ['DUE', 'FAILED'].includes(o.deposit.status)) list.push({ key: `deposit-${o.id}`, icon: 'payments', tone: 'warn', label: t('workspace.buyer.payDeposit', { title }), to: `/workspace/purchases/${o.id}` })
    else if (o.pendingSignatures > 0) list.push({ key: `sign-${o.id}`, icon: 'draw', tone: 'warn', label: t('workspace.buyer.sign', { title }), to: `/workspace/purchases/${o.id}` })
  }
  if (quotesWithOffers.value) list.push({ key: 'my-quotes', icon: 'forum', tone: '', label: t('workspace.buyer.quotesAnswered', { n: quotesWithOffers.value }), to: '/workspace/marketplace/my-quotes' })
  if (org.value && org.value.status !== 'APPROVED') list.push({ key: 'org-review', icon: 'hourglass_top', tone: 'warn', label: t('workspace.att.orgReview'), to: '/workspace/company' })
  if (org.value && !org.value.logoUrl) list.push({ key: 'logo', icon: 'image', tone: '', label: t('workspace.att.logo'), to: '/workspace/company' })
  if (org.value && !org.value.description) list.push({ key: 'description', icon: 'edit_note', tone: '', label: t('workspace.att.description'), to: '/workspace/company' })
  if (purchaseOrdersPending.value) list.push({ key: 'purchase', icon: 'receipt_long', tone: 'warn', label: t('workspace.att.purchase', { n: purchaseOrdersPending.value }), to: '/workspace/properties/purchase-orders' })
  if (openQuotes.value) list.push({ key: 'quotes', icon: 'request_quote', tone: 'warn', label: t('workspace.att.quotes', { n: openQuotes.value }), to: '/workspace/marketplace/quotes' })
  if (stats.value?.placed) list.push({ key: 'placed', icon: 'inventory', tone: 'warn', label: t('workspace.att.placed', { n: stats.value.placed }), to: '/workspace/marketplace/orders' })
  if (stats.value?.paid) list.push({ key: 'paid', icon: 'local_shipping', tone: 'warn', label: t('workspace.att.paid', { n: stats.value.paid }), to: '/workspace/marketplace/orders' })
  if (materialOrdersPending.value) list.push({ key: 'material', icon: 'move_to_inbox', tone: 'warn', label: t('workspace.att.material', { n: materialOrdersPending.value }), to: '/workspace/construction/orders' })
  if (bank.value.loansPending) list.push({ key: 'loans', icon: 'fact_check', tone: 'warn', label: t('workspace.att.loans', { n: bank.value.loansPending }), to: '/workspace/banking/loan-applications' })
  if (pendingReview.value) list.push({ key: 'review', icon: 'fact_check', tone: '', label: t('workspace.att.review', { n: pendingReview.value }), to: '/workspace/marketplace/listings' })
  for (const i of openInvitations.value.filter((x) => daysLeft(x.submissionDeadline) <= 7).slice(0, 3)) {
    list.push({ key: `inv-${i.id}`, icon: 'gavel', tone: 'warn', label: t('workspace.att.closing', { title: i.title, n: Math.max(0, Math.ceil(daysLeft(i.submissionDeadline))) }), to: `/workspace/tenders/${i.reference}` })
  }
  if (kind.value === 'developer' && developer.value && !properties.value) list.push({ key: 'first-property', icon: 'add_home_work', tone: '', label: t('workspace.att.firstProperty'), to: '/workspace/properties/new' })
  if (seller.value && kind.value !== 'developer' && !listings.value.length) list.push({ key: 'first-listing', icon: 'add_circle', tone: '', label: t('workspace.att.firstListing'), to: '/workspace/marketplace/listings/new' })
  if (kind.value === 'bank' && !bank.value.products) list.push({ key: 'first-product', icon: 'credit_card', tone: '', label: t('workspace.att.firstProduct'), to: '/workspace/banking' })
  return list
})

const quickActions = computed(() => {
  if (personal.value) {
    return [
      { key: 'browse-properties', icon: 'home_work', label: t('workspace.buyer.browseProperties'), to: '/marketplace/properties', primary: true },
      { key: 'browse-market', icon: 'storefront', label: t('workspace.buyer.browseMarketplace'), to: '/marketplace', primary: false },
      { key: 'my-profile', icon: 'person', label: t('common.profile'), to: '/workspace/profile', primary: false }
    ]
  }
  const list = []
  if (kind.value === 'developer' && developer.value) list.push({ key: 'submit-property', icon: 'add_home_work', label: t('nav.submitProperty'), to: '/workspace/properties/new', primary: true })
  if (developer.value) list.push({ key: 'new-tender', icon: 'gavel', label: t('tender.postTender'), to: '/workspace/my-tenders/new', primary: kind.value !== 'developer' })
  if (seller.value) list.push({ key: 'new-listing', icon: 'add', label: t('seller.newListing'), to: '/workspace/marketplace/listings/new', primary: kind.value !== 'developer' && !developer.value })
  if (bidder.value) list.push({ key: 'find-tenders', icon: 'search', label: t('workspace.findTenders'), to: '/marketplace/tenders', primary: false })
  if (kind.value === 'developer' || kind.value === 'builder') list.push({ key: 'projects', icon: 'foundation', label: t('construction.projects'), to: '/workspace/construction/projects', primary: false })
  if (kind.value === 'bank') list.push({ key: 'banking', icon: 'account_balance', label: t('nav.banking'), to: '/workspace/banking', primary: true })
  list.push({ key: 'profile', icon: 'badge', label: t('workspace.companyProfile'), to: '/workspace/company', primary: false })
  return list
})

const activity = computed(() => {
  const list = []
  for (const o of myPurchases.value) list.push({ key: `mp-${o.id}`, icon: 'receipt_long', at: o.createdAt, label: t('workspace.buyer.actPurchase', { title: o.property?.title || o.orderNumber }), meta: o.orderNumber || '', to: `/workspace/purchases/${o.id}` })
  for (const o of myOrders.value) list.push({ key: `mo-${o.id}`, icon: 'shopping_bag', at: o.createdAt, label: t('workspace.buyer.actOrder', { code: o.orderNumber || '' }), meta: o.seller?.name || '', to: `/workspace/marketplace/my-orders/${o.id}` })
  for (const q of quotes.value) list.push({ key: `q-${q.id}`, icon: 'request_quote', at: q.createdAt, label: t('workspace.act.quote', { listing: q.listing?.title || '' }), meta: `${q.buyer?.name || ''} · ${t(`quotes.status.${q.status}`)}`, to: `/workspace/marketplace/quotes?open=${q.id}` })
  for (const o of orders.value) list.push({ key: `o-${o.id}`, icon: 'shopping_bag', at: o.createdAt, label: t('workspace.act.order', { code: o.orderNumber || '' }), meta: `${o.buyer?.name || ''} · ${t(`orders.status.${o.status}`)}`, to: `/workspace/marketplace/orders/${o.id}` })
  for (const b of bids.value) list.push({ key: `b-${b.id}`, icon: 'gavel', at: b.submittedAt || b.updatedAt, label: t('workspace.act.bid', { title: b.tenderTitle }), meta: t(`tender.bidStatus.${b.status}`), to: `/workspace/bids/${b.tenderId}` })
  for (const x of myTenders.value) list.push({ key: `t-${x.id}`, icon: 'campaign', at: x.publishedAt || x.updatedAt || x.createdAt, label: t('workspace.act.tender', { title: x.title }), meta: `${t(`tender.status.${x.status}`)} · ${t('tender.bidCount', { n: x.bidCount || 0 })}`, to: `/workspace/my-tenders/${x.id}` })
  return list.filter((e) => e.at).sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 6)
})

function daysLeft(iso) {
  if (!iso) return Infinity
  return (new Date(iso).getTime() - Date.now()) / 86400000
}
function relative(iso) {
  const d = (Date.now() - new Date(iso).getTime()) / 60000
  if (d < 60) return t('workspace.ago.minutes', { n: Math.max(1, Math.round(d)) })
  if (d < 60 * 24) return t('workspace.ago.hours', { n: Math.round(d / 60) })
  return t('workspace.ago.days', { n: Math.round(d / 1440) })
}
function localized(p) {
  return `${locale.value === 'am' ? '/am' : ''}${p}`
}
const quiet = (p, fallback) => p.catch(() => fallback)
const count = (res) => (Array.isArray(res) ? res.length : Number(res?.totalElements ?? res?.content?.length ?? 0))

onMounted(async () => {
  loading.value = true
  await store.load()
  const jobs = []
  if (personal.value) {
    jobs.push(quiet(orderApi.mine(), []).then((r) => (myOrders.value = r || [])))
    jobs.push(quiet(orderApi.myQuotes(), []).then((r) => (myQuotes.value = r || [])))
    if (auth.hasRole('BUYER')) jobs.push(quiet(purchaseApi.mine({ page: 0, size: 50 }), null).then((r) => (myPurchases.value = r?.content || [])))
  }
  if (seller.value) {
    jobs.push(quiet(sellerApi.listings(), []).then((r) => (listings.value = r)))
    jobs.push(quiet(sellerOrderApi.quotes(), []).then((r) => (quotes.value = r)))
    jobs.push(quiet(sellerOrderApi.orders(), []).then((r) => (orders.value = r)))
    jobs.push(quiet(sellerOrderApi.stats(), null).then((r) => (stats.value = r)))
  }
  if (bidder.value) {
    jobs.push(quiet(bidApi.invitations(), []).then((r) => (invitations.value = r)))
    jobs.push(quiet(bidApi.mine(), []).then((r) => (bids.value = r)))
  }
  if (developer.value) {
    jobs.push(quiet(developerTenderApi.mine(), []).then((r) => (myTenders.value = r)))
    jobs.push(quiet(api.get('/properties/my-organization').then((r) => r.data), []).then((r) => (properties.value = count(r))))
    jobs.push(quiet(api.get('/purchase-orders/received', { params: { status: 'PENDING_SELLER_REVIEW', page: 0, size: 1 } }).then((r) => r.data), null).then((r) => (purchaseOrdersPending.value = count(r))))
  }
  if (kind.value === 'developer' || kind.value === 'builder') {
    jobs.push(quiet(api.get('/construction-projects', { params: { page: 0, size: 1 } }).then((r) => r.data), null).then((r) => (projects.value = count(r))))
  }
  if (kind.value === 'supplier' && auth.hasRole('SUPPLIER')) {
    jobs.push(quiet(api.get('/material-orders', { params: { status: 'PENDING', page: 0, size: 1 } }).then((r) => r.data), null).then((r) => (materialOrdersPending.value = count(r))))
  }
  if (banker.value) {
    jobs.push(
      quiet(api.get('/organizations/my-bank').then((r) => r.data), null).then(async (b) => {
        if (!b?.id) return
        const [products, offers] = await Promise.all([quiet(api.get(`/banks/${b.id}/credit-products`).then((r) => r.data), []), quiet(api.get(`/banks/${b.id}/financing-offers`).then((r) => r.data), [])])
        bank.value = { ...bank.value, products: count(products), offers: count(offers) }
      })
    )
    jobs.push(quiet(api.get('/loan-applications/my-bank-applications').then((r) => r.data), []).then((r) => { const rows = Array.isArray(r) ? r : r?.content || []; bank.value = { ...bank.value, loansPending: rows.filter((l) => !['APPROVED', 'REJECTED', 'DISBURSED', 'CANCELLED', 'WITHDRAWN'].includes(String(l.status))).length } }))
  }
  await Promise.all(jobs)
  loading.value = false
})
</script>
