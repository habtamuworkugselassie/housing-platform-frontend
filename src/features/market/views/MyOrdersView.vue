<template>
  <div class="min-h-screen bg-violet-50 py-8 px-4 text-gray-900 sm:px-6">
    <div class="mx-auto max-w-5xl space-y-5">
      <PageHeader :eyebrow="$t('marketplace.eyebrow')" :title="$t('orders.myOrders')" :subtitle="$t('orders.myOrdersSubtitle')">
        <template #aside>
          <router-link :to="localized('/my/quotes')" class="rounded-full border border-gray-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-gray-50">{{ $t('quotes.myQuotes') }}</router-link>
        </template>
      </PageHeader>
      <div v-if="loading" class="h-48 animate-pulse rounded-2xl bg-white" />
      <p v-else-if="error" class="rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{{ error }}</p>
      <div v-else-if="!rows.length" class="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
        <span class="material-icons !text-5xl text-gray-300" aria-hidden="true">shopping_bag</span>
        <p class="mt-3 font-semibold">{{ $t('orders.emptyTitle') }}</p>
        <router-link :to="localized('/marketplace/products')" class="mt-2 inline-block text-sm font-semibold text-primary-700 hover:underline">{{ $t('market.backToMarket') }}</router-link>
      </div>
      <ul v-else class="space-y-3" data-testid="order-list">
        <li v-for="o in rows" :key="o.id">
          <router-link :to="localized(`/my/orders/${o.id}`)" class="flex flex-wrap items-center gap-4 rounded-2xl border border-gray-200 bg-white p-4 hover:border-primary-300">
            <div class="h-14 w-16 shrink-0 overflow-hidden rounded-lg bg-gray-100"><img v-if="o.items[0]?.imageUrl" :src="mediaUrl(o.items[0].imageUrl)" :alt="o.items[0].title" class="h-full w-full object-cover" /></div>
            <div class="min-w-0 flex-1">
              <p class="truncate font-semibold">{{ o.items[0]?.title }}</p>
              <p class="text-xs text-gray-500">{{ o.orderNumber }} · {{ o.seller.name }} · {{ new Date(o.createdAt).toLocaleDateString() }}</p>
            </div>
            <div class="text-right">
              <p class="font-extrabold text-primary-800">{{ money(o.total, o.currency) }}</p>
              <OrderStatusBadge :status="o.status" />
            </div>
          </router-link>
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import PageHeader from '@/shared/components/PageHeader.vue'
import { mediaUrl } from '@/shared/api/client'
import { orderApi, money } from '../api/market.api'
import OrderStatusBadge from '../components/OrderStatusBadge.vue'

const { t, locale } = useI18n()
const rows = ref([])
const loading = ref(true)
const error = ref('')
function localized(p) {
  return `${locale.value === 'am' ? '/am' : ''}${p}`
}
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
