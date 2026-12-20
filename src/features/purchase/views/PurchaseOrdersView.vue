<template>
  <WorkspaceLayout active="purchases">
    <div class="min-h-screen bg-gray-50 py-8">
      <div class="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h1 class="text-2xl font-bold text-gray-900">{{ $t('purchase.myOrders') }}</h1>
          <router-link to="/marketplace/properties" class="text-sm font-semibold text-primary-700 hover:underline">{{ $t('purchase.browseProperties') }}</router-link>
        </div>

        <!-- The shared table. The server pages the list; a row opens the order. -->
        <DataTable
          tone="plain"
          :columns="columns"
          :rows="page?.content ?? []"
          :loading="loading"
          :error="error || ''"
          :empty-text="$t('purchase.noOrders')"
          :row-test-id="(o) => `order-${o.id}`"
          :page="page?.number ?? 0"
          :total-pages="page?.totalPages ?? 0"
          :total="page?.totalElements ?? null"
          clickable
          min-width="760px"
          @page="load"
          @row-click="(o) => router.push(detailRoute(o))"
        >
          <template #cell-orderNumber="{ row: o }">
            <span class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ o.orderNumber }}</span>
          </template>
          <template #cell-property="{ row: o }">
            <router-link :to="detailRoute(o)" class="font-bold text-gray-900 hover:underline">{{ o.property.title }}</router-link>
          </template>
          <template #cell-price="{ row: o }">{{ formatPrice(o.pricing.listedPrice, o.pricing.currency) }}</template>
          <template #cell-agreements="{ row: o }">
            <span v-if="o.pendingSignatures" class="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">{{ $t('purchase.agreements.pending', { count: o.pendingSignatures }) }}</span>
            <span v-else>—</span>
          </template>
          <template #cell-status="{ row: o }"><PurchaseOrderStatusBadge :status="o.status" /></template>
          <template #cell-actions="{ row: o }">
            <div class="flex flex-wrap items-center justify-end gap-2">
              <router-link :to="detailRoute(o)" class="text-xs font-semibold text-primary-700 hover:underline" :data-testid="`view-${o.id}`">{{ $t('seller.view') }}</router-link>
            </div>
          </template>
        </DataTable>
      </div>
    </div>
  </WorkspaceLayout>
</template>

<script setup lang="ts">
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { formatPrice } from '@/shared/utils'
import type { PaginatedResponse } from '@/shared/types'
import DataTable from '@/shared/components/DataTable.vue'
import { tr } from '@/i18n/autoText'
import { purchaseApi } from '../api/purchase.api'
import type { PurchaseOrderResponse } from '../api/purchase.types'
import PurchaseOrderStatusBadge from '../components/PurchaseOrderStatusBadge.vue'

const PAGE_SIZE = 50

const router = useRouter()
const { t } = useI18n()
const page = ref<PaginatedResponse<PurchaseOrderResponse> | null>(null)
const loading = ref(true)
const error = ref<string | null>(null)

const detailRoute = (o: PurchaseOrderResponse) => ({ name: 'PurchaseOrderDetails', params: { id: o.id } })
// `value` is what a column is searched and sorted by when that is not the field itself.
const columns = computed(() => [
  { key: 'orderNumber', label: tr('Order'), nowrap: true },
  { key: 'property', label: tr('Property'), value: (o: PurchaseOrderResponse) => o.property.title },
  { key: 'price', label: tr('Price'), align: 'right', nowrap: true, value: (o: PurchaseOrderResponse) => Number(o.pricing.listedPrice ?? 0), searchable: false },
  { key: 'type', label: tr('Type'), value: (o: PurchaseOrderResponse) => t(`purchase.types.${o.purchaseType}`), filter: 'select' },
  { key: 'agreements', label: tr('Agreements'), value: (o: PurchaseOrderResponse) => Number(o.pendingSignatures ?? 0), searchable: false },
  { key: 'status', label: tr('Status'), value: (o: PurchaseOrderResponse) => t(`purchase.status.${o.status}`) },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])

async function load(pageIndex = 0) {
  loading.value = true
  error.value = null
  try {
    page.value = await purchaseApi.mine({ page: pageIndex, size: PAGE_SIZE })
  } catch (err: any) {
    error.value = err?.response?.data?.message || 'Could not load purchase orders'
  } finally {
    loading.value = false
  }
}

onMounted(() => load(0))
</script>
