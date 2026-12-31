<template>
  <WorkspaceLayout active="purchaseOrdersReceived">
    <div class="min-h-screen bg-gray-50 py-8">
      <div class="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div class="mb-6 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 class="text-2xl font-bold text-gray-900">{{ $t('purchase.seller.title') }}</h1>
            <p class="mt-1 max-w-2xl text-sm text-gray-500">{{ $t('purchase.seller.subtitle') }}</p>
          </div>
          <span v-if="pendingCount > 0" class="rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-800" data-testid="pending-count">
            {{ $t('purchase.seller.needsReview', { count: pendingCount }) }}
          </span>
        </div>

        <SellerOrderTabs active="property" />

        <!-- Status filter tabs -->
        <div class="mb-4 flex flex-wrap gap-2" role="tablist">
          <button
            v-for="f in FILTERS"
            :key="f.key"
            type="button"
            role="tab"
            :aria-selected="filter === f.key ? 'true' : 'false'"
            class="rounded-full px-3 py-1.5 text-sm font-semibold transition-colors"
            :class="filter === f.key ? 'bg-primary-600 text-white' : 'border border-gray-300 bg-white text-gray-700 hover:border-primary-300'"
            :data-testid="`filter-${f.key}`"
            @click="setFilter(f.key)"
          >
            {{ $t(`purchase.seller.filters.${f.key}`) }}
          </button>
        </div>

        <!-- The shared table. The server pages the list; the buyer's message is in the opened row. -->
        <DataTable
          tone="plain"
          :columns="columns"
          :rows="orders"
          :loading="loading"
          :error="error || ''"
          :empty-text="$t('purchase.seller.empty')"
          :row-test-id="() => 'order-card'"
          :page="page?.number ?? 0"
          :total-pages="page?.totalPages ?? 0"
          :total="wholePage ? page?.totalElements ?? null : null"
          min-width="1180px"
          @page="goTo"
        >
          <template #cell-orderNumber="{ row: o }">
            <span class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ o.orderNumber }}</span>
          </template>
          <template #cell-property="{ row: o }">
            <router-link :to="{ name: 'SellerPurchaseOrderDetails', params: { id: o.id } }" class="block font-bold text-gray-900 hover:text-primary-700" data-testid="order-title">{{ o.property.title }}</router-link>
            <p class="text-xs text-gray-500">
              {{ formatPrice(o.pricing.listedPrice, o.pricing.currency) }}
              <template v-if="o.property.city"> · {{ o.property.city }}</template>
              <template v-if="o.property.unitNumber"> · {{ o.property.unitNumber }}</template>
            </p>
          </template>
          <template #cell-type="{ row: o }">
            <span class="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-700">{{ $t(`purchase.types.${o.purchaseType}`) }}</span>
          </template>
          <template #cell-buyer="{ row: o }">
            <span class="font-medium text-gray-900">{{ o.buyer.fullName || '—' }}</span>
            <a :href="`tel:${o.buyer.contactPhone}`" class="block text-primary-700 hover:underline">{{ o.buyer.contactPhone }}</a>
            <a v-if="o.buyer.contactEmail" :href="`mailto:${o.buyer.contactEmail}`" class="block break-all text-primary-700 hover:underline">{{ o.buyer.contactEmail }}</a>
          </template>
          <template #cell-financing="{ row: o }">
            <span v-if="o.financing">
              {{ formatPrice(o.financing.financedAmount, o.pricing.currency) }}
              <template v-if="o.financing.bankName"> · {{ o.financing.bankName }}</template>
              <template v-if="o.financing.financingStatus"> · {{ $t(`purchase.financingStatus.${o.financing.financingStatus}`) }}</template>
            </span>
            <span v-else>—</span>
          </template>
          <template #cell-deposit="{ row: o }">
            <span v-if="o.deposit">{{ formatPrice(o.deposit.amount, o.deposit.currency) }} · {{ $t(`purchase.deposit.status.${o.deposit.status}`) }}</span>
            <span v-else>—</span>
          </template>
          <template #cell-createdAt="{ row: o }">
            {{ formatDate(o.createdAt) }}
            <p v-if="o.status === 'PENDING_SELLER_REVIEW' && o.expiresAt" class="text-xs text-gray-500">{{ $t('purchase.seller.respondBy', { date: formatDate(o.expiresAt) }) }}</p>
          </template>
          <template #cell-status="{ row: o }"><PurchaseOrderStatusBadge :status="o.status" /></template>
          <template #cell-actions="{ row: o }">
            <div class="flex flex-col items-end gap-2">
              <div class="flex flex-wrap items-center justify-end gap-3">
                <router-link :to="{ name: 'SellerPurchaseOrderDetails', params: { id: o.id } }" class="text-sm font-semibold text-primary-700 hover:underline" data-testid="order-details-link">{{ $t('purchase.seller.view') }}</router-link>
                <router-link :to="propertyPath(o.property.id)" class="text-sm font-medium text-gray-600 hover:text-primary-700 hover:underline">{{ $t('purchase.viewProperty') }}</router-link>
              </div>
              <div v-if="!readOnly" class="w-full min-w-[13rem] text-left"><SellerOrderActions :order="o" @updated="replace" /></div>
            </div>
          </template>
          <template #expanded="{ row: o }">
            <p class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('purchase.seller.message') }}</p>
            <p v-if="o.buyerMessage" class="mt-1 whitespace-pre-line text-sm text-gray-700" data-testid="buyer-message">{{ o.buyerMessage }}</p>
            <p v-else class="mt-1 text-sm text-gray-500">—</p>
          </template>
        </DataTable>
      </div>
    </div>
  </WorkspaceLayout>
