<template>
  <div class="fixed inset-0 z-[110] flex items-end justify-center bg-black/40 p-0 sm:items-start sm:px-4 sm:pt-24 sm:pb-6" role="dialog" aria-modal="true" :aria-label="$t('boq.orderTitle')" data-testid="boq-order-sheet" @click.self="$emit('close')">
    <div class="flex max-h-full w-full max-w-2xl flex-col rounded-t-2xl bg-white shadow-xl sm:max-h-[calc(100vh-7.5rem)] sm:rounded-2xl">
      <div class="flex items-start justify-between gap-3 border-b border-gray-200 p-5">
        <div>
          <p class="text-xs font-semibold uppercase tracking-[0.2em] text-primary-700">{{ project?.name || bill.name }}</p>
          <h2 class="text-lg font-extrabold tracking-tight">{{ $t('boq.orderTitle') }}</h2>
          <p class="mt-1 text-sm text-gray-600">{{ $t('boq.orderHint') }}</p>
        </div>
        <button type="button" class="rounded-full p-1 text-gray-500 hover:bg-gray-100" :aria-label="$t('common.close')" @click="$emit('close')">✕</button>
      </div>

      <form class="min-h-0 flex-1 space-y-5 overflow-y-auto p-5" @submit.prevent="submit">
        <div v-for="g in groups" :key="g.seller" class="rounded-xl border border-gray-200" :data-testid="`group-${g.seller}`">
          <div class="flex items-center justify-between gap-3 rounded-t-xl bg-gray-50 px-4 py-2">
            <p class="truncate text-sm font-bold text-gray-900">{{ g.seller }}</p>
            <p class="shrink-0 text-xs font-semibold text-gray-600">{{ money(g.subtotal, currency) }}</p>
          </div>
          <ul class="divide-y divide-gray-100">
            <li v-for="l in g.lines" :key="l.item.id" class="flex items-center gap-3 px-4 py-2.5">
              <input v-model="l.on" type="checkbox" class="h-4 w-4" :aria-label="l.item.itemName" :data-testid="`on-${l.item.id}`" />
              <div class="min-w-0 flex-1">
                <p class="truncate text-sm font-semibold text-gray-900">{{ l.item.itemName }}</p>
                <p class="text-xs text-gray-500">{{ $t('boq.leftToOrder', { n: l.left, unit: l.item.unit }) }} · {{ money(l.price, currency) }} / {{ l.item.unit }}</p>
              </div>
              <input v-model.number="l.qty" type="number" min="0.01" :max="l.left" step="any" class="w-24 rounded-lg border border-gray-300 px-2 py-1.5 text-right text-sm" :disabled="!l.on" :aria-label="$t('boq.qty')" :data-testid="`qty-${l.item.id}`" />
            </li>
          </ul>
        </div>

        <div class="grid gap-3 sm:grid-cols-2">
          <label class="block text-sm sm:col-span-2">
            <span class="font-semibold text-gray-700">{{ $t('orders.deliveryAddress') }}</span>
            <input v-model.trim="form.deliveryAddress" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" :placeholder="siteAddress" data-testid="delivery-address" />
          </label>
          <label class="block text-sm">
            <span class="font-semibold text-gray-700">{{ $t('quotes.deliveryRegion') }}</span>
            <input v-model.trim="form.deliveryRegion" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" :placeholder="project?.locationCity || ''" />
          </label>
          <label class="block text-sm">
            <span class="font-semibold text-gray-700">{{ $t('orders.contactPhone') }}</span>
            <input v-model.trim="form.contactPhone" type="tel" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" />
          </label>
          <label class="block text-sm sm:col-span-2">
            <span class="font-semibold text-gray-700">{{ $t('orders.notes') }}</span>
            <textarea v-model.trim="form.notes" rows="2" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"></textarea>
          </label>
        </div>

        <fieldset>
          <legend class="text-sm font-semibold text-gray-700">{{ $t('orders.paymentMethod') }}</legend>
          <div class="mt-2 grid gap-2 sm:grid-cols-3">
            <label v-for="m in methods" :key="m" class="flex cursor-pointer items-start gap-2 rounded-xl border p-3 text-sm" :class="form.paymentMethod === m ? 'border-primary-500 bg-primary-50' : 'border-gray-200'">
              <input v-model="form.paymentMethod" type="radio" :value="m" class="mt-0.5" :data-testid="`method-${m}`" />
              <span class="font-semibold">{{ $t(`orders.method.${m}`) }}</span>
            </label>
          </div>
        </fieldset>

        <p v-if="error" class="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert" data-testid="order-error">{{ error }}</p>
      </form>

      <div class="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 p-5">
        <p class="text-sm text-gray-600">{{ $t('boq.orderSummary', { n: picked.length, suppliers: sellerCount }) }} · <span class="font-extrabold text-primary-800" data-testid="order-total">{{ money(total, currency) }}</span></p>
        <button type="button" class="btn btn-primary" :disabled="busy || !picked.length" data-testid="place-orders" @click="submit"><span class="material-icons" aria-hidden="true">local_shipping</span>{{ busy ? $t('common.saving') : $t('boq.placeOrders', { n: sellerCount }) }}</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { orderApi, money } from '@/features/market/api/market.api'
