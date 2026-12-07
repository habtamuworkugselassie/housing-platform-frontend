<template>
  <WorkspaceLayout active="overview" :badges="badges">
    <!-- Company header -->
    <section class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6" data-testid="company-header">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex min-w-0 items-center gap-4">
          <div class="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
            <img v-if="org?.logoUrl" :src="mediaUrl(org.logoUrl)" :alt="org.name" class="h-full w-full object-contain" />
            <span v-else class="material-icons text-3xl text-gray-300" aria-hidden="true">storefront</span>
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
          </div>
        </div>
        <div v-if="org" class="flex flex-wrap gap-2">
          <router-link :to="localized(`/organizations/${org.id}`)" class="btn btn-outline"><span class="material-icons" aria-hidden="true">open_in_new</span>{{ $t('exhibitor.viewPublic') }}</router-link>
          <router-link :to="localized('/exhibitor')" class="btn btn-secondary"><span class="material-icons" aria-hidden="true">badge</span>{{ $t('workspace.companyProfile') }}</router-link>
        </div>
      </div>
    </section>

    <!-- No organization -->
    <section v-if="!org && !loading" class="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center" data-testid="no-org">
      <p class="font-semibold">{{ $t('workspace.emptyTitle') }}</p>
      <p class="mt-1 text-sm text-gray-500">{{ $t('workspace.emptyText') }}</p>
      <div class="mt-4 flex flex-wrap justify-center gap-2">
        <router-link :to="localized('/register-company')" class="btn btn-primary"><span class="material-icons" aria-hidden="true">add_business</span>{{ $t('directory.listYourCompany') }}</router-link>
        <router-link :to="localized('/dashboard')" class="btn btn-outline">{{ $t('nav.dashboard') }}</router-link>
      </div>
    </section>

    <template v-else>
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
                <span class="material-icons !text-[18px] text-gray-400" aria-hidden="true">chevron_right</span>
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
              <span class="material-icons !text-[20px] text-gray-400" aria-hidden="true">{{ e.icon }}</span>
              <span class="min-w-0 flex-1">
                <span class="block truncate text-sm font-medium">{{ e.label }}</span>
                <span class="block text-xs text-gray-500">{{ e.meta }}</span>
              </span>
              <time class="shrink-0 text-xs text-gray-400" :datetime="e.at">{{ relative(e.at) }}</time>
            </router-link>
          </li>
        </ul>
      </section>

      <!-- Everything you can do -->
      <section v-for="g in groups" :key="g.key" data-testid="workspace-group">
        <h2 class="text-base font-bold text-gray-700">{{ g.label }}</h2>
        <div class="mt-2 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <router-link v-for="i in g.items.filter((x) => x.key !== 'exhibitor')" :key="i.key" :to="localized(i.to)" class="hover-lift flex items-center gap-3 rounded-2xl border border-gray-200 bg-white p-4 hover:border-primary-300" :data-testid="`ws-${i.key}`">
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
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/features/auth'
import { mediaUrl } from '@/shared/api/client'
import { VerifiedBadge } from '@/shared/components'
import { useDynamicSeo } from '@/shared/composables/useDynamicSeo'
import { exhibitorApi } from '@/features/exhibitor/api/exhibitor.api'
import { sellerApi, sellerOrderApi } from '@/features/market/api/market.api'
import { bidApi, developerTenderApi } from '@/features/market/api/tender.api'
import WorkspaceLayout from '../components/WorkspaceLayout.vue'
import { workspaceGroups } from '../workspaceSections'

const { t, locale } = useI18n()
const route = useRoute()
const auth = useAuthStore()
useDynamicSeo(computed(() => ({ title: `${t('workspace.title')} - Ethio Build Connect`, description: t('workspace.subtitle'), pagePath: route.path })))

