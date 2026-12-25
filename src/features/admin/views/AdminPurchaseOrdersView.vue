<template>
  <AdminLayout>
    <div class="space-y-6">
      <div>
        <h1 class="text-2xl sm:text-3xl font-bold text-admin-fg">{{ $t('admin.purchaseOrders.title') }}</h1>
        <p class="mt-2 text-sm text-admin-subtle">{{ $t('admin.purchaseOrders.subtitle') }}</p>
      </div>

      <p class="text-xs text-admin-subtle" data-testid="settings-link">{{ $t('admin.settings.movedSales') }} <router-link to="/admin/settings?tab=sales" class="font-semibold text-admin-nav hover:underline">{{ $t('admin.settings.open') }}</router-link></p>

      <!-- Overview chips: click a status to filter by it, click again to clear. -->
      <div v-if="stats" class="flex flex-wrap gap-2" data-testid="stats">
        <span class="rounded-full border border-admin-line/20 bg-admin-surface px-3 py-1 text-xs font-semibold text-admin-fg">
          {{ $t('admin.purchaseOrders.total') }} · {{ stats.total }}
        </span>
        <span class="rounded-full border border-admin-line/20 bg-admin-surface px-3 py-1 text-xs font-semibold text-admin-fg">
          {{ $t('admin.purchaseOrders.open') }} · {{ stats.open }}
        </span>
        <button
          v-for="s in statusesWithOrders"
          :key="s"
          type="button"
          class="rounded-full px-3 py-1 text-xs font-semibold transition-colors"
          :class="filters.status === s ? 'bg-admin-accent text-admin-accent-fg' : 'border border-admin-line/20 bg-admin-surface text-admin-muted hover:text-admin-fg'"
          :data-testid="`stat-${s}`"
          @click="toggleStatus(s)"
        >
          {{ $t(`purchase.status.${s}`) }} · {{ stats.byStatus[s] }}
        </button>
      </div>

      <!-- The shared table (shared/components/DataTable.vue). The server searches, filters, sorts and
           pages the whole list. The search and the filters it reads in its own way sit in the
           toolbar; the table's Filters add one for every other field the server names. -->
      <DataTable
        :columns="columns"
        :rows="orders"
        :loading="loading"
        :error="error || ''"
        :empty-text="$t('admin.purchaseOrders.empty')"
        :searchable="false"
        server
        :page="page?.number ?? 0"
        :total="page?.totalElements ?? orders.length"
        :page-size="PAGE_SIZE"
        :server-fields="tableFields"
        :row-test-id="() => 'order-row'"
        min-width="64rem"
        @query="onQuery"
      >
        <template #toolbar>
          <input
            id="po-search"
            v-model="filters.q"
            type="search"
            :aria-label="$t('admin.purchaseOrders.filters.search')"
            :placeholder="$t('admin.purchaseOrders.filters.searchPlaceholder')"
            class="min-w-0 rounded-lg border border-admin-line/20 bg-admin-sunken/40 px-3 py-1.5 text-sm text-admin-fg sm:w-64"
            @input="searchSoon"
            @keyup.enter="applyFilters"
          />
          <select id="po-status" v-model="filters.status" :aria-label="$t('admin.purchaseOrders.filters.status')" class="min-w-0 rounded-lg border border-admin-line/20 bg-admin-sunken/40 px-2 py-1.5 text-sm text-admin-fg" @change="applyFilters">
            <option value="">{{ $t('admin.purchaseOrders.filters.allStatuses') }}</option>
            <option v-for="s in STATUSES" :key="s" :value="s">{{ $t(`purchase.status.${s}`) }}</option>
          </select>
          <select id="po-type" v-model="filters.purchaseType" :aria-label="$t('admin.purchaseOrders.filters.type')" class="min-w-0 rounded-lg border border-admin-line/20 bg-admin-sunken/40 px-2 py-1.5 text-sm text-admin-fg" @change="applyFilters">
            <option value="">{{ $t('admin.purchaseOrders.filters.allTypes') }}</option>
            <option value="CASH">{{ $t('purchase.types.CASH') }}</option>
            <option value="BANK_FINANCED">{{ $t('purchase.types.BANK_FINANCED') }}</option>
          </select>
          <label class="flex min-w-0 items-center gap-1.5 text-xs text-admin-subtle">
            <span class="shrink-0">{{ $t('admin.purchaseOrders.filters.from') }}</span>
            <input id="po-from" v-model="filters.createdFrom" type="date" class="min-w-0 rounded-lg border border-admin-line/20 bg-admin-sunken/40 px-2 py-1.5 text-sm text-admin-fg" @change="applyFilters" />
          </label>
          <label class="flex min-w-0 items-center gap-1.5 text-xs text-admin-subtle">
            <span class="shrink-0">{{ $t('admin.purchaseOrders.filters.to') }}</span>
            <input id="po-to" v-model="filters.createdTo" type="date" class="min-w-0 rounded-lg border border-admin-line/20 bg-admin-sunken/40 px-2 py-1.5 text-sm text-admin-fg" @change="applyFilters" />
          </label>
          <button type="button" class="rounded-lg px-2 py-1.5 text-xs font-semibold text-admin-nav" data-testid="po-reset" @click="resetFilters">
            {{ $t('admin.purchaseOrders.filters.reset') }}
          </button>
        </template>
        <template #cell-orderNumber="{ row }"><span class="font-mono text-admin-fg">{{ row.orderNumber }}</span></template>
        <template #cell-property="{ row }">
          <div class="text-sm font-medium text-admin-fg">{{ row.property?.title || '—' }}</div>
          <div class="text-xs text-admin-subtle">
            {{ [row.property?.city, row.property?.realEstateCompanyName].filter(Boolean).join(' · ') }}
          </div>
        </template>
        <template #cell-buyer="{ row }">
          <div class="text-sm text-admin-fg">{{ row.buyer?.fullName || '—' }}</div>
          <div class="text-xs text-admin-subtle">{{ row.buyer?.contactPhone }}<template v-if="row.buyer?.contactEmail"> · {{ row.buyer.contactEmail }}</template></div>
        </template>
        <template #cell-purchaseType="{ row }">
          <div class="text-sm text-admin-fg">{{ $t(`purchase.types.${row.purchaseType}`) }}</div>
          <div v-if="row.financing?.financedAmount" class="text-xs text-admin-subtle">
            {{ $t('admin.purchaseOrders.financedVia', { amount: formatPrice(row.financing.financedAmount, row.pricing.currency), bank: row.financing.bankName || '—' }) }}
          </div>
        </template>
        <template #cell-price="{ row }"><span class="text-admin-fg">{{ formatPrice(row.pricing.listedPrice, row.pricing.currency) }}</span></template>
        <template #cell-deposit="{ row }">
          <span v-if="row.deposit" class="inline-flex rounded-full px-2 py-0.5 text-xs font-semibold" :class="depositClass(row.deposit.status)">
            {{ $t(`purchase.deposit.status.${row.deposit.status}`) }}
          </span>
          <span v-else class="text-xs text-admin-subtle">{{ $t('admin.purchaseOrders.noDeposit') }}</span>
        </template>
        <template #cell-status="{ row }"><PurchaseOrderStatusBadge :status="row.status" /></template>
        <template #cell-createdAt="{ row }"><span class="text-admin-subtle">{{ formatDate(row.createdAt) }}</span></template>
        <template #cell-actions="{ row }">
          <span class="font-medium">
            <button
              v-if="canManage(row)"
              type="button"
              class="mr-3 rounded-md px-2 py-1 text-xs font-semibold transition-colors"
              :class="expanded === row.id ? 'bg-admin-accent text-admin-accent-fg' : 'border border-admin-line/20 text-admin-fg hover:text-primary-400'"
              :data-testid="`manage-${row.id}`"
              @click="expanded = row.id"
            >
              {{ $t('admin.purchaseOrders.manage') }}
            </button>
            <router-link :to="{ name: 'AdminPurchaseOrder', params: { id: row.id } }" class="text-admin-fg hover:text-primary-400 transition-colors">
              {{ $t('admin.purchaseOrders.view') }}
            </router-link>
          </span>
        </template>
      </DataTable>

      <!-- Admin acts on behalf of the listing's company: same controls the realtor has, in a pop-up. -->
      <PopUp v-if="managed" :title="`${$t('admin.purchaseOrders.manage')} · ${managed.orderNumber}`" :close-label="$t('common.close')" :testid="`manage-panel-${managed.id}`" @close="closeManaged">
        <p class="mb-3 text-xs text-gray-500">
          {{ $t('admin.purchaseOrders.onBehalf', { company: managed.property?.realEstateCompanyName || '—' }) }}
        </p>
        <SellerOrderActions :order="managed" @updated="onManaged" />
      </PopUp>
    </div>
  </AdminLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AdminLayout from '../components/AdminLayout.vue'
