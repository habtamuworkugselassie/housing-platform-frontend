<template>
  <AdminLayout>
    <div class="space-y-6">
      <ExpoWorkspaceBar current="/admin/exhibition-interests" />
      <p v-if="notice" class="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700" data-testid="lead-notice">{{ notice }}</p>
      <div>
        <h1 class="text-2xl sm:text-3xl font-bold text-admin-fg">{{ $t('admin.nav.leads') }}</h1>
        <p class="mt-2 text-sm text-admin-subtle">{{ $t('admin.exhibitionInterests.subtitleUnified') }}</p>
        <div
          v-if="!loading && !error"
          class="mt-4 rounded-lg border border-admin-line/10 bg-admin-sunken/60 px-4 py-3 text-sm"
        >
          <p class="text-admin-fg font-medium">
            {{ $t('admin.exhibitionInterests.pendingSponsorshipCount', { count: sponsorshipApps.length }) }}
          </p>
          <p class="mt-1 text-admin-subtle">{{ $t('admin.exhibitionInterests.howToSeeVerification') }}</p>
        </div>
      </div>

      <p v-if="actionError" class="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert" data-testid="action-error">{{ actionError }}</p>
      <p v-if="!loading && error" class="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{{ error }}</p>
      <AdminDataTable
        :columns="columns"
        :rows="tableRows"
        :loading="loading"
        :empty-text="$t('admin.exhibitionInterests.empty')"
        :row-id="(r) => r.rowKey"
        :row-test-id="(r) => (r.kind === 'lead' ? `lead-${r.id}` : `app-${r.id}`)"
        :row-class="(r) => (r.kind === 'app' ? 'bg-admin-sunken/40' : '')"
        :page="page"
        :total-pages="totalPages"
        min-width="72rem"
        @page="goTo"
        :searchable="false"
      >
        <template #toolbar><AdminFilterBar v-model="leadFilters" :fields="filterFields" @apply="applyFilters" /></template>
        <template #cell-createdAt="{ row }">{{ formatDate(row.createdAt) }}</template>
        <template #cell-contact="{ row }">
          <template v-if="row.kind === 'lead'">
            <div class="text-admin-fg font-medium">{{ row.email }}</div>
            <div v-if="row.phoneNumber" class="text-admin-subtle text-xs mt-0.5">{{ row.phoneNumber }}</div>
            <div v-if="row.company" class="text-admin-faint text-xs mt-0.5">{{ row.company }}</div>
          </template>
          <template v-else>
            <span class="text-amber-700 font-medium text-xs">{{ $t('admin.exhibitionInterests.rowMarketplaceOnly') }}</span>
            <span class="block mt-1 text-xs text-admin-faint">{{ $t('admin.exhibitionInterests.rowMarketplaceOnlyHint') }}</span>
          </template>
        </template>
        <template #cell-interest="{ row }">
          <template v-if="row.kind === 'lead'">
            <div class="capitalize">{{ row.interestType }}</div>
            <div v-if="row.interestType === 'partner'" class="mt-1 text-xs text-admin-subtle">
            <div>{{ formatEnum(row.partnerRole) }}</div>
            <div>{{ formatEnum(row.visibilityScope) }} · {{ formatEnum(row.contributionMode) }}</div>
            </div>
          </template>
          <span v-else>—</span>
        </template>
        <template #cell-package="{ row }">
          <template v-if="row.kind === 'lead'">
            {{ row.sponsorshipPackageName || '—' }}
          </template>
          <span v-else>{{ row.sponsorshipName || '—' }}</span>
        </template>
        <template #cell-reservations="{ row }">
          <template v-if="row.kind === 'lead'">
            <template v-if="row.reservations && row.reservations.length">
            <router-link v-for="r in row.reservations" :key="r.id" :to="{ path: '/admin/sponsorship-reservations', query: { q: r.reference } }" class="mb-1 block">
            <span class="font-mono text-xs font-semibold text-admin-fg">{{ r.reference }}</span>
            <span class="ml-1 inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold" :class="reservationCls(r.status)">{{ $t(`admin.reservations.status.${r.status}`) }}</span>
            </router-link>
            </template>
            <template v-else-if="row.interestType !== 'visitor'">
            <span class="block text-xs text-admin-faint">{{ $t('admin.exhibitionInterests.noReservation') }}</span>
            <button type="button" class="mt-1 text-xs font-semibold text-admin-nav hover:underline" :disabled="invitingId === row.id" :data-testid="`invite-${row.id}`" @click="inviteToReserve(row)">{{ row.reserveInvitedAt ? $t('admin.exhibitionInterests.inviteAgain') : $t('admin.exhibitionInterests.inviteToReserve') }}</button>
            <span v-if="row.reserveInvitedAt" class="block text-[10px] text-admin-subtle">{{ $t('admin.exhibitionInterests.invitedAt', { d: formatDate(row.reserveInvitedAt) }) }}<span v-if="row.nudgeCount"> · {{ $t('admin.exhibitionInterests.nudged', { n: row.nudgeCount }) }}</span></span>
            </template>
            <span v-else class="text-xs text-admin-faint">—</span>
          </template>
          <span v-else class="text-xs text-admin-faint">—</span>
        </template>
        <template #cell-organization="{ row }">
          <template v-if="row.kind === 'lead'">
            <div class="text-admin-fg">{{ row.organizationName || '—' }}</div>
            <div class="text-xs text-admin-faint mt-0.5">
            <span v-if="row.organizationType">{{ row.organizationType }}</span>
            <span v-if="row.organizationType && row.organizationStatus"> · </span>
            <span v-if="row.organizationStatus" class="text-admin-subtle">{{ row.organizationStatus }}</span>
            </div>
          </template>
          <template v-else>
            <div class="text-admin-fg font-medium">{{ row.organizationName }}</div>
            <div v-if="row.organizationStatus" class="text-xs text-amber-200/90 mt-0.5">{{ row.organizationStatus }}</div>
          </template>
        </template>
        <template #cell-message="{ row }">
          <template v-if="row.kind === 'lead'">
            <span class="line-clamp-2" :title="row.message || ''">{{ row.message || '—' }}</span>
          </template>
          <span v-else class="text-admin-faint">—</span>
        </template>
        <template #cell-sponsorshipStatus="{ row }">
          <template v-if="row.kind === 'lead'">
            <SponsorshipReviewCells
            v-if="sponsorshipAppForOrg(row.organizationId)"
            :app="sponsorshipAppForOrg(row.organizationId)"
            />
            <div
            v-else-if="showExhibitionPendingOrgReview(row)"
            class="flex flex-wrap gap-1 text-xs"
            >
            <span
            v-if="row.contactVerifiedAt"
            class="inline-flex px-2 py-0.5 rounded bg-green-500/30 text-admin-ok"
            >
            {{ $t('admin.exhibitionInterests.badgeContactVerified') }}
            </span>
            <span
            v-else
            class="inline-flex px-2 py-0.5 rounded bg-amber-500/30 text-amber-200"
            >
            {{ $t('admin.exhibitionInterests.badgeContactPending') }}
            </span>
            <span
            class="inline-flex px-2 py-0.5 rounded bg-admin-raised text-admin-muted font-mono text-[10px] uppercase tracking-wide"
            >
            {{ row.organizationStatus }}
            </span>
            </div>
            <span v-else class="text-admin-faint text-xs leading-snug">{{ $t('admin.exhibitionInterests.cellNoPendingSponsorship') }}</span>
          </template>
          <template v-else>
            <SponsorshipReviewCells :app="row" />
          </template>
        </template>
        <template #cell-contactToVerify="{ row }">
          <template v-if="row.kind === 'lead'">
            <SponsorshipContactCell
            v-if="sponsorshipAppForOrg(row.organizationId)"
            :app="sponsorshipAppForOrg(row.organizationId)"
            />
            <div v-else-if="showExhibitionPendingOrgReview(row)" class="text-xs text-admin-muted space-y-1">
            <p class="text-admin-fg">{{ row.email }}</p>
            <p v-if="row.phoneNumber" class="text-admin-faint">{{ row.phoneNumber }}</p>
            <p class="text-admin-faint leading-snug">{{ $t('admin.exhibitionInterests.exhibitionLeadVerifyContactHint') }}</p>
            </div>
            <span v-else class="text-admin-faint text-xs">{{ $t('admin.exhibitionInterests.cellNoPendingSponsorship') }}</span>
          </template>
          <template v-else>
            <SponsorshipContactCell :app="row" />
          </template>
        </template>
        <template #cell-actions="{ row }">
          <template v-if="row.kind === 'lead'">
            <div class="flex flex-col items-end gap-2">
            <router-link
            v-if="row.organizationId"
            :to="companyPath(row.organizationId)"
            class="text-admin-fg hover:text-primary-400 text-xs underline-offset-2 hover:underline"
            >
            {{ $t('admin.exhibitionInterests.viewOrg') }}
            </router-link>
            <SponsorshipActionButtons
            v-if="sponsorshipAppForOrg(row.organizationId)"
            :app="sponsorshipAppForOrg(row.organizationId)"
            @verify-org="verifyOrgApp"
            @verify-user="verifyUserApp"
            @approve="approveSponsorshipApp"
            @reject="openRejectSponsorship"
            @cancel="cancelPendingSponsorshipApp"
            />
            <template v-else-if="showExhibitionPendingOrgReview(row)">
            <button
            type="button"
            :disabled="exhibitionVerifyDisabled(row) || exhibitionBusyKey === rowKey(row)"
            class="px-3 py-1.5 text-xs font-medium rounded-lg border border-admin-line/20 bg-admin-accent text-admin-accent-fg hover:bg-admin-accent-hover disabled:opacity-50 disabled:pointer-events-none transition-colors"
            @click="openVerifyExhibitionContact(row)"
            >
            {{ $t('admin.exhibitionInterests.verifyRegistrantContact') }}
            </button>
            <button
            type="button"
            :disabled="!row.contactVerifiedAt || exhibitionBusyKey === rowKey(row)"
            class="px-3 py-1.5 text-xs font-medium rounded-lg border border-admin-line/20 bg-admin-field/5 text-admin-fg hover:bg-admin-accent-hover/20 hover:border-primary-400 disabled:opacity-50 disabled:pointer-events-none transition-colors"
            @click="approveExhibitionOrg(row)"
            >
            {{ $t('admin.exhibitionInterests.verifyApproveOrganization') }}
            </button>
            <button
            type="button"
            :disabled="exhibitionBusyKey === rowKey(row)"
            class="px-3 py-1.5 text-xs font-medium rounded-lg border border-red-400/40 text-admin-danger hover:bg-red-500/10 disabled:opacity-50 disabled:pointer-events-none transition-colors"
            @click="openRejectExhibitionOrg(row)"
            >
            {{ $t('admin.exhibitionInterests.rejectOrganization') }}
            </button>
            </template>
            </div>
          </template>
          <template v-else>
            <div class="flex flex-col items-end gap-2">
            <router-link
            v-if="row.organizationId"
            :to="companyPath(row.organizationId)"
            class="text-admin-fg hover:text-primary-400 text-xs underline-offset-2 hover:underline"
            >
            {{ $t('admin.exhibitionInterests.viewOrg') }}
            </router-link>
            <SponsorshipActionButtons
            :app="row"
            @verify-org="verifyOrgApp"
            @verify-user="verifyUserApp"
            @approve="approveSponsorshipApp"
            @reject="openRejectSponsorship"
            @cancel="cancelPendingSponsorshipApp"
            />
            </div>
          </template>
        </template>
      </AdminDataTable>
    </div>

    <ProvisionPrimaryUserModal
      v-model="showProvisionModal"
      :email="provisionEmail"
      :title="$t('admin.exhibitionInterests.verifyContactDialogTitle')"
      :confirm-label="$t('admin.exhibitionInterests.verifyRegistrantContact')"
      :busy="!!exhibitionBusyKey"
      :initial-names="provisionInitialNames"
      :error="provisionError"
      @confirm="onProvisionPrimaryUserConfirm"
    />

    <!-- Reject organization (exhibition lead — PENDING_APPROVAL / SPONSORSHIP_PENDING without pending app row) -->
    <div
      v-if="showRejectExhibitionOrgDialog"
      class="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-admin-nav/70"
      @click.self="showRejectExhibitionOrgDialog = false"
    >
      <div class="bg-admin-surface border border-admin-line/10 rounded-lg max-w-md w-full p-6 shadow-xl">
        <h3 class="text-lg font-medium text-admin-fg mb-1">{{ $t('admin.exhibitionInterests.rejectExhibitionOrganization') }}</h3>
        <p class="text-sm text-admin-subtle mb-4">{{ $t('admin.exhibitionInterests.rejectExhibitionOrganizationHint') }}</p>
        <textarea
          v-model="rejectExhibitionOrgReason"
          rows="3"
          class="w-full border border-admin-line/20 bg-admin-field/5 text-admin-fg placeholder-admin-subtle rounded-md py-2 px-3 text-sm focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
          :placeholder="$t('admin.placeholderRejectionReason')"
        />
        <p v-if="rejectExhibitionOrgError" class="mt-3 text-sm text-red-500" role="alert" data-testid="reject-exhibition-org-error">{{ rejectExhibitionOrgError }}</p>
        <div class="mt-4 flex justify-end gap-2">
          <button
            type="button"
            class="px-4 py-2 text-sm rounded-md border border-admin-line/20 text-admin-muted hover:bg-admin-field/5"
            @click="showRejectExhibitionOrgDialog = false"
          >
            {{ $t('admin.cancel') }}
          </button>
          <button
            type="button"
            class="px-4 py-2 text-sm rounded-md bg-admin-accent text-admin-accent-fg hover:bg-admin-accent-hover"
            @click="confirmRejectExhibitionOrg"
          >
            {{ $t('admin.reject') }}
          </button>
        </div>
      </div>
    </div>

    <!-- Reject marketplace sponsorship -->
    <div
      v-if="showRejectSponsorshipDialog"
      class="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-admin-nav/70"
      @click.self="showRejectSponsorshipDialog = false"
    >
      <div class="bg-admin-surface border border-admin-line/10 rounded-lg max-w-md w-full p-6 shadow-xl">
        <h3 class="text-lg font-medium text-admin-fg mb-4">{{ $t('admin.rejectSponsorshipApplication') }}</h3>
        <textarea
          v-model="rejectSponsorshipReason"
          rows="3"
          class="w-full border border-admin-line/20 bg-admin-field/5 text-admin-fg placeholder-admin-subtle rounded-md py-2 px-3 text-sm focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
          :placeholder="$t('admin.placeholderRejectionReason')"
        />
        <p v-if="rejectSponsorshipError" class="mt-3 text-sm text-red-500" role="alert" data-testid="reject-sponsorship-error">{{ rejectSponsorshipError }}</p>
        <div class="mt-4 flex justify-end gap-2">
          <button
            type="button"
            class="px-4 py-2 text-sm rounded-md border border-admin-line/20 text-admin-muted hover:bg-admin-field/5"
            @click="showRejectSponsorshipDialog = false"
          >
            {{ $t('admin.cancel') }}
          </button>
          <button
            type="button"
            class="px-4 py-2 text-sm rounded-md bg-admin-accent text-admin-accent-fg hover:bg-admin-accent-hover"
            @click="confirmRejectSponsorship"
          >
            {{ $t('admin.reject') }}
          </button>
        </div>
      </div>
    </div>
  </AdminLayout>
