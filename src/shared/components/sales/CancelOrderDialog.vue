<template>
  <!-- Cancelling as a buyer: what comes back is shown before anything is confirmed. -->
  <div class="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 p-4" data-testid="cancel-dialog" @click.self="$emit('close')">
    <div class="max-h-full overflow-y-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl" role="dialog" aria-modal="true" :aria-label="$t('sales.cancel.title')">
      <h3 class="text-xl font-bold text-gray-900">{{ $t('sales.cancel.title') }}</h3>

      <div v-if="loading" class="py-8 text-center"><div class="mx-auto h-8 w-8 animate-spin rounded-full border-b-2 border-primary-600"></div></div>
      <p v-else-if="loadError" class="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{{ loadError }}</p>

      <template v-else-if="outcome">
        <div class="mt-4 rounded-xl p-4 text-sm" :class="keepsSomething ? 'bg-amber-50 text-amber-900' : 'bg-green-50 text-green-900'" data-testid="cancel-outcome">
          <p class="font-semibold">{{ $t(`sales.cancel.basis.${outcome.basis}`, { percent: outcome.refundPercent, date: windowEnds }) }}</p>
          <dl v-if="outcome.paid > 0" class="mt-3 space-y-1">
            <div class="flex justify-between"><dt>{{ $t('sales.cancel.paid') }}</dt><dd class="font-semibold">{{ money(outcome.paid) }}</dd></div>
            <div class="flex justify-between"><dt>{{ $t('sales.cancel.refund') }}</dt><dd class="font-bold" data-testid="cancel-refund">{{ money(outcome.refundAmount) }}</dd></div>
            <div v-if="keepsSomething" class="flex justify-between"><dt>{{ $t('sales.cancel.retained') }}</dt><dd class="font-bold" data-testid="cancel-retained">{{ money(outcome.retainedAmount) }}</dd></div>
          </dl>
          <p v-if="alsoRefunded > 0" class="mt-3 flex justify-between border-t border-current/20 pt-3" data-testid="cancel-also-refunded">
            <span>Balance payments, refunded in full</span><span class="font-bold">{{ money(alsoRefunded) }}</span>
          </p>
        </div>

        <label for="cancel-reason" class="mt-4 block text-sm font-medium text-gray-700">{{ $t('sales.cancel.reason') }}</label>
        <textarea id="cancel-reason" v-model="reason" rows="2" maxlength="500" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" :placeholder="$t('sales.cancel.reasonHint')" />
        <p v-if="error" class="mt-2 text-sm text-red-600" role="alert">{{ error }}</p>

        <div class="mt-5 flex justify-end gap-3">
          <button type="button" class="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50" :disabled="busy" @click="$emit('close')">{{ $t('sales.cancel.keep') }}</button>
          <button type="button" class="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60" :disabled="busy" data-testid="cancel-confirm" @click="confirm">{{ $t('sales.cancel.confirm') }}</button>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { formatPrice } from '@/shared/utils'
import type { CancellationOutcome } from '@/features/sales/sales.api'

const props = withDefaults(defineProps<{
  /** Asks the server what cancelling now would refund; nothing is changed by it. */
  loadPreview: () => Promise<CancellationOutcome>
  /** Cancels with the given reason; the dialog closes when it resolves. */
  cancel: (reason: string) => Promise<unknown>
  currency: string
  /** Money paid beyond what the rule covers (balance payments), which goes back in full. */
  alsoRefunded?: number
}>(), { alsoRefunded: 0 })
const emit = defineEmits<{ close: []; cancelled: [] }>()

const outcome = ref<CancellationOutcome | null>(null)
const loading = ref(true)
const loadError = ref<string | null>(null)
const reason = ref('')
const busy = ref(false)
const error = ref<string | null>(null)

const keepsSomething = computed(() => Number(outcome.value?.retainedAmount || 0) > 0)
const windowEnds = computed(() => (outcome.value?.coolingOffEndsAt ? new Date(outcome.value.coolingOffEndsAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : ''))
const money = (v: number) => formatPrice(v, props.currency)

onMounted(async () => {
  try {
    outcome.value = await props.loadPreview()
  } catch (e: any) {
    loadError.value = e?.response?.data?.message || 'Could not work out the refund'
  } finally {
    loading.value = false
  }
})

async function confirm() {
  busy.value = true
  error.value = null
  try {
    await props.cancel(reason.value.trim())
    emit('cancelled')
    emit('close')
  } catch (e: any) {
    error.value = e?.response?.data?.message || 'Could not cancel the order'
  } finally {
    busy.value = false
  }
}
</script>
