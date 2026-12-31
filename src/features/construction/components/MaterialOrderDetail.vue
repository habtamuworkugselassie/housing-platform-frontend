<template>
  <!-- One material order, opened over the list: what was ordered, where it stands, and the next
       step for whoever is looking. The supplier moves it on (confirm, prepare, ship, deliver); the
       ordering side sends it, records what arrived, or returns it. The server decides who may do
       what; a refusal is shown here. -->
  <PopUp :title="order ? `${tr('Order')} ${order.orderNumber}` : tr('Order')" size="lg" testid="material-order" :closeable="!busy" @close="$emit('close')">
    <p v-if="loadError" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert" data-testid="order-load-error">{{ loadError }}</p>
    <p v-else-if="!order" class="py-8 text-center text-sm text-gray-500">{{ tr('Loading…') }}</p>
    <div v-else class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-800" data-testid="order-status">{{ tr(STATUS[order.status] || order.status) }}</span>
        <p class="text-lg font-bold text-gray-900">{{ formatPrice(order.totalAmount, order.currency || 'ETB') }}</p>
      </div>
      <dl class="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
        <div><dt class="text-xs text-gray-500">{{ tr('Supplier') }}</dt><dd class="font-semibold text-gray-900">{{ order.supplierName || '—' }}</dd></div>
        <div><dt class="text-xs text-gray-500">{{ tr('Project') }}</dt><dd class="font-semibold text-gray-900">{{ order.projectName || '—' }}</dd></div>
        <div><dt class="text-xs text-gray-500">{{ tr('Expected') }}</dt><dd class="text-gray-900">{{ order.expectedDeliveryDate || '—' }}</dd></div>
        <div><dt class="text-xs text-gray-500">{{ tr('Delivered') }}</dt><dd class="text-gray-900">{{ order.actualDeliveryDate || '—' }}</dd></div>
      </dl>
      <p v-if="order.deliveryAddress" class="text-sm text-gray-700"><span class="text-xs text-gray-500">{{ tr('Deliver to') }}: </span>{{ order.deliveryAddress }}</p>
      <p v-if="order.notes" class="whitespace-pre-line text-sm text-gray-700">{{ order.notes }}</p>

      <!-- The lines of this order, in the shared table (a handful of rows: no search box). -->
      <DataTable tone="plain" :searchable="false" :columns="columns" :rows="order.items" :row-test-id="(item) => `order-item-${item.id}`">
        <template #cell-materialName="{ row: item }"><span class="text-gray-900">{{ item.materialName }}</span></template>
        <template #cell-quantity="{ row: item }"><span class="text-gray-900">{{ item.quantity }} {{ item.unit }}</span></template>
        <template #cell-receivedQuantity="{ row: item }"><span :class="Number(item.receivedQuantity || 0) >= Number(item.quantity) ? 'text-emerald-700' : 'text-gray-900'">{{ item.receivedQuantity ?? 0 }} {{ item.unit }}</span></template>
        <template #cell-actions="{ row: item }">
          <!-- What arrived is typed in a pop-up, never in the row. -->
          <RowActionForm v-if="!readOnly" :label="tr('Record')" :title="`${tr('Quantity received')} · ${item.materialName}`" tone="plain" :testid="`receive-${item.id}`" :fields="[{ key: 'quantity', label: tr('Quantity received'), type: 'number', value: item.receivedQuantity ?? item.quantity, required: true, min: 0, max: item.quantity }]" :disabled="busy" :failed="tr('The order could not be updated.')" :action="(v) => receive(item, v.quantity)" />
        </template>
      </DataTable>

      <p v-if="error" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert" data-testid="order-error">{{ error }}</p>

      <div v-if="(steps.length || canDeliver) && !readOnly" class="flex flex-wrap items-end justify-end gap-2 border-t border-gray-100 pt-3">
        <label v-if="canDeliver" class="text-xs text-gray-500">{{ tr('Delivered on') }}
          <input v-model="deliveredOn" type="date" class="mt-1 block rounded-lg border border-gray-300 px-2 py-1.5 text-sm text-gray-900" data-testid="delivered-on" />
        </label>
        <button v-if="canDeliver" type="button" class="rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-50" :disabled="busy || !deliveredOn" data-testid="mark-delivered" @click="deliver">{{ tr('Mark as delivered') }}</button>
        <button
          v-for="s in steps"
          :key="s.status"
          type="button"
          class="rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-50"
          :class="s.danger ? 'border border-red-300 text-red-700 hover:bg-red-50' : 'bg-primary-600 text-white hover:bg-primary-700'"
          :disabled="busy"
          :data-testid="`order-step-${s.status}`"
          @click="setStatus(s)"
        >
          {{ tr(s.label) }}
        </button>
      </div>
    </div>
  </PopUp>