</template>

<script setup>
import { companyPath } from '@/shared/publicPaths'
import { ref, computed, onMounted } from 'vue'
import { tr } from '@/i18n/autoText'
import { useI18n } from 'vue-i18n'
import AdminLayout from '../components/AdminLayout.vue'
import AdminFilterBar from '../components/AdminFilterBar.vue'
import AdminDataTable from '@/shared/components/DataTable.vue'
import ExpoWorkspaceBar from '../components/ExpoWorkspaceBar.vue'
import { adminApi } from '../api/admin.api'
import { refreshAdminBadges } from '../composables/useAdmin'
import SponsorshipReviewCells from '../components/SponsorshipReviewCells.vue'
import SponsorshipContactCell from '../components/SponsorshipContactCell.vue'
import SponsorshipActionButtons from '../components/SponsorshipActionButtons.vue'
import ProvisionPrimaryUserModal from '../components/ProvisionPrimaryUserModal.vue'

const { t, locale } = useI18n()
const columns = computed(() => [
  { key: 'createdAt', label: t('admin.exhibitionInterests.colDate'), nowrap: true },
  { key: 'contact', label: t('admin.exhibitionInterests.colContact') },
  { key: 'interest', label: t('admin.exhibitionInterests.colInterest') },
  { key: 'package', label: t('admin.exhibitionInterests.colPackage') },
  { key: 'reservations', label: t('admin.exhibitionInterests.colReservations') },
  { key: 'organization', label: t('admin.exhibitionInterests.colOrganization') },
  { key: 'message', label: t('admin.exhibitionInterests.colMessage') },
  { key: 'sponsorshipStatus', label: t('admin.exhibitionInterests.colSponsorshipStatus') },
  { key: 'contactToVerify', label: t('admin.exhibitionInterests.colContactToVerify') },
  { key: 'actions', label: t('admin.exhibitionInterests.colActions'), align: 'right' }
])
/** Leads first, then marketplace-only pending applications (no lead for that organization). */
const tableRows = computed(() => [
  ...rows.value.map((r) => ({ ...r, kind: 'lead', rowKey: `ex-${r.id}` })),
  ...orphanSponsorshipApps.value.map((a) => ({ ...a, kind: 'app', rowKey: `mkt-${a.id}` }))
])
function goTo(p) {
  if (p < page.value) goPrev()
  else if (p > page.value) goNext()
}

