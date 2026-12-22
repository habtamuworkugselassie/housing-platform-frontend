<template>
  <AdminLayout>
    <div class="space-y-6">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 class="text-2xl sm:text-3xl font-bold text-admin-fg">Reported content</h1>
          <p class="mt-2 text-sm text-admin-subtle">Reviews, live broadcasts, listings and companies that someone reported from the app or the website. Act on the record itself, then mark the report resolved.</p>
        </div>
      </div>

      <p v-if="!loading && error" class="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{{ error }}</p>
      <AdminDataTable
        :columns="columns"
        :rows="rows"
        :loading="loading"
        :empty-text="emptyText"
        :row-test-id="(r) => `report-${r.id}`"
        :page="page"
        :total-pages="totalPages"
        min-width="60rem"
        @page="goTo"
      >
        <template #toolbar><AdminFilterBar v-model="filterValues" :fields="filterFields" @apply="load" /></template>
        <template #cell-createdAt="{ row }">{{ formatDate(row.createdAt) }}</template>
        <template #cell-target="{ row }">
          <span class="inline-block rounded-full bg-admin-sunken/60 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-admin-muted">{{ typeLabel(row.targetType) }}</span>
          <div class="mt-1">
            <router-link v-if="linkOf(row)" :to="linkOf(row)" class="font-medium text-admin-fg underline decoration-admin-line/60 underline-offset-2" :data-testid="`report-open-${row.id}`">{{ row.targetTitle || row.targetId }}</router-link>
            <span v-else class="font-medium text-admin-fg">{{ row.targetTitle || row.targetId }}</span>
          </div>
        </template>
        <template #cell-reason="{ row }">
          <div class="font-medium text-admin-fg">{{ reasonLabel(row.reason) }}</div>
          <p v-if="row.details" class="mt-1 whitespace-pre-line break-words text-sm text-admin-muted" :data-testid="`report-details-${row.id}`">{{ row.details }}</p>
          <p v-else class="mt-1 text-sm italic text-admin-subtle" :data-testid="`report-no-details-${row.id}`">The reporter wrote nothing more.</p>
          <p class="mt-1 text-xs text-admin-subtle"><span v-if="row.reporterName">{{ row.reporterName }}</span><span v-else>A visitor</span></p>
        </template>
        <template #cell-status="{ row }">
          <span v-if="row.status === 'RESOLVED'" class="inline-block rounded-full bg-admin-sunken/60 px-2 py-0.5 text-xs font-semibold text-admin-subtle">Resolved</span>
          <span v-else class="inline-block rounded-full bg-gold-400 px-2 py-0.5 text-xs font-semibold text-primary-950">Open</span>
          <p v-if="row.resolutionNote" class="mt-1 text-xs text-admin-subtle">{{ row.resolutionNote }}</p>
        </template>
        <template #cell-actions="{ row }">
          <router-link v-if="linkOf(row)" :to="linkOf(row)" class="me-2 inline-block rounded-lg border border-admin-line/30 px-3 py-1.5 text-xs font-semibold text-admin-fg hover:bg-admin-sunken/40" :data-testid="`report-view-${row.id}`">Open what was reported</router-link>
          <button v-if="row.status !== 'RESOLVED'" type="button" class="rounded-lg bg-admin-nav px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90" :data-testid="`report-resolve-${row.id}`" @click="openResolve(row)">Resolve</button>
        </template>
      </AdminDataTable>
    </div>

    <PopUp v-if="resolving" title="Resolve this report" tone="admin" size="md" testid="report-resolve" :closeable="!saving" @close="resolving = null">
      <form class="space-y-4" data-testid="report-resolve-form" @submit.prevent="resolve">
        <p class="text-sm text-admin-muted"><strong class="text-admin-fg">{{ resolving.targetTitle || resolving.targetId }}</strong></p>
        <div>
          <label for="report-note" class="block text-sm font-medium text-admin-fg">What was done about it</label>
          <textarea id="report-note" v-model="note" rows="3" class="mt-1 block w-full rounded-lg border border-admin-line/30 bg-white px-3 py-2 text-sm text-gray-900" placeholder="Removed the review, edited the listing, nothing wrong found..." />
        </div>
        <label v-if="resolving.targetType === 'LIVE_BROADCAST'" class="flex items-start gap-2 text-sm text-admin-fg">
          <input v-model="takeDown" type="checkbox" class="mt-0.5 h-4 w-4 accent-primary-500" data-testid="report-take-down" />
          <span>Take the broadcast down: it ends if it is live, and its replay is no longer offered on the site or in the apps.</span>
        </label>
        <p v-if="saveError" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{{ saveError }}</p>
        <div class="flex justify-end gap-2">
          <button type="button" class="rounded-lg border border-admin-line/30 px-4 py-2 text-sm font-semibold text-admin-muted" :disabled="saving" @click="resolving = null">Cancel</button>
          <button type="submit" class="rounded-lg bg-admin-nav px-4 py-2 text-sm font-semibold text-white disabled:opacity-50" :disabled="saving">
            <span v-if="saving">Saving...</span>
            <span v-else>Mark resolved</span>
          </button>
        </div>
      </form>
    </PopUp>
  </AdminLayout>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import api from '@/shared/api/client'
