<template>
  <div class="space-y-3" data-testid="order-actions">
    <!-- Buyer: pay online -->
    <div v-if="has('pay')" class="rounded-xl border border-primary-200 bg-primary-50 p-4">
      <p class="font-semibold">{{ $t('orders.payNow') }}</p>
      <p class="mt-1 text-xs text-gray-600">{{ $t('orders.payNowText', { amount: money(order.total, order.currency) }) }}</p>
      <p v-if="order.onlineMaxPerPayment && order.total > order.onlineMaxPerPayment" class="mt-1 text-xs font-semibold text-amber-700">{{ $t('orders.overOnlineLimit', { max: money(order.onlineMaxPerPayment, order.currency) }) }}</p>
      <div class="mt-3 flex flex-wrap items-center gap-2">
        <select v-model="method" class="rounded-lg border border-gray-300 px-3 py-2 text-sm" :aria-label="$t('orders.paymentMethod')">
          <option :value="null">{{ $t('orders.anyMethod') }}</option>
          <option v-for="m in order.onlineMethods" :key="m" :value="m">{{ $t(`purchase.deposit.methods.${m}.label`) }}</option>
        </select>
        <button type="button" class="rounded-full bg-primary-600 px-5 py-2 text-sm font-bold text-white hover:bg-primary-700 disabled:opacity-50" :disabled="busy || !order.checkoutAvailable" data-testid="pay" @click="pay">{{ $t('orders.payOnline') }}</button>
        <a v-if="order.checkoutUrl" :href="order.checkoutUrl" class="text-xs font-semibold text-primary-700 hover:underline">{{ $t('purchase.deposit.resume') }}</a>
      </div>
      <p v-if="!order.checkoutAvailable" class="mt-2 text-xs text-gray-500">{{ $t('orders.onlineUnavailable') }}</p>
    </div>

    <!-- Buyer: bank transfer -->
    <div v-if="has('uploadSlip')" class="rounded-xl border border-gray-200 bg-white p-4">
      <p class="font-semibold">{{ $t('orders.transferTitle') }}</p>
      <dl v-if="order.bankAccount" class="mt-2 grid gap-1 text-sm sm:grid-cols-2">
        <div><dt class="text-xs text-gray-500">{{ $t('orders.bankName') }}</dt><dd class="font-semibold">{{ order.bankAccount.bankName }}</dd></div>
        <div><dt class="text-xs text-gray-500">{{ $t('orders.bankAccount') }}</dt><dd class="font-semibold">{{ order.bankAccount.accountNumber }}</dd></div>
        <div v-if="order.bankAccount.accountName"><dt class="text-xs text-gray-500">{{ $t('orders.bankHolder') }}</dt><dd class="font-semibold">{{ order.bankAccount.accountName }}</dd></div>
        <div><dt class="text-xs text-gray-500">{{ $t('orders.transferReference') }}</dt><dd class="font-semibold">{{ order.transferReference }}</dd></div>
      </dl>
      <p v-else class="mt-1 text-xs text-gray-500">{{ $t('orders.transferNoAccount') }}</p>
      <p v-if="order.paymentStatus === 'SUBMITTED'" class="mt-2 text-xs font-semibold text-amber-700">{{ $t('orders.slipSubmitted') }}</p>
      <div class="mt-3 flex flex-wrap items-center gap-2">
        <input type="file" accept="application/pdf,image/jpeg,image/png" class="text-xs" data-testid="slip-file" @change="onSlip" />
        <input v-model="reference" type="text" class="rounded-lg border border-gray-300 px-3 py-1.5 text-sm" :placeholder="$t('orders.transferRefHint')" />
        <button type="button" class="rounded-full bg-primary-600 px-4 py-1.5 text-xs font-bold text-white disabled:opacity-50" :disabled="busy || !slip" data-testid="slip-upload" @click="upload">{{ $t('orders.uploadSlip') }}</button>
      </div>
    </div>

    <!-- Buyer: delivery -->
    <div v-if="has('confirmDelivery')" class="rounded-xl border border-teal-200 bg-teal-50 p-4">
      <p class="font-semibold">{{ $t('orders.deliveryTitle') }}</p>
      <p class="mt-1 text-xs text-gray-600">{{ $t('orders.deliveryText') }}</p>
      <button type="button" class="mt-3 rounded-full bg-teal-600 px-5 py-2 text-sm font-bold text-white hover:bg-teal-700 disabled:opacity-50" :disabled="busy" data-testid="confirm-delivery" @click="act(() => orderApi.confirmDelivery(order.id))">{{ $t('orders.confirmDelivery') }}</button>
    </div>

    <!-- Seller -->
    <div v-if="has('accept') || has('reject') || has('dispatch') || has('confirmPayment') || has('adminCancel')" class="rounded-xl border border-gray-200 bg-white p-4">
      <p class="font-semibold">{{ $t('orders.sellerActions') }}</p>
      <textarea v-model="note" rows="2" class="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" :placeholder="$t('orders.noteHint')" data-testid="action-note" />
      <div class="mt-2 flex flex-wrap gap-2">
        <button v-if="has('accept')" type="button" class="rounded-full bg-primary-600 px-4 py-1.5 text-xs font-bold text-white disabled:opacity-50" :disabled="busy" data-testid="accept" @click="act(() => sellerOrderApi.accept(order.id, note))">{{ $t('orders.accept') }}</button>
        <button v-if="has('confirmPayment')" type="button" class="rounded-full bg-indigo-600 px-4 py-1.5 text-xs font-bold text-white disabled:opacity-50" :disabled="busy" data-testid="confirm-payment" @click="act(() => (admin ? adminOrderApi : sellerOrderApi).confirmPayment(order.id, note))">{{ $t('orders.confirmPayment') }}</button>
        <button v-if="has('dispatch')" type="button" class="rounded-full bg-violet-600 px-4 py-1.5 text-xs font-bold text-white disabled:opacity-50" :disabled="busy" data-testid="dispatch" @click="act(() => sellerOrderApi.dispatch(order.id, note))">{{ $t('orders.dispatch') }}</button>
        <button v-if="has('reject')" type="button" class="rounded-full border border-red-300 px-4 py-1.5 text-xs font-bold text-red-700 disabled:opacity-50" :disabled="busy" data-testid="reject" @click="confirmThen(() => sellerOrderApi.reject(order.id, note), $t('orders.confirmReject'))">{{ $t('orders.reject') }}</button>
        <button v-if="has('adminCancel')" type="button" class="rounded-full border border-red-300 px-4 py-1.5 text-xs font-bold text-red-700 disabled:opacity-50" :disabled="busy" @click="confirmThen(() => adminOrderApi.cancel(order.id, note), $t('orders.confirmCancel'))">{{ $t('orders.cancel') }}</button>
      </div>
      <a v-if="order.hasSlip" :href="slipHref" target="_blank" rel="noopener" class="mt-2 inline-block text-xs font-semibold text-primary-700 hover:underline">{{ $t('orders.viewSlip', { name: order.slipFileName || 'receipt' }) }}</a>
    </div>

    <!-- Buyer: cancel -->
    <div v-if="has('cancel')" class="text-right">
      <button type="button" class="text-xs font-semibold text-gray-500 hover:text-red-600" :disabled="busy" data-testid="cancel" @click="confirmThen(() => orderApi.cancel(order.id), $t('orders.confirmCancel'))">{{ $t('orders.cancelOrder') }}</button>
    </div>

    <p v-if="error" class="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">{{ error }}</p>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { orderApi, sellerOrderApi, adminOrderApi, money } from '../api/market.api'