const loading = ref(true)
const error = ref('')
const actionError = ref('')
const notice = ref('')
const rows = ref([])
const page = ref(0)
const pageSize = 20
const totalPages = ref(0)

const sponsorshipApps = ref([])
/** Org IDs that appear in at least one exhibition interest (snapshot, used for marketplace-only rows). */
const exhibitionOrgIdSet = ref(new Set())

const showRejectSponsorshipDialog = ref(false)
const rejectSponsorshipReason = ref('')
const selectedSponsorshipApp = ref(null)

const showRejectExhibitionOrgDialog = ref(false)
const rejectExhibitionOrgReason = ref('')
const selectedExhibitionRow = ref(null)
const showProvisionModal = ref(false)
/** Errors of actions taken inside a dialog, shown inside that dialog. */
const provisionError = ref('')
const rejectExhibitionOrgError = ref('')
const rejectSponsorshipError = ref('')
const provisionEmail = ref('')
const provisionInitialNames = ref({ firstName: '', lastName: '' })
/** { type: 'exhibition', row } | { type: 'sponsorship', app } */
const provisionContext = ref(null)
/** `ex:${id}` or `mkt:${appId}` while a mutation runs */
const exhibitionBusyKey = ref(null)

/** Normalize UUID strings so exhibition + sponsorship rows match reliably. */
function normalizeOrgId(id) {
  if (id == null || id === '') return null
  return String(id).trim().toLowerCase()
}

