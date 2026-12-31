<template>
  <WorkspaceLayout active="orders">
    <div class="space-y-5">
      <WorkspaceNav active="orders" :title="$t('seller.nav.orders')" />
      <SellerOrderTabs active="market" />
      <div v-if="stats" class="grid grid-cols-2 gap-3 sm:grid-cols-5" data-testid="stats">
        <button v-for="s in statCards" :key="s.key" type="button" class="rounded-2xl border bg-white p-4 text-left" :class="filter === s.key ? 'border-primary-400' : 'border-gray-200'" @click="filter = filter === s.key ? null : s.key">
          <p class="text-2xl font-extrabold text-primary-800">{{ s.value }}</p>
          <p class="text-xs text-gray-500">{{ s.label }}</p>
        </button>
      </div>
      <div v-if="loading" class="h-48 animate-pulse rounded-2xl bg-white" />
      <p v-else-if="error" class="rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" data-testid="error">{{ error }}</p>
      <div v-else-if="!visible.length" class="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
        <span class="material-icons !text-5xl text-gray-600" aria-hidden="true">inventory</span>
        <p class="mt-3 font-semibold">{{ $t('orders.boardEmpty') }}</p>
      </div>
      <!-- The shared table: search, sort and paging are its own; it stacks into cards on a phone. -->
      <DataTable :error="actionError" v-else tone="plain" :columns="columns" :rows="visible" :row-test-id="(o) => `row-${o.id}`" min-width="720px">
        <template #cell-orderNumber="{ row: o }">
          <router-link :to="localized(`/workspace/marketplace/orders/${o.id}`)" class="font-semibold hover:underline">{{ o.orderNumber }}</router-link>
          <p class="text-xs text-gray-500">{{ new Date(o.createdAt).toLocaleDateString() }}</p>
        </template>
        <template #cell-buyer="{ row: o }">
          {{ o.buyer?.name || o.buyer?.email }}
          <p v-if="o.buyer?.organizationName" class="text-xs text-gray-500">{{ o.buyer.organizationName }}</p>
        </template>
        <template #cell-item="{ row: o }">{{ o.items[0]?.quantity }} {{ o.items[0]?.unit || '' }} {{ o.items[0]?.title }}</template>
        <template #cell-total="{ row: o }"><span class="font-semibold text-primary-800">{{ money(o.total, o.currency) }}</span></template>
        <template #cell-payment="{ row: o }">
          <span class="text-xs">{{ $t(`orders.method.${o.paymentMethod}`) }}<br /><span class="font-semibold">{{ $t(`orders.payment.${o.paymentStatus}`) }}</span></span>
        </template>
        <template #cell-status="{ row: o }"><OrderStatusBadge :status="o.status" /></template>
        <template #cell-actions="{ row: o }">
          <div class="flex flex-wrap items-center justify-end gap-2">
            <button v-if="o.actions.includes('accept') && !readOnly" type="button" class="btn btn-primary btn-sm" :disabled="busy" :data-testid="`accept-${o.id}`" @click="act(o, () => sellerOrderApi.accept(o.id))">{{ $t('orders.accept') }}</button>
            <button v-else-if="o.actions.includes('dispatch') && !readOnly" type="button" class="rounded-full bg-violet-600 px-3 py-1 text-xs font-bold text-white" :disabled="busy" @click="act(o, () => sellerOrderApi.dispatch(o.id))">{{ $t('orders.dispatch') }}</button>
            <router-link :to="localized(`/workspace/marketplace/orders/${o.id}`)" class="text-xs font-semibold text-primary-700 hover:underline">{{ $t('seller.view') }}</router-link>
          </div>
        </template>
      </DataTable>
    </div>
  </WorkspaceLayout>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { sellerOrderApi, money } from '../api/market.api'
import OrderStatusBadge from '../components/OrderStatusBadge.vue'
import WorkspaceNav from '@/features/workspace/components/WorkspaceNav.vue'
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import SellerOrderTabs from '@/features/purchase/components/SellerOrderTabs.vue'
import DataTable from '@/shared/components/DataTable.vue'
import { tr } from '@/i18n/autoText'
import { pendingJoinRequest } from '@/features/workspace/pendingMembership'

// Waiting for the company admin's approval: shown, nothing can be changed.
const readOnly = computed(() => !!pendingJoinRequest.value)
const { t, locale } = useI18n()
const rows = ref([])
const stats = ref(null)
const loading = ref(true)
const busy = ref(false)
const error = ref('')
const actionError = ref('')
const filter = ref(null)
const visible = computed(() => rows.value.filter((o) => !filter.value || o.status === filter.value))
// `value` is what a column is searched and sorted by when that is not the field itself.
const columns = computed(() => [
  { key: 'orderNumber', label: t('orders.order') },
  { key: 'buyer', label: t('orders.buyer'), value: (o) => [o.buyer?.name || o.buyer?.email, o.buyer?.organizationName].filter(Boolean).join(' ') },
  { key: 'item', label: t('orders.item'), value: (o) => o.items[0]?.title },
  { key: 'total', label: t('orders.total'), align: 'right', nowrap: true, value: (o) => Number(o.total ?? 0), searchable: false },
  { key: 'payment', label: t('orders.paymentLabel'), value: (o) => `${t(`orders.method.${o.paymentMethod}`)} ${t(`orders.payment.${o.paymentStatus}`)}` },
  { key: 'status', label: t('quotes.statusLabel'), value: (o) => t(`orders.status.${o.status}`) },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])
const statCards = computed(() => [
  { key: 'PLACED', value: stats.value.placed, label: t('orders.status.PLACED') },
  { key: 'ACCEPTED', value: stats.value.accepted, label: t('orders.status.ACCEPTED') },
  { key: 'PAID', value: stats.value.paid, label: t('orders.status.PAID') },
  { key: 'DISPATCHED', value: stats.value.dispatched, label: t('orders.status.DISPATCHED') },
  { key: null, value: stats.value.openQuotes, label: t('quotes.openRequests') }
])
function localized(p) {
  return `${locale.value === 'am' ? '/am' : ''}${p}`
}
async function act(o, fn) {
  busy.value = true
  actionError.value = ''
  try {
    const u = await fn()
    const i = rows.value.findIndex((r) => r.id === u.id)
    if (i >= 0) rows.value[i] = u
    stats.value = await sellerOrderApi.stats()
  } catch (e) {
    // Beside the table, which stays: the page-level error would replace the whole list.
    actionError.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    busy.value = false
  }
}
onMounted(async () => {
  try {
    ;[rows.value, stats.value] = await Promise.all([sellerOrderApi.orders(), sellerOrderApi.stats()])
  } catch (e) {
    error.value = e?.response?.status === 403 ? e.response.data?.message || t('seller.notSeller') : e?.response?.data?.message || t('market.loadError')
  } finally {
    loading.value = false
  }
})
</script>
