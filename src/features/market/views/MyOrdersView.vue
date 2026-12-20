<template>
  <WorkspaceLayout active="myOrders">
    <div class="space-y-5">
      <WorkspaceNav active="myOrders" :title="$t('orders.myOrders')" :subtitle="$t('orders.myOrdersSubtitle')" />
      <div v-if="loading" class="h-48 animate-pulse rounded-2xl bg-white" />
      <p v-else-if="error" class="rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{{ error }}</p>
      <div v-else-if="!rows.length" class="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
        <span class="material-icons !text-5xl text-gray-300" aria-hidden="true">shopping_bag</span>
        <p class="mt-3 font-semibold">{{ $t('orders.emptyTitle') }}</p>
        <router-link :to="localized('/marketplace/products')" class="mt-2 inline-block text-sm font-semibold text-primary-700 hover:underline">{{ $t('market.backToMarket') }}</router-link>
      </div>
      <!-- The shared table; a row opens the order. -->
      <div v-else data-testid="order-list">
        <DataTable tone="plain" :columns="columns" :rows="rows" clickable :row-test-id="(o) => `order-${o.id}`" min-width="720px" @row-click="(o) => router.push(detailPath(o))">
          <template #cell-item="{ row: o }">
            <div class="flex items-center gap-3">
              <div class="h-12 w-14 shrink-0 overflow-hidden rounded-lg bg-gray-100"><img v-if="o.items[0]?.imageUrl" :src="thumbUrl(o.items[0].imageUrl, 320)" :alt="o.items[0].title" class="h-full w-full object-cover" /></div>
              <router-link :to="detailPath(o)" class="font-semibold text-gray-900 hover:underline">{{ o.items[0]?.title }}</router-link>
            </div>
          </template>
          <template #cell-createdAt="{ row: o }">{{ new Date(o.createdAt).toLocaleDateString() }}</template>
          <template #cell-total="{ row: o }"><span class="font-extrabold text-primary-800">{{ money(o.total, o.currency) }}</span></template>
          <template #cell-status="{ row: o }"><OrderStatusBadge :status="o.status" /></template>
          <template #cell-actions="{ row: o }">
            <div class="flex flex-wrap items-center justify-end gap-2">
              <router-link :to="detailPath(o)" class="text-xs font-semibold text-primary-700 hover:underline">{{ $t('seller.view') }}</router-link>
            </div>
          </template>
        </DataTable>
      </div>
    </div>
  </WorkspaceLayout>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import DataTable from '@/shared/components/DataTable.vue'
import { tr } from '@/i18n/autoText'
import WorkspaceNav from '@/features/workspace/components/WorkspaceNav.vue'
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import { thumbUrl } from '@/shared/api/client'
import { orderApi, money } from '../api/market.api'
import OrderStatusBadge from '../components/OrderStatusBadge.vue'

const router = useRouter()
const { t, locale } = useI18n()
const rows = ref([])
const loading = ref(true)
const error = ref('')
function localized(p) {
  return `${locale.value === 'am' ? '/am' : ''}${p}`
}
const detailPath = (o) => localized(`/workspace/marketplace/my-orders/${o.id}`)
// `value` is what a column is searched and sorted by when that is not the field itself.
const columns = computed(() => [
  { key: 'item', label: t('orders.item'), value: (o) => o.items[0]?.title },
  { key: 'orderNumber', label: t('orders.order'), nowrap: true },
  { key: 'seller', label: t('orders.seller'), value: (o) => o.seller?.name },
  { key: 'createdAt', label: tr('Date'), nowrap: true, searchable: false },
  { key: 'total', label: t('orders.total'), align: 'right', nowrap: true, value: (o) => Number(o.total ?? 0), searchable: false },
  { key: 'status', label: t('quotes.statusLabel'), value: (o) => t(`orders.status.${o.status}`) },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])
onMounted(async () => {
  try {
    rows.value = await orderApi.mine()
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    loading.value = false
  }
})
</script>