const pendingByOrgId = computed(() => {
  const m = new Map()
  for (const app of sponsorshipApps.value) {
    const k = normalizeOrgId(app.organizationId)
    if (k) {
      m.set(k, app)
    }
  }
  return m
})

/** Pending marketplace applications whose organization never registered via exhibition interest. */
const orphanSponsorshipApps = computed(() => {
  const set = exhibitionOrgIdSet.value
  return sponsorshipApps.value.filter((app) => {
    const k = normalizeOrgId(app.organizationId)
    return k && !set.has(k)
  })
})

function sponsorshipAppForOrg(orgId) {
  const k = normalizeOrgId(orgId)
  if (!k) return null
  return pendingByOrgId.value.get(k) ?? null
}

function rowKey(row) {
  return row?.id != null ? `ex:${row.id}` : ''
}

const EXHIBITION_LEAD_PENDING_ORG_STATUSES = ['PENDING_APPROVAL', 'SPONSORSHIP_PENDING']

/** Exhibition lead org still awaiting review; same actions as PENDING_APPROVAL when no pending marketplace app is loaded for this org. */
function showExhibitionPendingOrgReview(row) {
  if (!row?.organizationId) return false
  if (sponsorshipAppForOrg(row.organizationId)) return false
  const s = row.organizationStatus
  return typeof s === 'string' && EXHIBITION_LEAD_PENDING_ORG_STATUSES.includes(s)
}

