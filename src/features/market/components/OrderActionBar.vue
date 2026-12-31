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
        <button type="button" class="btn btn-primary" :disabled="busy || !order.checkoutAvailable" data-testid="pay" @click="pay">{{ $t('orders.payOnline') }}</button>
        <a v-if="order.checkoutUrl" :href="order.checkoutUrl" class="text-xs font-semibold text-primary-700 hover:underline">{{ $t('purchase.deposit.resume') }}</a>
      </div>
      <p v-if="!order.checkoutAvailable" class="mt-2 text-xs text-gray-500">{{ $t('orders.onlineUnavailable') }}</p>
    </div>

    <!-- Buyer: bank transfer -->
    <div v-if="has('uploadSlip')" class="rounded-xl border border-gray-200 bg-white p-4">
      <p class="font-semibold">{{ $t('orders.transferTitle') }}</p>
      <p v-if="order.paidTo" class="mt-1 text-xs text-gray-600" data-testid="order-paid-to">{{ $tr(order.paidTo === 'PLATFORM' ? 'You reported this transfer as sent to Ethio Build Connect, who will confirm it.' : 'You reported this transfer as sent to the seller, who will confirm it.') }}</p>
      <p v-else class="mt-1 text-xs text-gray-500">Send the transfer to the seller or to Ethio Build Connect, then upload the receipt and say which.</p>
      <p v-if="order.paymentStatus === 'SUBMITTED'" class="mt-2 text-xs font-semibold text-amber-700">{{ $t('orders.slipSubmitted') }}</p>
      <!-- The receipt is sent from a pop-up; a failure is shown there. -->
      <div class="mt-3">
        <PopUpForm ref="slipForm" :label="$t('orders.uploadSlip')" :title="$t('orders.uploadSlip')" testid="slip" size="md" button-class="btn btn-primary btn-sm" :disabled="busy" :closeable="!busy" @open="formOpened('slip')" @close="formClosed">
          <form class="space-y-3" novalidate @submit.prevent="slip && upload()">
            <p class="text-xs text-gray-600">{{ $t('orders.transferReference') }}: <span class="font-semibold">{{ order.transferReference }}</span></p>
            <TransferRecipientPicker v-model="paidTo" :seller-account="order.sellerBankAccount" :platform-account="order.bankAccount" :reference="order.transferReference" />
            <input type="file" accept="application/pdf,image/jpeg,image/png" class="block w-full text-xs" data-testid="slip-file" @change="onSlip" />
            <input v-model="reference" type="text" class="w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm" :placeholder="$t('orders.transferRefHint')" :aria-label="$t('orders.transferRefHint')" data-testid="slip-reference" />
            <button type="submit" class="btn btn-primary btn-sm" :disabled="busy || !slip" data-testid="slip-upload">{{ $t('orders.uploadSlip') }}</button>
            <p v-if="error" class="text-xs text-red-600" role="alert" data-testid="slip-error">{{ error }}</p>
          </form>
        </PopUpForm>
      </div>
    </div>

    <!-- Buyer: delivery -->
    <div v-if="has('confirmDelivery')" class="rounded-xl border border-teal-200 bg-teal-50 p-4">
      <p class="font-semibold">{{ $t('orders.deliveryTitle') }}</p>
      <p class="mt-1 text-xs text-gray-600">{{ $t('orders.deliveryText') }}</p>
      <button type="button" class="mt-3 rounded-full bg-teal-600 px-5 py-2 text-sm font-bold text-white hover:bg-teal-700 disabled:opacity-50" :disabled="busy" data-testid="confirm-delivery" @click="act(() => orderApi.confirmDelivery(order.id))">{{ $t('orders.confirmDelivery') }}</button>
    </div>

    <!-- Buyer: return delivered goods, inside the seller's return window -->
    <div v-if="has('requestReturn')" class="rounded-xl border border-gray-200 bg-white p-4" data-testid="return-request">
      <p class="font-semibold">{{ $t('sales.return.title') }}</p>
      <p class="mt-1 text-xs text-gray-600">{{ $t('sales.return.policy', { days: order.returnWindowDays, date: day(order.returnWindowEndsAt) }) }}</p>
      <button type="button" class="mt-3 rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50" data-testid="return-open" @click="returning = true">{{ $t('sales.return.request') }}</button>
      <PopUp v-if="returning" :title="$t('sales.return.request')" :closeable="!busy" :close-label="$t('common.close')" testid="return-popup" @close="returning = false">
      <form class="space-y-2" novalidate @submit.prevent="reason.trim() && act(() => orderApi.requestReturn(order.id, reason.trim()))">
        <label for="return-reason" class="block text-xs font-medium text-gray-700">{{ $t('sales.return.reason') }}</label>
        <textarea id="return-reason" v-model="reason" rows="2" maxlength="2000" class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" data-testid="return-reason" />
        <button type="submit" class="btn btn-primary btn-sm" :disabled="busy || !reason.trim()" data-testid="return-submit">{{ $t('sales.return.submit') }}</button>
        <p v-if="error" class="text-xs text-red-600" role="alert">{{ error }}</p>
      </form>
      </PopUp>
    </div>

    <!-- Seller: decide a return, then confirm the goods are back -->
    <div v-if="has('decideReturn')" class="rounded-xl border border-amber-200 bg-amber-50 p-4" data-testid="return-decide">
      <p class="font-semibold">{{ $t('sales.return.state.REQUESTED') }}</p>
      <p class="mt-1 text-xs uppercase tracking-wide text-gray-500">{{ $t('sales.return.buyerReason') }}</p>
      <p class="whitespace-pre-line text-sm text-gray-800">{{ order.returnReason }}</p>
      <!-- Approving or declining happens in a pop-up; a failure is shown there. -->
      <div class="mt-2">
        <PopUpForm ref="decideForm" :label="$t('sales.return.decide')" :title="$t('sales.return.state.REQUESTED')" testid="return-decide" size="md" button-class="btn btn-primary btn-sm" :disabled="busy" :closeable="!busy" @open="formOpened('decide')" @close="formClosed">
          <p class="text-xs uppercase tracking-wide text-gray-500">{{ $t('sales.return.buyerReason') }}</p>
          <p class="whitespace-pre-line text-sm text-gray-800">{{ order.returnReason }}</p>
          <textarea v-model="reason" rows="3" maxlength="2000" class="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" :placeholder="$t('sales.return.declineReason')" :aria-label="$t('sales.return.declineReason')" data-testid="return-note" />
          <div class="mt-2 flex flex-wrap gap-2">
            <button type="button" class="btn btn-primary btn-sm" :disabled="busy" data-testid="return-approve" @click="act(() => sellerOrderApi.approveReturn(order.id, reason.trim() || undefined))">{{ $t('sales.return.approve') }}</button>
            <button type="button" class="btn btn-danger btn-sm" :disabled="busy || !reason.trim()" data-testid="return-decline" @click="act(() => sellerOrderApi.declineReturn(order.id, reason.trim()))">{{ $t('sales.return.decline') }}</button>
          </div>
          <p v-if="error" class="mt-2 text-xs text-red-600" role="alert" data-testid="return-decide-error">{{ error }}</p>
        </PopUpForm>
      </div>
    </div>
    <div v-if="has('confirmReturnReceived')" class="rounded-xl border border-teal-200 bg-teal-50 p-4">
      <p class="font-semibold">{{ $t('sales.return.state.APPROVED') }}</p>
      <p class="mt-1 text-xs text-gray-600">{{ $t('sales.return.receivedHelp') }}</p>
      <button type="button" class="mt-3 rounded-full bg-teal-600 px-5 py-2 text-sm font-bold text-white hover:bg-teal-700 disabled:opacity-50" :disabled="busy" data-testid="return-received" @click="act(() => sellerOrderApi.returnReceived(order.id))">{{ $t('sales.return.received') }}</button>
    </div>

    <!-- Seller: cancel an order the buyer already paid for; everything is refunded -->
    <div v-if="has('sellerCancel')" class="rounded-xl border border-red-200 bg-red-50 p-4" data-testid="seller-cancel">
      <button type="button" class="text-sm font-semibold text-red-700 hover:underline" data-testid="seller-cancel-open" @click="withdrawing = true">{{ $t('sales.withdraw.action') }}</button>
      <PopUp v-if="withdrawing" :title="$t('sales.withdraw.action')" :closeable="!busy" :close-label="$t('common.close')" testid="seller-cancel-popup" @close="withdrawing = false">
      <form class="space-y-2" novalidate @submit.prevent="reason.trim() && act(() => sellerOrderApi.reject(order.id, reason.trim()))">
        <p class="text-xs text-red-900">{{ $t('sales.withdraw.help') }}</p>
        <label for="seller-cancel-reason" class="block text-xs font-medium text-gray-700">{{ $t('sales.withdraw.reason') }} <span class="text-red-600">*</span></label>
        <textarea id="seller-cancel-reason" v-model="reason" rows="2" maxlength="500" class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" data-testid="seller-cancel-reason" />
        <button type="submit" class="btn btn-danger btn-sm" :disabled="busy || !reason.trim()" data-testid="seller-cancel-confirm">{{ $t('sales.withdraw.confirm') }}</button>
        <p v-if="error" class="text-xs text-red-600" role="alert">{{ error }}</p>
      </form>
      </PopUp>
    </div>

    <!-- Seller -->
    <div v-if="has('accept') || has('reject') || has('dispatch') || has('confirmPayment') || has('adminCancel')" class="rounded-xl border border-gray-200 bg-white p-4">
      <p class="font-semibold">{{ $t('orders.sellerActions') }}</p>
      <!-- The note that goes with the action is written in a pop-up; the bar shows it read-only. -->
      <p v-if="note.trim()" class="mt-2 whitespace-pre-line text-sm text-gray-700" data-testid="action-note-text">{{ note }}</p>
      <div class="mt-2 flex flex-wrap gap-2">
        <PopUpForm :label="$t('orders.addNote')" :title="$t('orders.addNote')" testid="action-note" size="md" button-class="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50" :disabled="busy" @open="formOpened('note')" @close="formClosed">
          <template #default="{ close }">
            <form class="space-y-2" novalidate @submit.prevent="saveNote(close)">
              <textarea v-model="noteDraft" rows="3" class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" :placeholder="$t('orders.noteHint')" :aria-label="$t('orders.noteHint')" data-testid="action-note" />
              <button type="submit" class="btn btn-primary btn-sm" data-testid="action-note-save">{{ $t('common.save') }}</button>
            </form>
          </template>
        </PopUpForm>
        <button v-if="has('accept')" type="button" class="btn btn-primary btn-sm" :disabled="busy" data-testid="accept" @click="act(() => sellerOrderApi.accept(order.id, note))">{{ $t('orders.accept') }}</button>
        <label v-if="admin && has('confirmPayment') && order.paymentMethod === 'BANK_TRANSFER'" class="text-xs text-gray-600">Arrived in
          <select v-model="arrivedAt" class="ml-1 rounded-lg border border-gray-300 px-2 py-1 text-xs" data-testid="confirm-arrived">
            <option value="SELLER">{{ $tr("the seller's account") }}</option>
            <option value="PLATFORM">{{ $tr("Ethio Build Connect's account") }}</option>
          </select>
        </label>
        <button v-if="has('confirmPayment')" type="button" class="rounded-full bg-indigo-600 px-4 py-1.5 text-xs font-bold text-white disabled:opacity-50" :disabled="busy" data-testid="confirm-payment" @click="act(() => (admin ? adminOrderApi.confirmPayment(order.id, note, order.paymentMethod === 'BANK_TRANSFER' ? arrivedAt : undefined) : sellerOrderApi.confirmPayment(order.id, note)))">{{ $t('orders.confirmPayment') }}</button>
        <button v-if="has('dispatch')" type="button" class="rounded-full bg-violet-600 px-4 py-1.5 text-xs font-bold text-white disabled:opacity-50" :disabled="busy" data-testid="dispatch" @click="act(() => sellerOrderApi.dispatch(order.id, note))">{{ $t('orders.dispatch') }}</button>
        <button v-if="has('reject')" type="button" class="btn btn-danger btn-sm" :disabled="busy" data-testid="reject" @click="confirmThen(() => sellerOrderApi.reject(order.id, note), $t('orders.confirmReject'))">{{ $t('orders.reject') }}</button>
        <button v-if="has('adminCancel')" type="button" class="btn btn-danger btn-sm" :disabled="busy" @click="confirmThen(() => adminOrderApi.cancel(order.id, note), $t('orders.confirmCancel'))">{{ $t('orders.cancel') }}</button>
      </div>
      <a v-if="order.hasSlip" :href="slipHref" target="_blank" rel="noopener" class="mt-2 inline-block text-xs font-semibold text-primary-700 hover:underline">{{ $t('orders.viewSlip', { name: order.slipFileName || 'receipt' }) }}</a>
    </div>
    <!-- Waiting for approval: no actions above, but the buyer's slip can still be opened. -->
    <a v-else-if="!admin && membershipReadOnly && order.hasSlip" :href="slipHref" target="_blank" rel="noopener" class="inline-block text-xs font-semibold text-primary-700 hover:underline" data-testid="pending-slip">{{ $t('orders.viewSlip', { name: order.slipFileName || 'receipt' }) }}</a>

    <!-- Buyer: cancel -->
    <div v-if="has('cancel')" class="text-right">
      <button type="button" class="text-xs font-semibold text-gray-500 hover:text-red-600" :disabled="busy" data-testid="cancel" @click="cancelling = true">{{ $t('orders.cancelOrder') }}</button>
    </div>
    <!-- Cancelling shows what comes back before anything is confirmed. -->
    <CancelOrderDialog v-if="cancelling" :load-preview="() => orderApi.cancellationPreview(order.id)" :cancel="cancelWithReason" :currency="order.currency" @close="cancelling = false" />

    <!-- A failure inside a pop-up is shown in that pop-up, not on the bar behind it. -->
    <p v-if="error && !inPopUp" class="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">{{ error }}</p>
  </div>