import DataTable from '@/shared/components/DataTable.vue'
import { pageParams } from '@/shared/api/pageQuery'
import { formatPrice } from '@/shared/utils'
import type { PaginatedResponse } from '@/shared/types'
import { purchaseApi } from '@/features/purchase/api/purchase.api'
import type {
  AdminPurchaseOrderFilter,
  DepositStatus,
  PurchaseOrderResponse,
  PurchaseOrderStatsResponse,
  PurchaseOrderStatus
} from '@/features/purchase/api/purchase.types'
import PurchaseOrderStatusBadge from '@/features/purchase/components/PurchaseOrderStatusBadge.vue'
import SellerOrderActions from '@/features/purchase/components/SellerOrderActions.vue'
import PopUp from '@/shared/components/PopUp.vue'

const PAGE_SIZE = 25
const STATUSES: PurchaseOrderStatus[] = [
  'PENDING_SELLER_REVIEW',
  'AWAITING_FINANCING',
  'FINANCING_APPROVED',
  'FINANCING_PARTIALLY_APPROVED',
  'FINANCING_REJECTED',
  'AWAITING_PAYMENT',
  'COMPLETED',
  'CANCELLED',
  'REJECTED',
  'EXPIRED'
]

const { t } = useI18n()

const emptyFilters = (): AdminPurchaseOrderFilter => ({ q: '', status: '', purchaseType: '', createdFrom: '', createdTo: '' })
const filters = reactive<AdminPurchaseOrderFilter>(emptyFilters())
const pageIndex = ref(0)
// What the table itself asks for: rows per page, a sort, and a filter on any other field the
// server names (`tableFields`). The screen's own filters above are sent with it.
const tableFields = ref<Record<string, unknown> | null>(null)
let asked: Record<string, unknown> = { size: PAGE_SIZE }
function onQuery(query: { page: number; size: number; sort: string | null; dir: string; filters: Record<string, unknown> }) {
  const { page: toPage, ...rest } = pageParams({ ...query, search: '' })
  asked = rest
  pageIndex.value = toPage
  load()
}
const page = ref<PaginatedResponse<PurchaseOrderResponse> | null>(null)
const stats = ref<PurchaseOrderStatsResponse | null>(null)
const loading = ref(false)
const error = ref<string | null>(null)
/** Row whose management panel is open. */
const expanded = ref<string | null>(null)
const MANAGEABLE = new Set<PurchaseOrderStatus>(['PENDING_SELLER_REVIEW', 'AWAITING_PAYMENT'])
function canManage(o: PurchaseOrderResponse) {
  return MANAGEABLE.has(o.status)
}