import { useAuthStore } from '@/features/auth'

/**
 * Orders the linked lines of a project's bill of quantities from their suppliers: lines are
 * grouped by supplier (one order each), priced at the bill's figure, VAT inclusive.
 */
const props = defineProps({ bill: { type: Object, required: true }, project: { type: Object, default: null } })
const emit = defineEmits(['close', 'placed'])
const { t } = useI18n()
const auth = useAuthStore()
const methods = ['ONLINE', 'BANK_TRANSFER', 'ON_DELIVERY']
const busy = ref(false)
const error = ref('')
const form = reactive({ deliveryAddress: '', deliveryRegion: '', contactPhone: auth.user?.phoneNumber || '', notes: '', paymentMethod: 'ON_DELIVERY' })

const currency = computed(() => props.project?.currency || 'ETB')
const siteAddress = computed(() => [props.project?.locationAddress, props.project?.locationCity].filter(Boolean).join(', '))

const rows = props.bill.items
  .filter((i) => i.listingId && i.listingAvailable !== false)
  .map((item) => {
    // What is left to order is the server's order quantity (the line with its wastage) less what was ordered.
    const left = Math.round((Number(item.orderQuantity ?? item.quantity) - Number(item.orderedQuantity || 0)) * 100) / 100
    return reactive({ item, left, on: left > 0, qty: left, price: Number(item.currentUnitPrice ?? item.unitPrice) })
  })
  .filter((r) => r.left > 0)

const groups = computed(() => {
  const by = {}
  for (const r of rows) {
    const key = r.item.sellerName || '—'
    ;(by[key] ||= { seller: key, lines: [], subtotal: 0 }).lines.push(r)
  }
  return Object.values(by).map((g) => ({ ...g, subtotal: g.lines.filter((l) => l.on).reduce((s, l) => s + (Number(l.qty) || 0) * l.price, 0) }))
})
const picked = computed(() => rows.filter((r) => r.on && Number(r.qty) > 0))
const sellerCount = computed(() => groups.value.filter((g) => g.lines.some((l) => l.on && Number(l.qty) > 0)).length)
const total = computed(() => groups.value.reduce((s, g) => s + g.subtotal, 0))

async function submit() {
  if (busy.value || !picked.value.length) return
  error.value = ''
  busy.value = true
  try {
    const res = await orderApi.fromBoq({
      boqId: props.bill.id,
      lines: picked.value.map((r) => ({ boqItemId: r.item.id, quantity: Number(r.qty) })),
      paymentMethod: form.paymentMethod,
      deliveryAddress: form.deliveryAddress || undefined,
      deliveryRegion: form.deliveryRegion || undefined,
      contactPhone: form.contactPhone || undefined,
      notes: form.notes || undefined
    })
    emit('placed', res.orders.length)
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    busy.value = false
  }
}
</script>