const groups = computed(() => workspaceGroups(auth, t))
const seller = computed(() => auth.hasRole('SUPPLIER') || auth.hasRole('REALTOR'))
const developer = computed(() => auth.hasRole('REALTOR'))
const bidder = computed(() => Boolean(auth.user?.organizationId) && !auth.hasRole('BANKER') && !auth.isAdmin)

const loading = ref(true)
const org = ref(null)
const listings = ref([])
const quotes = ref([])
const orders = ref([])
const stats = ref(null)
const invitations = ref([])
const bids = ref([])
const myTenders = ref([])

const orgTypeLabel = computed(() => (org.value?.type ? t(`tender.orgType.${org.value.type}`) : ''))

const published = computed(() => listings.value.filter((l) => l.status === 'PUBLISHED').length)
const pendingReview = computed(() => listings.value.filter((l) => l.status === 'PENDING_REVIEW').length)
const openQuotes = computed(() => quotes.value.filter((q) => q.status === 'OPEN').length)
const ordersToAct = computed(() => (stats.value ? (stats.value.placed || 0) + (stats.value.paid || 0) : orders.value.filter((o) => o.status === 'PLACED' || o.status === 'PAID').length))
const openInvitations = computed(() => invitations.value.filter((i) => i.status === 'OPEN'))
const submittedBids = computed(() => bids.value.filter((b) => b.status === 'SUBMITTED' || b.status === 'SHORTLISTED').length)
const openTenders = computed(() => myTenders.value.filter((x) => x.status === 'OPEN' || x.status === 'UNDER_EVALUATION').length)

const kpis = computed(() => {
  const list = []
  if (seller.value) {
    list.push({ key: 'listings', icon: 'sell', label: t('workspace.kpi.listings'), value: published.value, to: '/seller/listings', sub: pendingReview.value ? t('workspace.kpi.pendingReview', { n: pendingReview.value }) : t('workspace.kpi.live'), subTone: pendingReview.value ? 'warn' : '' })
    list.push({ key: 'quotes', icon: 'request_quote', label: t('workspace.kpi.quotes'), value: openQuotes.value, to: '/seller/quotes', sub: openQuotes.value ? t('workspace.kpi.awaitingReply') : t('workspace.kpi.noneOpen'), subTone: openQuotes.value ? 'warn' : '' })
    list.push({ key: 'orders', icon: 'shopping_bag', label: t('workspace.kpi.orders'), value: ordersToAct.value, to: '/seller/orders', sub: stats.value ? t('workspace.kpi.ordersSub', { d: stats.value.dispatched || 0 }) : '', subTone: ordersToAct.value ? 'warn' : '' })
  }
  if (developer.value) {
    list.push({ key: 'tenders', icon: 'gavel', label: t('workspace.kpi.myTenders'), value: openTenders.value, to: '/developer/tenders', sub: t('workspace.kpi.tendersSub', { n: myTenders.value.length }), subTone: '' })
  }
  if (bidder.value) {
    list.push({ key: 'invitations', icon: 'mark_email_unread', label: t('workspace.kpi.invitations'), value: openInvitations.value.length, to: '/bids', sub: submittedBids.value ? t('workspace.kpi.bidsSub', { n: submittedBids.value }) : t('workspace.kpi.noBids'), subTone: '' })
  }
  return list.slice(0, 4)
})

const badges = computed(() => ({ quotes: openQuotes.value || undefined, sellerOrders: ordersToAct.value || undefined, bids: openInvitations.value.length || undefined }))