</template>

<script setup lang="ts">
import { propertyPath } from '@/shared/publicPaths'
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { formatPrice } from '@/shared/utils'
import type { PaginatedResponse } from '@/shared/types'
import { purchaseApi } from '../api/purchase.api'
import type { PurchaseOrderResponse, PurchaseOrderStatus } from '../api/purchase.types'
import PurchaseOrderStatusBadge from '../components/PurchaseOrderStatusBadge.vue'
import SellerOrderActions from '../components/SellerOrderActions.vue'
import SellerOrderTabs from '../components/SellerOrderTabs.vue'
import DataTable from '@/shared/components/DataTable.vue'
import { tr } from '@/i18n/autoText'
import { pendingJoinRequest } from '@/features/workspace/pendingMembership'

// Waiting for the company admin's approval: shown, nothing can be changed.
const readOnly = computed(() => !!pendingJoinRequest.value)

type FilterKey = 'all' | 'review' | 'inProgress' | 'awaitingPayment' | 'completed' | 'closed'
/** Each tab maps to the statuses it shows; the API takes one status, so tabs with several filter client-side. */
const FILTERS: { key: FilterKey; statuses: PurchaseOrderStatus[] | null; api: PurchaseOrderStatus | '' }[] = [
  { key: 'review', statuses: ['PENDING_SELLER_REVIEW'], api: 'PENDING_SELLER_REVIEW' },
  { key: 'inProgress', statuses: ['AWAITING_FINANCING', 'FINANCING_APPROVED', 'FINANCING_PARTIALLY_APPROVED', 'FINANCING_REJECTED'], api: '' },
  { key: 'awaitingPayment', statuses: ['AWAITING_PAYMENT'], api: 'AWAITING_PAYMENT' },
  { key: 'completed', statuses: ['COMPLETED'], api: 'COMPLETED' },
  { key: 'closed', statuses: ['CANCELLED', 'REJECTED', 'EXPIRED'], api: '' },
  { key: 'all', statuses: null, api: '' }
]
const PAGE_SIZE = 50

