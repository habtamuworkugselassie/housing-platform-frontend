<template>
  <WorkspaceLayout active="projects">
    <div class="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <router-link :to="`/workspace/construction/projects/${projectId}`" class="text-sm font-semibold text-primary-700 hover:underline">‹ {{ project?.name || $t('construction.project') }}</router-link>
        <h1 class="mt-1 text-3xl font-bold text-gray-900">{{ $t('projectOrders.title') }}</h1>
        <p class="mt-2 text-sm text-gray-600">{{ $t('projectOrders.subtitle') }}</p>
      </div>
      <router-link v-if="!readOnly" :to="`/workspace/construction/projects/${projectId}/boq`" class="btn btn-primary" data-testid="to-boq"><span class="material-icons" aria-hidden="true">local_shipping</span>{{ $t('projectOrders.orderMore') }}</router-link>
    </div>
    <div v-if="loading" class="h-40 animate-pulse rounded-2xl bg-white" />
    <p v-else-if="error" class="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">{{ error }}</p>
    <div v-else-if="!rows.length" class="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center" data-testid="orders-empty">
      <span class="material-icons !text-5xl text-gray-300" aria-hidden="true">local_shipping</span>
      <p class="mt-2 font-semibold text-gray-900">{{ $t('projectOrders.emptyTitle') }}</p>
      <p class="mt-1 text-sm text-gray-500">{{ $t('projectOrders.emptyText') }}</p>
    </div>
    <!-- The shared table: search, sort and paging are its own; it stacks into cards on a phone. -->
    <div v-else data-testid="project-orders">
      <DataTable tone="plain" :columns="columns" :rows="rows" :row-test-id="(o) => `order-${o.id}`" min-width="760px" clickable @row-click="(o) => router.push(orderPath(o))">
        <template #cell-seller="{ row: o }"><span class="font-semibold text-gray-900">{{ o.seller.name }}</span></template>
        <template #cell-createdAt="{ row: o }">{{ new Date(o.createdAt).toLocaleDateString() }}</template>
        <template #cell-total="{ row: o }"><span class="font-extrabold text-primary-800">{{ money(o.total, o.currency) }}</span></template>
        <template #cell-status="{ row: o }"><OrderStatusBadge :status="o.status" /></template>
        <template #cell-actions="{ row: o }">
          <router-link :to="orderPath(o)" class="text-xs font-semibold text-primary-700 hover:underline" :data-testid="`view-order-${o.id}`">{{ tr('View') }}</router-link>
        </template>
      </DataTable>
    </div>
  </WorkspaceLayout>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import { orderApi, money } from '@/features/market/api/market.api'
import OrderStatusBadge from '@/features/market/components/OrderStatusBadge.vue'
import { constructionApi } from '../api/construction.api'
import DataTable from '@/shared/components/DataTable.vue'
import { tr } from '@/i18n/autoText'
import { pendingJoinRequest } from '@/features/workspace/pendingMembership'

// Waiting for the company admin's approval: shown, nothing can be changed.
const readOnly = computed(() => !!pendingJoinRequest.value)

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const projectId = computed(() => String(route.params.id))
const project = ref(null)
const rows = ref([])
const loading = ref(true)
const error = ref('')
// `value` is what a column is searched and sorted by when that is not the field itself.
const columns = computed(() => [
  { key: 'seller', label: t('orders.seller'), value: (o) => o.seller?.name },
  { key: 'orderNumber', label: t('orders.order'), nowrap: true },
  { key: 'items', label: t('orders.item'), value: (o) => (o.items || []).map((i) => i.title).join(', ') },
  { key: 'createdAt', label: tr('Date'), nowrap: true, value: (o) => o.createdAt || '', searchable: false },
  { key: 'total', label: t('orders.total'), align: 'right', nowrap: true, value: (o) => Number(o.total ?? 0), searchable: false },
  { key: 'status', label: t('quotes.statusLabel'), value: (o) => t(`orders.status.${o.status}`) },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])
const orderPath = (o) => `/workspace/marketplace/my-orders/${o.id}`

onMounted(async () => {
  constructionApi.getProjectById(projectId.value).then((p) => (project.value = p)).catch(() => {})
  try {
    rows.value = await orderApi.forProject(projectId.value)
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    loading.value = false
  }
})
</script>
