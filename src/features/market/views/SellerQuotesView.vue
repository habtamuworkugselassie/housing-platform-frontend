<template>
  <WorkspaceLayout active="quotes">
    <div class="space-y-5">
      <WorkspaceNav active="quotes" :title="$t('seller.nav.quotes')" />
      <div v-if="loading" class="h-48 animate-pulse rounded-2xl bg-white" />
      <p v-else-if="error" class="rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" data-testid="error">{{ error }}</p>
      <div v-else-if="!rows.length" class="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
        <span class="material-icons !text-5xl text-gray-300" aria-hidden="true">request_quote</span>
        <p class="mt-3 font-semibold">{{ $t('quotes.inboxEmpty') }}</p>
      </div>
      <div v-else>
        <ul class="space-y-2" data-testid="inbox">
          <li v-for="q in rows" :key="q.id">
            <button type="button" class="w-full rounded-2xl border bg-white p-4 text-left" :class="q.id === selectedId ? 'border-primary-400' : 'border-gray-200 hover:border-primary-300'" @click="selectedId = q.id">
              <div class="flex items-center justify-between gap-2">
                <p class="truncate font-semibold">{{ q.listing.title }}</p>
                <span class="rounded-full px-2 py-0.5 text-[11px] font-bold" :class="q.status === 'OPEN' ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-gray-700'">{{ $t(`quotes.status.${q.status}`) }}</span>
              </div>
              <p class="text-xs text-gray-500">{{ q.buyer?.name || q.buyer?.email }} · {{ q.quantity ? `${q.quantity} ${q.unit || ''}` : '' }} · {{ new Date(q.createdAt).toLocaleDateString() }}</p>
            </button>
          </li>
        </ul>

        <!-- A request opens in a pop-up: beside the inbox it fell below the whole list on a phone. -->
        <PopUp v-if="selected" size="lg" :closeable="!busy" :close-label="$t('common.close')" testid="request-detail" @close="selectedId = null">
          <div class="space-y-4">
          <div>
            <h2 class="text-xl font-extrabold tracking-tight">{{ selected.listing.title }}</h2>
            <dl class="mt-3 grid gap-2 text-sm sm:grid-cols-2">
              <div><dt class="text-xs text-gray-500">{{ $t('orders.buyer') }}</dt><dd class="font-semibold">{{ selected.buyer?.name || '—' }}<span v-if="selected.buyer?.organizationName" class="font-normal text-gray-600"> · {{ selected.buyer.organizationName }}</span></dd></div>
              <div><dt class="text-xs text-gray-500">{{ $t('common.contact') }}</dt><dd class="font-semibold"><a :href="`mailto:${selected.buyer?.email}`" class="text-primary-700 hover:underline">{{ selected.buyer?.email }}</a> <span v-if="selected.buyer?.phone">· {{ selected.buyer.phone }}</span></dd></div>
              <div><dt class="text-xs text-gray-500">{{ $t('quotes.quantity') }}</dt><dd class="font-semibold">{{ selected.quantity ? `${selected.quantity} ${selected.unit || ''}` : '—' }}</dd></div>
              <div><dt class="text-xs text-gray-500">{{ $t('quotes.neededBy') }}</dt><dd class="font-semibold">{{ selected.neededBy || '—' }}</dd></div>
              <div><dt class="text-xs text-gray-500">{{ $t('quotes.deliveryRegion') }}</dt><dd class="font-semibold">{{ selected.deliveryRegion || '—' }}</dd></div>
              <div v-if="selected.message" class="sm:col-span-2"><dt class="text-xs text-gray-500">{{ $t('quotes.message') }}</dt><dd class="whitespace-pre-line">{{ selected.message }}</dd></div>
            </dl>
          </div>

          <div v-for="q in selected.quotes" :key="q.id" class="rounded-xl border border-gray-200 p-3 text-sm" :class="{ 'opacity-60': q.status !== 'SENT' && q.status !== 'ACCEPTED' }">
            <p class="font-semibold">{{ money(q.total, q.currency) }} <span class="text-xs font-normal text-gray-500">({{ q.quantity }} × {{ money(q.unitPrice, q.currency) }})</span> · {{ $t(`quotes.quoteStatus.${q.status}`) }}</p>
            <router-link v-if="q.orderId" :to="localized(`/workspace/marketplace/orders/${q.orderId}`)" class="text-xs font-semibold text-primary-700 hover:underline">{{ $t('quotes.viewOrder') }}</router-link>
          </div>

          <form v-if="selected.status === 'OPEN' || selected.status === 'QUOTED'" class="space-y-3 rounded-xl border border-primary-200 bg-primary-50 p-4" data-testid="quote-form" @submit.prevent="send">
            <p class="font-semibold">{{ selected.status === 'QUOTED' ? $t('quotes.requote') : $t('quotes.sendQuote') }}</p>
            <div class="grid gap-3 sm:grid-cols-3">
              <label class="block text-sm"><span class="font-semibold text-gray-700">{{ $t('quotes.unitPrice') }} ({{ selected.listing.currency }})</span><input v-model.number="form.unitPrice" type="number" min="0.01" step="any" required class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" data-testid="unit-price" /></label>
              <label class="block text-sm"><span class="font-semibold text-gray-700">{{ $t('quotes.quantity') }}</span><input v-model.number="form.quantity" type="number" min="0.01" step="any" required class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" /></label>
              <label class="block text-sm"><span class="font-semibold text-gray-700">{{ $t('market.leadTime') }}</span><input v-model.number="form.leadTimeDays" type="number" min="0" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" /></label>
              <label class="block text-sm"><span class="font-semibold text-gray-700">{{ $t('quotes.validUntilLabel') }}</span><input v-model="form.validUntil" type="date" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" /></label>
              <label class="flex items-center gap-2 text-sm sm:pt-6"><input v-model="form.vatInclusive" type="checkbox" /> {{ $t('seller.vatInclusive') }}</label>
            </div>
            <label class="block text-sm"><span class="font-semibold text-gray-700">{{ $t('orders.notes') }}</span><textarea v-model="form.notes" rows="2" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" /></label>
            <p class="text-sm">{{ $t('quotes.total') }}: <strong>{{ money((form.unitPrice || 0) * (form.quantity || 0), selected.listing.currency) }}</strong></p>
            <p v-if="actionError" class="text-sm font-medium text-red-700" role="alert">{{ actionError }}</p>
            <div class="flex flex-wrap justify-end gap-2">
              <button type="button" class="btn btn-danger" :disabled="busy" @click="decline">{{ $t('quotes.decline') }}</button>
              <button type="submit" class="btn btn-primary" :disabled="busy" data-testid="send-quote">{{ $t('quotes.send') }}</button>
            </div>
          </form>
          </div>
        </PopUp>
      </div>
    </div>
  </WorkspaceLayout>