const props = defineProps({
  order: { type: Object, required: true },
  admin: { type: Boolean, default: false },
  navigate: { type: Function, default: (url) => window.location.assign(url) }
})
const emit = defineEmits(['updated'])
const { t } = useI18n()
const busy = ref(false)
const error = ref('')
const note = ref('')
const reference = ref('')
const slip = ref(null)
const method = ref(null)

const slipHref = computed(() => (props.admin ? `/api/v1/admin/market/orders/${props.order.id}/slip` : sellerOrderApi.slipUrl(props.order.id)))

function has(a) {
  return props.order.actions?.includes(a)
}
async function act(fn) {
  busy.value = true
  error.value = ''
  try {
    const updated = await fn()
    note.value = ''
    emit('updated', updated)
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    busy.value = false
  }
}
function confirmThen(fn, msg) {
  if (window.confirm(msg)) act(fn)
}
function onSlip(e) {
  slip.value = e.target.files?.[0] || null
}
function upload() {
  act(() => orderApi.uploadSlip(props.order.id, slip.value, reference.value))
}
async function pay() {
  busy.value = true
  error.value = ''
  try {
    const c = await orderApi.checkout(props.order.id, method.value)
    if (c.checkoutUrl) props.navigate(c.checkoutUrl)
    else emit('updated', await orderApi.one(props.order.id))
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    busy.value = false
  }
}
</script>
