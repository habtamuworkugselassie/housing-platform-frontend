<template>
  <WorkspaceLayout active="myQuotes">
    <div class="space-y-5">
      <WorkspaceNav active="myQuotes" :title="$t('quotes.myQuotes')" :subtitle="$t('quotes.myQuotesSubtitle')" />
      <div v-if="loading" class="h-48 animate-pulse rounded-2xl bg-white" />
      <p v-else-if="error" class="rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{{ error }}</p>
      <div v-else-if="!rows.length" class="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
        <span class="material-icons !text-5xl text-gray-300" aria-hidden="true">request_quote</span>
        <p class="mt-3 font-semibold">{{ $t('quotes.emptyTitle') }}</p>
        <p class="mt-1 text-sm text-gray-500">{{ $t('quotes.emptyText') }}</p>
      </div>
      <div v-else>
        <!-- The shared table; a row opens the request. -->
        <div data-testid="quote-list">
          <DataTable tone="plain" :columns="columns" :rows="rows" clickable :row-test-id="(q) => `request-${q.id}`" min-width="680px" @row-click="(q) => router.push(detailPath(q))">
            <template #cell-listing="{ row: q }">
              <router-link :to="detailPath(q)" class="font-semibold text-gray-900 hover:underline">{{ q.listing.title }}</router-link>
            </template>
            <template #cell-createdAt="{ row: q }">{{ new Date(q.createdAt).toLocaleDateString() }}</template>
            <template #cell-status="{ row: q }">
              <span class="rounded-full px-2 py-0.5 text-[11px] font-bold" :class="statusCls(q.status)">{{ $t(`quotes.status.${q.status}`) }}</span>
            </template>
            <template #cell-actions="{ row: q }">
              <div class="flex flex-wrap items-center justify-end gap-2">
                <router-link :to="detailPath(q)" class="text-xs font-semibold text-primary-700 hover:underline">{{ $t('seller.view') }}</router-link>
              </div>
            </template>
          </DataTable>
        </div>

        <!-- A request and its quotes open in a pop-up; closing it returns to the list. -->
        <PopUp v-if="selected" size="lg" :closeable="!busy" :close-label="$t('common.close')" testid="quote-detail" @close="closeDetail">
          <div class="space-y-4">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('quotes.request') }}</p>
            <h2 class="text-xl font-extrabold tracking-tight">{{ selected.listing.title }}</h2>
            <p class="text-sm text-gray-600">{{ selected.seller.name }}</p>
            <dl class="mt-3 grid gap-2 text-sm sm:grid-cols-2">
              <div><dt class="text-xs text-gray-500">{{ $t('quotes.quantity') }}</dt><dd class="font-semibold">{{ selected.quantity ? `${selected.quantity} ${selected.unit || ''}` : '—' }}</dd></div>
              <div><dt class="text-xs text-gray-500">{{ $t('quotes.neededBy') }}</dt><dd class="font-semibold">{{ selected.neededBy || '—' }}</dd></div>
              <div><dt class="text-xs text-gray-500">{{ $t('quotes.deliveryRegion') }}</dt><dd class="font-semibold">{{ selected.deliveryRegion || '—' }}</dd></div>
              <div><dt class="text-xs text-gray-500">{{ $t('quotes.statusLabel') }}</dt><dd class="font-semibold">{{ $t(`quotes.status.${selected.status}`) }}</dd></div>
              <div v-if="selected.message" class="sm:col-span-2"><dt class="text-xs text-gray-500">{{ $t('quotes.message') }}</dt><dd class="whitespace-pre-line">{{ selected.message }}</dd></div>
            </dl>
            <p v-if="selected.declineReason" class="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{{ selected.declineReason }}</p>
          </div>

          <div v-for="q in selected.quotes" :key="q.id" class="rounded-xl border p-4" :class="q.status === 'SENT' ? 'border-primary-300 bg-primary-50' : 'border-gray-200 opacity-80'" :data-testid="`quote-${q.id}`">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p class="text-2xl font-extrabold text-primary-800">{{ money(q.total, q.currency) }}</p>
                <p class="text-xs text-gray-600">{{ q.quantity }} × {{ money(q.unitPrice, q.currency) }} · {{ q.vatInclusive ? $t('market.vatIncl') : $t('market.vatExcl') }}</p>
                <p v-if="q.leadTimeDays != null" class="text-xs text-gray-600">{{ $t('market.leadTime') }}: {{ $t('market.leadDays', { n: q.leadTimeDays }) }}</p>
                <p v-if="q.validUntil" class="text-xs" :class="q.expired ? 'text-red-600' : 'text-gray-600'">{{ $t('quotes.validUntil', { date: q.validUntil }) }}</p>
                <p v-if="q.notes" class="mt-1 text-sm">{{ q.notes }}</p>
              </div>
              <span class="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold">{{ $t(`quotes.quoteStatus.${q.expired ? 'EXPIRED' : q.status}`) }}</span>
            </div>
            <router-link v-if="q.orderId" :to="localized(`/workspace/marketplace/my-orders/${q.orderId}`)" class="mt-2 inline-block text-sm font-semibold text-primary-700 hover:underline">{{ $t('quotes.viewOrder') }}</router-link>
            <button v-else-if="q.status === 'SENT' && !q.expired && !readOnly" type="button" class="mt-3 btn btn-primary" data-testid="accept-quote" @click="accepting = q">{{ $t('quotes.acceptAndOrder') }}</button>
          </div>

          <PopUp v-if="accepting" :title="$t('quotes.orderDetails')" :closeable="!busy" :close-label="$t('common.close')" testid="accept-popup" @close="accepting = null">
          <form class="space-y-3" data-testid="accept-form" @submit.prevent="accept">
            <label class="block text-sm"><span class="font-semibold text-gray-700">{{ $t('orders.deliveryAddress') }}</span><input v-model="form.deliveryAddress" type="text" required class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" data-testid="accept-address" /></label>
            <div class="grid gap-3 sm:grid-cols-2">
              <label class="block text-sm"><span class="font-semibold text-gray-700">{{ $t('orders.contactPhone') }}</span><input v-model="form.contactPhone" type="tel" required class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" /></label>
              <label class="block text-sm"><span class="font-semibold text-gray-700">{{ $t('orders.paymentMethod') }}</span>
                <select v-model="form.paymentMethod" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"><option v-for="m in ['ONLINE', 'BANK_TRANSFER', 'ON_DELIVERY']" :key="m" :value="m">{{ $t(`orders.method.${m}`) }}</option></select>
              </label>
            </div>
            <p v-if="actionError" class="text-sm font-medium text-red-700" role="alert">{{ actionError }}</p>
            <div class="flex justify-end gap-2">
              <button type="button" class="btn btn-outline" @click="accepting = null">{{ $t('common.cancel') }}</button>
              <button type="submit" class="btn btn-primary" :disabled="busy" data-testid="accept-submit">{{ $t('orders.placeOrder') }}</button>
            </div>
          </form>
          </PopUp>

          <p v-if="cancelError" class="text-sm text-red-600" role="alert" data-testid="quote-cancel-error">{{ cancelError }}</p>
          <div v-if="(selected.status === 'OPEN' || selected.status === 'QUOTED') && !readOnly" class="text-right">
            <button type="button" class="text-xs font-semibold text-gray-500 hover:text-red-600" :disabled="busy" @click="cancel">{{ $t('quotes.cancelRequest') }}</button>
          </div>
          </div>
        </PopUp>
      </div>
    </div>
  </WorkspaceLayout>
