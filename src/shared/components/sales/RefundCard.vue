<template>
  <!-- Money owed back after a cancellation, a return or a dispute, and where it stands. -->
  <section class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm" data-testid="refund-card">
    <div class="flex items-start justify-between gap-3">
      <h2 class="text-lg font-bold text-gray-900">{{ $t('sales.refund.title') }}</h2>
      <span class="rounded-full px-2.5 py-0.5 text-xs font-semibold" :class="tone" data-testid="refund-state">{{ $t(`sales.refund.state.${state}`) }}</span>
    </div>
    <dl class="mt-3 space-y-1 text-sm">
      <div v-if="refundAmount != null" class="flex justify-between"><dt class="text-gray-500">{{ $t('sales.refund.amount') }}</dt><dd class="font-bold text-gray-900" data-testid="refund-amount">{{ money(refundAmount) }}</dd></div>
      <div v-if="Number(retainedAmount) > 0" class="flex justify-between"><dt class="text-gray-500">{{ $t('sales.refund.retained') }}</dt><dd class="font-semibold text-gray-900" data-testid="refund-retained">{{ money(retainedAmount!) }}</dd></div>
      <div v-if="reference" class="flex justify-between"><dt class="text-gray-500">{{ $t('sales.refund.reference') }}</dt><dd class="font-semibold text-gray-900">{{ reference }}</dd></div>
    </dl>
    <p class="mt-3 text-xs text-gray-500">{{ $t(`sales.refund.help.${state}`) }}</p>

    <!-- The buyer says where the refund should go; an admin sends it there. -->
    <form v-if="canSetAccount && state === 'PENDING'" class="mt-4 border-t border-gray-100 pt-4" novalidate @submit.prevent="save">
      <label for="refund-account" class="block text-sm font-medium text-gray-700">{{ $t('sales.refund.account') }}</label>
      <input id="refund-account" v-model="draft" type="text" maxlength="500" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" :placeholder="$t('sales.refund.accountHint')" data-testid="refund-account" />
      <div class="mt-2 flex items-center gap-3">
        <button type="submit" class="rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60" :disabled="busy || !draft.trim()" data-testid="refund-account-save">{{ $t('common.save') }}</button>
        <span v-if="saved" class="text-xs font-semibold text-green-700" role="status">{{ $t('sales.refund.accountSaved') }}</span>
        <span v-if="error" class="text-xs text-red-600" role="alert">{{ error }}</span>
      </div>
    </form>
    <p v-else-if="account" class="mt-3 text-xs text-gray-600">{{ $t('sales.refund.sentTo', { account }) }}</p>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { formatPrice } from '@/shared/utils'

const props = defineProps<{
  /** PENDING: owed; REFUNDED: sent; FORFEITED: paid and, under the terms, not returned. */
  state: 'PENDING' | 'REFUNDED' | 'FORFEITED'
  refundAmount?: number | null
  retainedAmount?: number | null
  currency: string
  reference?: string | null
  account?: string | null
  canSetAccount?: boolean
  saveAccount?: (account: string) => Promise<unknown>
}>()

const draft = ref(props.account || '')
const busy = ref(false)
const saved = ref(false)
const error = ref<string | null>(null)
watch(() => props.account, (a) => (draft.value = a || ''))

const tone = computed(() => (props.state === 'REFUNDED' ? 'bg-green-100 text-green-800' : props.state === 'FORFEITED' ? 'bg-gray-100 text-gray-700' : 'bg-amber-100 text-amber-800'))
const money = (v: number) => formatPrice(v, props.currency)

async function save() {
  if (!props.saveAccount) return
  busy.value = true
  saved.value = false
  error.value = null
  try {
    await props.saveAccount(draft.value.trim())
    saved.value = true
  } catch (e: any) {
    error.value = e?.response?.data?.message || 'Could not save'
  } finally {
    busy.value = false
  }
}
</script>