</template>

<script setup>
import { today } from '@/shared/utils/deviceTime'
import { computed, onMounted, ref } from 'vue'
import RowActionForm from '@/shared/components/RowActionForm.vue'
import api from '@/shared/api/client'
import PopUp from '@/shared/components/PopUp.vue'
import DataTable from '@/shared/components/DataTable.vue'
import { confirmDialog } from '@/shared/dialogs'
import { formatPrice } from '@/shared/utils'
import { tr } from '@/i18n/autoText'
import { pendingJoinRequest } from '@/features/workspace/pendingMembership'

// Waiting for the company admin's approval: shown, nothing can be changed.
const readOnly = computed(() => !!pendingJoinRequest.value)

const props = defineProps({
  orderId: { type: String, required: true },
  /** The supplier this account works for, when it is one: decides which side of the order it is on. */
  mySupplierId: { type: String, default: '' },
  admin: { type: Boolean, default: false }
})
const emit = defineEmits(['close', 'changed'])

const STATUS = {
  DRAFT: 'Draft',
  PENDING: 'Waiting for the supplier',
  CONFIRMED: 'Confirmed',
  PROCESSING: 'Being prepared',
  SHIPPED: 'On its way',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
  RETURNED: 'Returned'
}

const order = ref(null)
const loadError = ref('')
const error = ref('')
const busy = ref(false)
const deliveredOn = ref(today())

const supplierSide = computed(() => props.admin || (!!props.mySupplierId && order.value?.supplierId === props.mySupplierId))
const buyerSide = computed(() => props.admin || !supplierSide.value)

/** The next steps this side may take from where the order stands (the server holds the rule). */
const steps = computed(() => {
  const s = order.value?.status
  const out = []
  if (supplierSide.value) {
    if (s === 'PENDING') out.push({ status: 'CONFIRMED', label: 'Confirm the order' })
    if (s === 'CONFIRMED') out.push({ status: 'PROCESSING', label: 'Start preparing it' })
    if (s === 'PROCESSING') out.push({ status: 'SHIPPED', label: 'Mark as sent' })
  }
  if (buyerSide.value) {
    if (s === 'DRAFT') out.push({ status: 'PENDING', label: 'Send to the supplier' })
    if (s === 'DELIVERED') out.push({ status: 'RETURNED', label: 'Return the order', danger: true, confirm: 'Return this order to the supplier?' })
  }
  if (['DRAFT', 'PENDING', 'CONFIRMED'].includes(s)) out.push({ status: 'CANCELLED', label: 'Cancel the order', danger: true, confirm: 'Cancel this order?' })
  return out
})
/** Either side records the delivery once the goods are on their way. */
const canDeliver = computed(() => order.value?.status === 'SHIPPED')
/** The ordering side counts what arrived. */
const canReceive = computed(() => buyerSide.value && ['SHIPPED', 'DELIVERED'].includes(order.value?.status))

/** The lines of the order; the last column is there only for the side that counts what arrived. */
const columns = computed(() => [
  { key: 'materialName', label: tr('Material') },
  { key: 'quantity', label: tr('Ordered'), align: 'right', value: (i) => Number(i.quantity ?? 0) },
  { key: 'receivedQuantity', label: tr('Received'), align: 'right', value: (i) => Number(i.receivedQuantity ?? 0) },
  ...(canReceive.value ? [{ key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }] : [])
])

function take(data) {
  order.value = data
}

async function run(call) {
  busy.value = true
  error.value = ''
  try {
    take((await call()).data)
    emit('changed', order.value)
  } catch (e) {
    error.value = e?.response?.data?.message || tr('The order could not be updated.')
  } finally {
    busy.value = false
  }
}

async function setStatus(step) {
  if (step.confirm && !(await confirmDialog(tr(step.confirm)))) return
  await run(() => api.put(`/material-orders/${props.orderId}/status`, null, { params: { status: step.status } }))
}

const deliver = () => run(() => api.put(`/material-orders/${props.orderId}/delivery`, null, { params: { deliveryDate: deliveredOn.value } }))

/** Recorded from the row's pop-up, which shows a refusal and stays open on one. */
async function receive(item, quantity) {
  const qty = Number(quantity)
  if (!(qty >= 0) || qty > Number(item.quantity)) throw new Error(tr('Enter how many arrived: no more than were ordered.'))
  take((await api.put(`/material-orders/${props.orderId}/items/${item.id}/receive`, null, { params: { receivedQuantity: qty } })).data)
  emit('changed', order.value)
}

onMounted(async () => {
  try {
    take((await api.get(`/material-orders/${props.orderId}`)).data)
  } catch (e) {
    loadError.value = e?.response?.data?.message || tr('The order could not be loaded.')
  }
})
</script>