</template>

<script setup>
import { promptDialog } from '@/shared/dialogs'
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { sellerOrderApi, money } from '../api/market.api'
import WorkspaceNav from '@/features/workspace/components/WorkspaceNav.vue'
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import PopUp from '@/shared/components/PopUp.vue'

const { t, locale } = useI18n()
const rows = ref([])
const loading = ref(true)
const error = ref('')
const actionError = ref('')
const busy = ref(false)
const selectedId = ref(null)
const selected = computed(() => rows.value.find((r) => r.id === selectedId.value))
const form = reactive({ unitPrice: null, quantity: null, leadTimeDays: null, validUntil: '', vatInclusive: true, notes: '' })

function localized(p) {
  return `${locale.value === 'am' ? '/am' : ''}${p}`
}
function replace(q) {
  const i = rows.value.findIndex((r) => r.id === q.id)
  if (i >= 0) rows.value[i] = q
}
watch(selected, (q) => {
  if (!q) return
  form.unitPrice = q.listing.unitPrice || null
  form.quantity = q.quantity || null
  form.vatInclusive = q.listing.vatInclusive
  form.leadTimeDays = null
  form.validUntil = ''
  form.notes = ''
})
async function send() {
  busy.value = true
  actionError.value = ''
  try {
    replace(await sellerOrderApi.sendQuote(selected.value.id, { unitPrice: form.unitPrice, quantity: form.quantity, vatInclusive: form.vatInclusive, leadTimeDays: form.leadTimeDays || null, validUntil: form.validUntil || null, notes: form.notes || undefined }))
  } catch (e) {
    actionError.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    busy.value = false
  }
}
async function decline() {
  const reason = await promptDialog(t('quotes.declineReason'))
  if (reason === null) return
  busy.value = true
  try {
    replace(await sellerOrderApi.declineQuote(selected.value.id, reason || undefined))
  } catch (e) {
    actionError.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    busy.value = false
  }
}
onMounted(async () => {
  try {
    rows.value = await sellerOrderApi.quotes()
  } catch (e) {
    error.value = e?.response?.status === 403 ? e.response.data?.message || t('seller.notSeller') : e?.response?.data?.message || t('market.loadError')
  } finally {
    loading.value = false
  }
})
</script>