function formatDate(iso) {
  if (!iso) return '—'
  try {
    const d = new Date(iso)
    return d.toLocaleString(locale.value || undefined, {
      dateStyle: 'medium',
      timeStyle: 'short'
    })
  } catch {
    return String(iso)
  }
}

const invitingId = ref('')
async function inviteToReserve(row) {
  invitingId.value = row.id
  try {
    const res = await adminApi.inviteLeadToReserve(row.id)
    Object.assign(row, res.data || {})
    notice.value = t('admin.exhibitionInterests.invited', { email: row.email })
  } catch (e) {
    error.value = e?.response?.data?.message || e?.message || ''
  } finally {
    invitingId.value = ''
  }
}
function reservationCls(s) {
  if (s === 'PAID') return 'bg-emerald-100 text-emerald-800'
  if (s === 'DEPOSIT_PAID' || s === 'SIGNED') return 'bg-blue-100 text-blue-800'
  if (s === 'CANCELLED') return 'bg-admin-sunken/60 text-admin-subtle'
  return 'bg-gold-400 text-primary-950'
}
function formatEnum(value) {
  if (!value) return '—'
  return String(value)
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

/** Load a large slice of exhibition interests to know which orgs have an exhibition row (for orphan detection). */
async function loadExhibitionOrgIdSnapshot() {
  const size = 500
  const res = await adminApi.getExhibitionInterests({
    page: 0,
    size,
    sort: 'createdAt,desc'
  })
  const data = res.data
  const ids = new Set()
  const addRows = (content) => {
    for (const row of content) {
      const k = normalizeOrgId(row.organizationId)
      if (k) {
        ids.add(k)
      }
    }
  }
  const content = Array.isArray(data?.content) ? data.content : []
  addRows(content)
  const total = typeof data?.totalElements === 'number' ? data.totalElements : content.length
  const totalPagesSnap = typeof data?.totalPages === 'number' ? data.totalPages : 1
  for (let p = 1; p < totalPagesSnap; p += 1) {
    const r = await adminApi.getExhibitionInterests({
      page: p,
      size,
      sort: 'createdAt,desc'
    })
    addRows(Array.isArray(r.data?.content) ? r.data.content : [])
    if (ids.size >= total) break
  }
  exhibitionOrgIdSet.value = ids
}

const leadFilters = ref({ q: '', type: '' })
const filterFields = computed(() => [
  { key: 'q', type: 'search', placeholder: t('admin.exhibitionInterests.search') },
  { key: 'type', type: 'select', label: t('admin.filters.type'), allLabel: t('admin.exhibitionInterests.allTypes'), options: ['exhibitor', 'partner', 'visitor'].map((v) => ({ value: v, label: t(`admin.exhibitionInterests.type.${v}`) })) }
])
function applyFilters() {
  page.value = 0
  load()
}
async function loadExhibitionPage() {
  const res = await adminApi.getExhibitionInterests({
    page: page.value,
    size: pageSize,
    sort: 'createdAt,desc',
    q: leadFilters.value.q || undefined,
    type: leadFilters.value.type || undefined
  })
  const data = res.data
  rows.value = Array.isArray(data?.content) ? data.content : []
  totalPages.value = typeof data?.totalPages === 'number' ? data.totalPages : 0
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    await loadExhibitionPage()
  } catch (e) {
    rows.value = []
    error.value = e?.response?.data?.message || e?.message || 'Failed to load'
  } finally {
    loading.value = false
  }
}