</template>

<script setup>
import { confirmDialog } from '@/shared/dialogs'
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import WorkspaceNav from '@/features/workspace/components/WorkspaceNav.vue'
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import PopUp from '@/shared/components/PopUp.vue'
import DataTable from '@/shared/components/DataTable.vue'
import { tr } from '@/i18n/autoText'
import { useAuthStore } from '@/features/auth'
import { orderApi, money } from '../api/market.api'
import { pendingJoinRequest } from '@/features/workspace/pendingMembership'

// Waiting for the company admin's approval: shown, nothing can be changed.
const readOnly = computed(() => !!pendingJoinRequest.value)
const route = useRoute()
const router = useRouter()
const { t, locale } = useI18n()
const auth = useAuthStore()
const rows = ref([])
const loading = ref(true)
const error = ref('')
const actionError = ref('')
const cancelError = ref('')
const busy = ref(false)
const accepting = ref(null)
const form = reactive({ deliveryAddress: '', contactPhone: auth.user?.phoneNumber || '', paymentMethod: 'ONLINE' })
const selectedId = computed(() => (route.params.id ? String(route.params.id) : null))
function closeDetail() {
  accepting.value = null
  router.push(localized('/workspace/marketplace/my-quotes'))
}
const selected = computed(() => rows.value.find((r) => r.id === selectedId.value))

function localized(p) {
  return `${locale.value === 'am' ? '/am' : ''}${p}`
}
const detailPath = (q) => localized(`/workspace/marketplace/my-quotes/${q.id}`)
// `value` is what a column is searched and sorted by when that is not the field itself.
const columns = computed(() => [
  { key: 'listing', label: t('orders.item'), value: (q) => q.listing?.title },
  { key: 'seller', label: t('orders.seller'), value: (q) => q.seller?.name },
  { key: 'quantity', label: t('quotes.quantity'), nowrap: true, value: (q) => (q.quantity ? `${q.quantity} ${q.unit || ''}`.trim() : '') },
  { key: 'createdAt', label: tr('Date'), nowrap: true, searchable: false },
  { key: 'status', label: t('quotes.statusLabel'), value: (q) => t(`quotes.status.${q.status}`) },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])
function statusCls(s) {
  return { OPEN: 'bg-amber-100 text-amber-800', QUOTED: 'bg-primary-100 text-primary-800', ACCEPTED: 'bg-green-100 text-green-800', DECLINED: 'bg-red-100 text-red-800', CANCELLED: 'bg-gray-200 text-gray-700', EXPIRED: 'bg-gray-200 text-gray-700' }[s] || ''
}
function replace(q) {
  const i = rows.value.findIndex((r) => r.id === q.id)
  if (i >= 0) rows.value[i] = q
}
async function accept() {
  busy.value = true
  actionError.value = ''
  try {
    const o = await orderApi.acceptQuote(selected.value.id, accepting.value.id, { paymentMethod: form.paymentMethod, deliveryAddress: form.deliveryAddress, contactPhone: form.contactPhone, deliveryRegion: selected.value.deliveryRegion || undefined })
    router.push({ path: localized(`/workspace/marketplace/my-orders/${o.id}`), query: { created: '1' } })
  } catch (e) {
    actionError.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    busy.value = false
  }
}
async function cancel() {
  if (!await confirmDialog(t('quotes.confirmCancel'))) return
  busy.value = true
  cancelError.value = ''
  try {
    replace(await orderApi.cancelQuote(selected.value.id))
  } catch (e) {
    cancelError.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    busy.value = false
  }
}
watch(selectedId, () => {
  accepting.value = null
  cancelError.value = ''
})
onMounted(async () => {
  try {
    rows.value = await orderApi.myQuotes()
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    loading.value = false
  }
})
</script>