const orders = computed(() => page.value?.content ?? [])
const managed = computed(() => orders.value.find((o) => o.id === expanded.value) ?? null)
const statusesWithOrders = computed(() => STATUSES.filter((s) => (stats.value?.byStatus[s] ?? 0) > 0))

// `value` is what a column is searched and sorted by when that is not the field itself.
const columns = computed(() => [
  { key: 'orderNumber', label: t('admin.purchaseOrders.columns.order') },
  {
    key: 'property',
    sortable: false,
    label: t('admin.purchaseOrders.columns.property'),
    value: (o: PurchaseOrderResponse) => [o.property?.title, o.property?.city, o.property?.realEstateCompanyName].filter(Boolean).join(' ')
  },
  {
    key: 'buyer',
    sortable: false,
    label: t('admin.purchaseOrders.columns.buyer'),
    value: (o: PurchaseOrderResponse) => [o.buyer?.fullName, o.buyer?.contactPhone, o.buyer?.contactEmail].filter(Boolean).join(' ')
  },
  { key: 'purchaseType', label: t('admin.purchaseOrders.columns.type'), filter: false },
  { key: 'price', label: t('admin.purchaseOrders.columns.price'), nowrap: true, sortable: false, value: (o: PurchaseOrderResponse) => Number(o.pricing?.listedPrice ?? 0) },
  { key: 'deposit', label: t('admin.purchaseOrders.columns.deposit'), sortable: false, value: (o: PurchaseOrderResponse) => o.deposit?.status ?? '' },
  { key: 'status', label: t('admin.purchaseOrders.columns.status'), filter: false },
  { key: 'createdAt', label: t('admin.purchaseOrders.columns.created'), nowrap: true, filter: false },
  { key: 'actions', label: t('admin.purchaseOrders.columns.actions'), align: 'right', nowrap: true, sortable: false, searchable: false }
])