import AdminLayout from '../components/AdminLayout.vue'
import AdminFilterBar from '../components/AdminFilterBar.vue'
import AdminDataTable from '@/shared/components/DataTable.vue'
import PopUp from '@/shared/components/PopUp.vue'
import { tr } from '@/i18n/autoText'
import { refreshAdminBadges } from '../composables/useAdmin'
import { buildingPath, companyPath, propertyPath } from '@/shared/publicPaths'

/**
 * What people reported from the app or the website (both app stores require a way to report
 * reviews and live video). The admin opens the record (a pop-up, as everywhere in the portal),
 * acts on it there, and marks the report resolved with a note.
 */
const { locale } = useI18n()
const columns = computed(() => [
  { key: 'createdAt', label: tr('Reported'), nowrap: true },
  { key: 'target', label: tr('What') },
  { key: 'reason', label: tr('Why') },
  { key: 'status', label: tr('Status') },
  { key: 'actions', label: '', align: 'right' }
])

const loading = ref(true)
const error = ref('')
const rows = ref([])
const page = ref(0)
const totalPages = ref(0)
const statusFilter = ref('OPEN')
const emptyText = computed(() => (statusFilter.value === 'OPEN' ? tr('No open reports.') : tr('No reports.')))
const filterFields = computed(() => [
  { key: 'status', type: 'select', label: tr('Status'), allLabel: tr('All'), options: [{ value: 'OPEN', label: tr('Open') }, { value: 'RESOLVED', label: tr('Resolved') }] }
])
const filterValues = computed({
  get: () => ({ status: statusFilter.value }),
  set: (v) => {
    statusFilter.value = v.status || ''
    page.value = 0
  }
})

const TYPES = { REVIEW: 'Review', LIVE_BROADCAST: 'Live broadcast', PROPERTY: 'Property', BUILDING: 'Building', LISTING: 'Product or service', TENDER: 'Tender', ORGANIZATION: 'Company' }
const REASONS = { OFFENSIVE: 'Offensive or abusive', SPAM: 'Spam or advertising', FRAUD: 'Scam or fraud', WRONG_INFORMATION: 'Wrong or misleading information', OTHER: 'Something else' }
const typeLabel = (x) => tr(TYPES[x] || x)
const reasonLabel = (x) => tr(REASONS[x] || x)

/** The reported record's address, where it has one: it opens as a pop-up over this page. */
function linkOf(row) {
  const id = row.targetId
  if (row.targetType === 'PROPERTY') return propertyPath(id)
  if (row.targetType === 'BUILDING') return buildingPath(id)
  if (row.targetType === 'LISTING') return `/marketplace/listings/${id}`
  if (row.targetType === 'TENDER') return `/marketplace/tenders/${id}`
  if (row.targetType === 'ORGANIZATION') return companyPath(id)
  if (row.targetType === 'LIVE_BROADCAST') return '/admin/live-broadcasts'
  return null
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await api.get('/admin/reports', { params: { status: statusFilter.value || undefined, page: page.value, size: 25 } })
    // The last report of the last page was resolved: show the page before it.
    if (!(data?.content || []).length && page.value > 0) {
      page.value -= 1
      return await load()
    }
    rows.value = data?.content || []
    totalPages.value = data?.totalPages || 0
  } catch (e) {
    error.value = e?.response?.data?.message || tr('The reports could not be loaded.')
  } finally {
    loading.value = false
  }
}

function goTo(p) {
  page.value = p
  load()
}

const resolving = ref(null)
const note = ref('')
const saving = ref(false)
const saveError = ref('')
const takeDown = ref(false)
function openResolve(row) {
  resolving.value = row
  takeDown.value = false
  note.value = ''
  saveError.value = ''
}
async function resolve() {
  saving.value = true
  saveError.value = ''
  try {
    // The broadcast first: if it cannot be taken down the report stays open.
    if (takeDown.value) await api.put(`/admin/exhibition/live/${resolving.value.targetId}/take-down`)
    const { data } = await api.put(`/admin/reports/${resolving.value.id}/resolve`, { note: note.value })
    Object.assign(resolving.value, data)
    resolving.value = null
    // One report fewer is open: the count beside "Reported content" in the menu follows.
    refreshAdminBadges()
    if (statusFilter.value === 'OPEN') await load()
  } catch (e) {
    saveError.value = e?.response?.data?.message || tr('The report could not be saved. Please try again.')
  } finally {
    saving.value = false
  }
}

function formatDate(iso) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleString(locale.value || undefined, { dateStyle: 'medium', timeStyle: 'short' })
  } catch {
    return iso
  }
}

onMounted(load)
</script>