const attention = computed(() => {
  const list = []
  if (org.value && org.value.status !== 'APPROVED') list.push({ key: 'org-review', icon: 'hourglass_top', tone: 'warn', label: t('workspace.att.orgReview'), to: '/exhibitor' })
  if (org.value && !org.value.logoUrl) list.push({ key: 'logo', icon: 'image', tone: '', label: t('workspace.att.logo'), to: '/exhibitor' })
  if (org.value && !org.value.description) list.push({ key: 'description', icon: 'edit_note', tone: '', label: t('workspace.att.description'), to: '/exhibitor' })
  if (openQuotes.value) list.push({ key: 'quotes', icon: 'request_quote', tone: 'warn', label: t('workspace.att.quotes', { n: openQuotes.value }), to: '/seller/quotes' })
  if (stats.value?.placed) list.push({ key: 'placed', icon: 'inventory', tone: 'warn', label: t('workspace.att.placed', { n: stats.value.placed }), to: '/seller/orders' })
  if (stats.value?.paid) list.push({ key: 'paid', icon: 'local_shipping', tone: 'warn', label: t('workspace.att.paid', { n: stats.value.paid }), to: '/seller/orders' })
  if (pendingReview.value) list.push({ key: 'review', icon: 'fact_check', tone: '', label: t('workspace.att.review', { n: pendingReview.value }), to: '/seller/listings' })
  for (const i of openInvitations.value.filter((x) => daysLeft(x.submissionDeadline) <= 7).slice(0, 3)) {
    list.push({ key: `inv-${i.id}`, icon: 'gavel', tone: 'warn', label: t('workspace.att.closing', { title: i.title, n: Math.max(0, Math.ceil(daysLeft(i.submissionDeadline))) }), to: `/marketplace/tenders/${i.reference}` })
  }
  if (seller.value && !listings.value.length) list.push({ key: 'first-listing', icon: 'add_circle', tone: '', label: t('workspace.att.firstListing'), to: '/seller/listings/new' })
  return list
})

const quickActions = computed(() => {
  const list = []
  if (seller.value) list.push({ key: 'new-listing', icon: 'add', label: t('seller.newListing'), to: '/seller/listings/new', primary: true })
  if (developer.value) list.push({ key: 'new-tender', icon: 'gavel', label: t('tender.postTender'), to: '/developer/tenders/new', primary: !seller.value })
  if (bidder.value) list.push({ key: 'find-tenders', icon: 'search', label: t('workspace.findTenders'), to: '/marketplace/tenders', primary: false })
  if (developer.value) list.push({ key: 'projects', icon: 'foundation', label: t('construction.projects'), to: '/construction/projects', primary: false })
  list.push({ key: 'profile', icon: 'badge', label: t('workspace.companyProfile'), to: '/exhibitor', primary: false })
  return list
})

const activity = computed(() => {
  const list = []
  for (const q of quotes.value) list.push({ key: `q-${q.id}`, icon: 'request_quote', at: q.createdAt, label: t('workspace.act.quote', { listing: q.listing?.title || '' }), meta: `${q.buyer?.name || ''} · ${t(`quotes.status.${q.status}`)}`, to: `/seller/quotes?open=${q.id}` })
  for (const o of orders.value) list.push({ key: `o-${o.id}`, icon: 'shopping_bag', at: o.createdAt, label: t('workspace.act.order', { code: o.orderNumber || '' }), meta: `${o.buyer?.name || ''} · ${t(`orders.status.${o.status}`)}`, to: `/seller/orders/${o.id}` })
  for (const b of bids.value) list.push({ key: `b-${b.id}`, icon: 'gavel', at: b.submittedAt || b.updatedAt, label: t('workspace.act.bid', { title: b.tenderTitle }), meta: t(`tender.bidStatus.${b.status}`), to: `/bids/${b.tenderId}` })
  for (const x of myTenders.value) list.push({ key: `t-${x.id}`, icon: 'campaign', at: x.publishedAt || x.updatedAt || x.createdAt, label: t('workspace.act.tender', { title: x.title }), meta: `${t(`tender.status.${x.status}`)} · ${t('tender.bidCount', { n: x.bidCount || 0 })}`, to: `/developer/tenders/${x.id}` })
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

onMounted(async () => {
  loading.value = true
  const jobs = [quiet(exhibitorApi.myOrganization(), null).then((o) => (org.value = o))]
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
  if (developer.value) jobs.push(quiet(developerTenderApi.mine(), []).then((r) => (myTenders.value = r)))
  await Promise.all(jobs)
  loading.value = false
})
</script>