async function loadPendingSponsorship() {
  try {
    const data = await adminApi.getPendingSponsorshipApplications()
    sponsorshipApps.value = Array.isArray(data) ? data : []
  } catch {
    sponsorshipApps.value = []
  }
}

async function refreshAll() {
  loading.value = true
  error.value = ''
  try {
    await Promise.all([loadExhibitionPage(), loadPendingSponsorship(), loadExhibitionOrgIdSnapshot()])
  } catch (e) {
    error.value = e?.response?.data?.message || e?.message || 'Failed to load'
    rows.value = []
  } finally {
    loading.value = false
  }
}

function goPrev() {
  if (page.value <= 0) return
  page.value -= 1
  load()
}

function goNext() {
  if (page.value >= totalPages.value - 1) return
  page.value += 1
  load()
}

/** A failed action is said on the page, not only in the console. */
function showFailure(e) {
  actionError.value = e?.response?.data?.message || e?.message || tr('That did not work. Please try again.')
}

async function verifyOrgApp(id) {
  try {
    await adminApi.verifyOrganizationForSponsorshipApplication(id)
    await afterSponsorshipMutation()
  } catch (e) {
    showFailure(e)
  }
}

async function verifyUserApp(app) {
  if (!app?.id) return
  if (app.verificationUser?.id) {
    try {
      await adminApi.verifyUserForSponsorshipApplication(app.id)
      await afterSponsorshipMutation()
    } catch (e) {
      showFailure(e)
    }
    return
  }
  provisionContext.value = { type: 'sponsorship', app }
  provisionEmail.value = app.verificationUser?.email || ''
  provisionInitialNames.value = {
    firstName: defaultVerifyFirstName({ company: app.organizationName }),
    lastName: defaultVerifyLastName({ company: app.organizationName })
  }
  provisionError.value = ''
  showProvisionModal.value = true
}