</template>

<script setup>
import { confirmDialog } from '@/shared/dialogs'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { orderApi, sellerOrderApi, adminOrderApi, money } from '../api/market.api'
import CancelOrderDialog from '@/shared/components/sales/CancelOrderDialog.vue'
import PopUp from '@/shared/components/PopUp.vue'
import PopUpForm from '@/shared/components/PopUpForm.vue'
import TransferRecipientPicker from '@/shared/components/TransferRecipientPicker.vue'
import { membershipReadOnly } from '@/features/workspace/pendingMembership'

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
const paidTo = ref('SELLER')
/** Where an admin says a bank transfer arrived; starts as what the buyer said. */
const arrivedAt = ref(props.order.paidTo || 'SELLER')
const method = ref(null)
const reason = ref('')
const returning = ref(false)
const withdrawing = ref(false)
const cancelling = ref(false)
// The forms that open in a pop-up: receipt upload ('slip'), return decision ('decide'), action note ('note').
const openForm = ref('')
const slipForm = ref(null)
const decideForm = ref(null)
const noteDraft = ref('')
const inPopUp = computed(() => !!openForm.value || returning.value || withdrawing.value)
function formOpened(name) {
  error.value = ''
  openForm.value = name
  // The file field starts empty each time, so the chosen file must too.
  if (name === 'slip') slip.value = null
  if (name === 'note') noteDraft.value = note.value
}
function formClosed() {
  error.value = ''
  openForm.value = ''
}
function saveNote(close) {
  note.value = noteDraft.value.trim()
  close()
}

const day = (iso) => (iso ? new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '')
async function cancelWithReason(why) {
  emit('updated', await orderApi.cancel(props.order.id, why || undefined))
}

const slipHref = computed(() => (props.admin ? `/api/v1/admin/market/orders/${props.order.id}/slip` : sellerOrderApi.slipUrl(props.order.id)))

function has(a) {
  // Waiting for the company admin's approval: the order is shown, no action is offered.
  if (!props.admin && membershipReadOnly.value) return false
  return props.order.actions?.includes(a)
}
async function act(fn) {
  busy.value = true
  error.value = ''
  try {
    const updated = await fn()
    note.value = ''
    reason.value = ''
    returning.value = false
    withdrawing.value = false
    slipForm.value?.close()
    decideForm.value?.close()
    openForm.value = ''
    emit('updated', updated)
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    busy.value = false
  }
}
async function confirmThen(fn, msg) {
  if (await confirmDialog(msg)) act(fn)
}
function onSlip(e) {
  slip.value = e.target.files?.[0] || null
}
function upload() {
  act(() => orderApi.uploadSlip(props.order.id, slip.value, reference.value, paidTo.value))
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
