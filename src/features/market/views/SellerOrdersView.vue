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
      <template v-else>
      <ul class="space-y-3 md:hidden" data-testid="board-cards">
        <li v-for="o in visible" :key="o.id" class="rounded-2xl border border-gray-200 bg-white p-4">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <router-link :to="localized(`/workspace/marketplace/orders/${o.id}`)" class="font-semibold hover:underline">{{ o.orderNumber }}</router-link>
              <p class="text-xs text-gray-500">{{ new Date(o.createdAt).toLocaleDateString() }} · {{ o.buyer?.name || o.buyer?.email }}<span v-if="o.buyer?.organizationName"> · {{ o.buyer.organizationName }}</span></p>
            </div>
            <OrderStatusBadge :status="o.status" />
          </div>
          <p class="mt-2 text-sm">{{ o.items[0]?.quantity }} {{ o.items[0]?.unit || '' }} {{ o.items[0]?.title }}</p>
          <div class="mt-2 flex flex-wrap items-center justify-between gap-2">
            <p class="font-extrabold text-primary-800">{{ money(o.total, o.currency) }}</p>
            <p class="text-xs text-gray-600">{{ $t(`orders.method.${o.paymentMethod}`) }} · <span class="font-semibold">{{ $t(`orders.payment.${o.paymentStatus}`) }}</span></p>
          </div>
          <div class="mt-3 flex flex-wrap gap-2">
            <button v-if="o.actions.includes('accept')" type="button" class="btn btn-primary btn-sm" :disabled="busy" @click="act(o, () => sellerOrderApi.accept(o.id))">{{ $t('orders.accept') }}</button>
            <button v-else-if="o.actions.includes('dispatch')" type="button" class="rounded-full bg-violet-600 px-4 py-1.5 text-xs font-bold text-white" :disabled="busy" @click="act(o, () => sellerOrderApi.dispatch(o.id))">{{ $t('orders.dispatch') }}</button>
            <router-link :to="localized(`/workspace/marketplace/orders/${o.id}`)" class="btn btn-outline btn-sm">{{ $t('seller.view') }}</router-link>
          </div>
        </li>
      </ul>
      <div class="hidden overflow-x-auto rounded-2xl border border-gray-200 bg-white md:block">
        <table class="w-full min-w-[720px] text-sm" data-testid="board">
          <thead class="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
            <tr><th class="p-3 text-left">{{ $t('orders.order') }}</th><th class="p-3 text-left">{{ $t('orders.buyer') }}</th><th class="p-3 text-left">{{ $t('orders.item') }}</th><th class="p-3 text-right">{{ $t('orders.total') }}</th><th class="p-3 text-left">{{ $t('orders.paymentLabel') }}</th><th class="p-3 text-left">{{ $t('quotes.statusLabel') }}</th><th class="p-3"></th></tr>
          </thead>
          <tbody>
            <tr v-for="o in visible" :key="o.id" class="border-t border-gray-100" :data-testid="`row-${o.id}`">
              <td class="p-3"><router-link :to="localized(`/workspace/marketplace/orders/${o.id}`)" class="font-semibold hover:underline">{{ o.orderNumber }}</router-link><p class="text-xs text-gray-500">{{ new Date(o.createdAt).toLocaleDateString() }}</p></td>
              <td class="p-3">{{ o.buyer?.name || o.buyer?.email }}<p v-if="o.buyer?.organizationName" class="text-xs text-gray-500">{{ o.buyer.organizationName }}</p></td>
              <td class="p-3">{{ o.items[0]?.quantity }} {{ o.items[0]?.unit || '' }} {{ o.items[0]?.title }}</td>
              <td class="p-3 text-right font-semibold text-primary-800">{{ money(o.total, o.currency) }}</td>
              <td class="p-3 text-xs">{{ $t(`orders.method.${o.paymentMethod}`) }}<br /><span class="font-semibold">{{ $t(`orders.payment.${o.paymentStatus}`) }}</span></td>
              <td class="p-3"><OrderStatusBadge :status="o.status" /></td>
              <td class="p-3 text-right">
                <button v-if="o.actions.includes('accept')" type="button" class="btn btn-primary btn-sm" :disabled="busy" :data-testid="`accept-${o.id}`" @click="act(o, () => sellerOrderApi.accept(o.id))">{{ $t('orders.accept') }}</button>
                <button v-else-if="o.actions.includes('dispatch')" type="button" class="rounded-full bg-violet-600 px-3 py-1 text-xs font-bold text-white" :disabled="busy" @click="act(o, () => sellerOrderApi.dispatch(o.id))">{{ $t('orders.dispatch') }}</button>
                <router-link v-else :to="localized(`/workspace/marketplace/orders/${o.id}`)" class="text-xs font-semibold text-primary-700 hover:underline">{{ $t('seller.view') }}</router-link>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      </template>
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

const { t, locale } = useI18n()
const rows = ref([])
const stats = ref(null)
const loading = ref(true)
const busy = ref(false)
const error = ref('')
const filter = ref(null)
const visible = computed(() => rows.value.filter((o) => !filter.value || o.status === filter.value))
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
  try {
    const u = await fn()
    const i = rows.value.findIndex((r) => r.id === u.id)
    if (i >= 0) rows.value[i] = u
    stats.value = await sellerOrderApi.stats()
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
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