async function approveSponsorshipApp(id) {
  try {
    await adminApi.approveSponsorshipApplication(id)
    await afterSponsorshipMutation()
  } catch (e) {
    showFailure(e)
  }
}

function openRejectSponsorship(app) {
  selectedSponsorshipApp.value = app
  rejectSponsorshipReason.value = ''
  rejectSponsorshipError.value = ''
  showRejectSponsorshipDialog.value = true
}

async function confirmRejectSponsorship() {
  if (!selectedSponsorshipApp.value?.id) return
  rejectSponsorshipError.value = ''
  try {
    await adminApi.rejectSponsorshipApplication(
      selectedSponsorshipApp.value.id,
      rejectSponsorshipReason.value || 'Rejected by admin'
    )
    showRejectSponsorshipDialog.value = false
    selectedSponsorshipApp.value = null
    await afterSponsorshipMutation()
  } catch (e) {
    showFailure(e)
    rejectSponsorshipError.value = e?.response?.data?.message || 'Could not reject the sponsorship application.'
  }
}

async function cancelPendingSponsorshipApp(id) {
  try {
    await adminApi.cancelSponsorshipApplication(id)
    await afterSponsorshipMutation()
  } catch (e) {
    showFailure(e)
  }
}

async function afterSponsorshipMutation() {
  actionError.value = ''
  try {
    await Promise.all([loadExhibitionPage(), loadPendingSponsorship(), loadExhibitionOrgIdSnapshot()])
  } catch (e) {
    showFailure(e)
  }
}