const { t } = useI18n()
const filter = ref<FilterKey>('all')
const page = ref<PaginatedResponse<PurchaseOrderResponse> | null>(null)
const pendingCount = ref(0)
const loading = ref(true)
const error = ref<string | null>(null)

const activeFilter = computed(() => FILTERS.find((f) => f.key === filter.value)!)
/** The tab's rows are the server's page as it came: only then is the server's count the list's count. */
const wholePage = computed(() => !activeFilter.value.statuses || !!activeFilter.value.api)
const orders = computed(() => {
  const def = activeFilter.value
  const rows = page.value?.content ?? []
  return def.statuses ? rows.filter((o) => def.statuses!.includes(o.status)) : rows
})
// `value` is what a column is searched and sorted by when that is not the field itself.
const columns = computed(() => [
  { key: 'orderNumber', label: tr('Order'), nowrap: true },
  { key: 'property', label: tr('Property'), value: (o: PurchaseOrderResponse) => [o.property.title, o.property.city, o.property.unitNumber].filter(Boolean).join(' ') },
  { key: 'type', label: tr('Type'), value: (o: PurchaseOrderResponse) => t(`purchase.types.${o.purchaseType}`), filter: 'select' },
  { key: 'buyer', label: t('purchase.seller.buyer'), value: (o: PurchaseOrderResponse) => [o.buyer.fullName, o.buyer.contactPhone, o.buyer.contactEmail].filter(Boolean).join(' ') },
  { key: 'financing', label: t('purchase.seller.financing'), value: (o: PurchaseOrderResponse) => (o.financing ? Number(o.financing.financedAmount ?? 0) : null), searchable: false },
  { key: 'deposit', label: t('purchase.seller.deposit'), value: (o: PurchaseOrderResponse) => (o.deposit ? Number(o.deposit.amount ?? 0) : null), searchable: false },
  { key: 'createdAt', label: tr('Placed'), nowrap: true, searchable: false },
  { key: 'status', label: tr('Status'), value: (o: PurchaseOrderResponse) => t(`purchase.status.${o.status}`) },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])

async function load(pageIndex = 0) {
  loading.value = true
  error.value = null
  try {
    page.value = await purchaseApi.received({ status: activeFilter.value.api, page: pageIndex, size: PAGE_SIZE })
  } catch (err: any) {
    error.value = err?.response?.data?.message || t('purchase.seller.loadError')
  } finally {
    loading.value = false
  }
}

async function loadPendingCount() {
  try {
    const p = await purchaseApi.received({ status: 'PENDING_SELLER_REVIEW', page: 0, size: 1 })
    pendingCount.value = p.totalElements
  } catch {
    pendingCount.value = 0
  }
}

function setFilter(key: FilterKey) {
  filter.value = key
  load(0)
}

function goTo(index: number) {
  load(Math.max(0, index))
}

/**
 * After accept / reject / complete / withdraw: swap the row at once, then read the page and the
 * review counter again. The order may have left this tab, so the server's count and paging change.
 */
async function replace(updated: PurchaseOrderResponse) {
  if (!page.value) return
  page.value = { ...page.value, content: page.value.content.map((o) => (o.id === updated.id ? updated : o)) }
  loadPendingCount()
  const { key } = activeFilter.value
  const index = page.value.number
  try {
    let fresh = await purchaseApi.received({ status: activeFilter.value.api, page: index, size: PAGE_SIZE })
    // The last order of the last page left the tab: show the page before it.
    if (!fresh.content.length && index > 0) fresh = await purchaseApi.received({ status: activeFilter.value.api, page: index - 1, size: PAGE_SIZE })
    // Kept only when the reader is still on the same tab and page.
    if (filter.value === key && page.value?.number === index) page.value = fresh
  } catch {
    // The row is already swapped; the next load shows the rest.
  }
}

function formatDate(value: string | null | undefined) {
  if (!value) return ''
  return new Date(value).toLocaleDateString()
}

onMounted(() => {
  load(0)
  loadPendingCount()
})
</script>