async function load() {
  loading.value = true
  error.value = null
  try {
    const result = await purchaseApi.adminSearch({ ...filters }, { ...asked, page: pageIndex.value })
    tableFields.value = (result as any).tableFields ?? tableFields.value
    // The last order of the last page left the filter: show the page before it.
    if (!result.content.length && pageIndex.value > 0) {
      pageIndex.value -= 1
      return await load()
    }
    page.value = result
  } catch (err: any) {
    error.value = err?.response?.data?.message || t('admin.purchaseOrders.loadError')
  } finally {
    loading.value = false
  }
}

async function loadStats() {
  try {
    stats.value = await purchaseApi.adminStats()
  } catch {
    stats.value = null // the table is still useful without the chips
  }
}

function applyFilters() {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = null
  pageIndex.value = 0
  load()
}

// Typing in the search box asks the server once the reader pauses.
let searchTimer: ReturnType<typeof setTimeout> | null = null
function searchSoon() {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(applyFilters, 300)
}

function resetFilters() {
  Object.assign(filters, emptyFilters())
  applyFilters()
}

function toggleStatus(status: PurchaseOrderStatus) {
  filters.status = filters.status === status ? '' : status
  applyFilters()
}

function goTo(index: number) {
  pageIndex.value = Math.max(0, index)
  load()
}

/**
 * Set when an order changed status under a status filter it no longer matches: the list is read
 * again once the pop-up closes (the pop-up shows the row, so it stays until then).
 */
let leftFilter = false
function closeManaged() {
  expanded.value = null
  if (leftFilter) {
    leftFilter = false
    load()
  }
}

/** After accept / reject / complete on behalf of the seller: swap the row, refresh the chips. */
function onManaged(updated: PurchaseOrderResponse) {
  if (page.value) {
    page.value = { ...page.value, content: page.value.content.map((o) => (o.id === updated.id ? updated : o)) }
  }
  if (filters.status && updated.status !== filters.status) leftFilter = true
  if (!canManage(updated)) closeManaged()
  loadStats()
}

function depositClass(status: DepositStatus) {
  if (status === 'PAID' || status === 'WAIVED') return 'bg-green-500/20 text-admin-ok'
  if (status === 'FAILED' || status === 'REFUND_PENDING') return 'bg-red-500/20 text-admin-danger'
  if (status === 'PENDING') return 'bg-amber-500/20 text-amber-500'
  if (status === 'REFUNDED' || status === 'CANCELLED') return 'bg-gray-500/20 text-admin-muted'
  return 'bg-blue-500/20 text-blue-400'
}

function formatDate(value: string | null | undefined) {
  if (!value) return '—'
  return new Date(value).toLocaleDateString()
}

onMounted(() => {
  load()
  loadStats()
})
</script>