function exhibitionVerifyDisabled(row) {
  return !!(row?.contactVerifiedAt && row?.primaryContactUserId)
}

function defaultVerifyFirstName(row) {
  const c = (row?.company || row?.organizationName || '').trim()
  if (c) {
    const parts = c.split(/\s+/).filter(Boolean)
    return parts[0] || 'Contact'
  }
  return 'Contact'
}

function defaultVerifyLastName(row) {
  const c = (row?.company || row?.organizationName || '').trim()
  if (c) {
    const parts = c.split(/\s+/).filter(Boolean)
    if (parts.length > 1) {
      return parts.slice(1).join(' ')
    }
  }
  return 'User'
}

function openVerifyExhibitionContact(row) {
  provisionContext.value = { type: 'exhibition', row }
  provisionEmail.value = row?.email || ''
  provisionInitialNames.value = {
    firstName: defaultVerifyFirstName(row),
    lastName: defaultVerifyLastName(row)
  }
  provisionError.value = ''
  showProvisionModal.value = true
}

async function onProvisionPrimaryUserConfirm(payload) {
  const ctx = provisionContext.value
  if (!ctx) return
  provisionError.value = ''
  if (ctx.type === 'exhibition') {
    exhibitionBusyKey.value = rowKey(ctx.row)
  } else {
    exhibitionBusyKey.value = ctx.app?.id ? `mkt:${ctx.app.id}` : null
  }
  try {
    if (ctx.type === 'exhibition') {
      await adminApi.verifyExhibitionInterestContact(ctx.row.id, payload)
      await loadExhibitionPage()
    } else {
      await adminApi.verifyUserForSponsorshipApplication(ctx.app.id, payload)
      await afterSponsorshipMutation()
    }
    showProvisionModal.value = false
    provisionContext.value = null
  } catch (e) {
    showFailure(e)
    provisionError.value = e?.response?.data?.message || 'Could not create and verify the contact.'
  } finally {
    exhibitionBusyKey.value = null
  }
}

async function approveExhibitionOrg(row) {
  if (!row?.organizationId || !row.contactVerifiedAt) return
  exhibitionBusyKey.value = rowKey(row)
  try {
    await adminApi.approveOrganization(row.organizationId)
    await loadExhibitionPage()
    refreshAdminBadges()
  } catch (e) {
    showFailure(e)
  } finally {
    exhibitionBusyKey.value = null
  }
}

function openRejectExhibitionOrg(row) {
  selectedExhibitionRow.value = row
  rejectExhibitionOrgReason.value = ''
  rejectExhibitionOrgError.value = ''
  showRejectExhibitionOrgDialog.value = true
}

async function confirmRejectExhibitionOrg() {
  const orgId = selectedExhibitionRow.value?.organizationId
  if (!orgId) return
  rejectExhibitionOrgError.value = ''
  exhibitionBusyKey.value = rowKey(selectedExhibitionRow.value)
  try {
    await adminApi.rejectOrganization(orgId, rejectExhibitionOrgReason.value || 'Rejected by admin')
    showRejectExhibitionOrgDialog.value = false
    selectedExhibitionRow.value = null
    await loadExhibitionPage()
    refreshAdminBadges()
  } catch (e) {
    showFailure(e)
    rejectExhibitionOrgError.value = e?.response?.data?.message || 'Could not reject the organization.'
  } finally {
    exhibitionBusyKey.value = null
  }
}

onMounted(() => {
  refreshAll()
})
</script>
