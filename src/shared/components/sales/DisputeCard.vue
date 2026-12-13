<template>
  <!-- A finished sale cannot be cancelled; either side can ask the platform to look at it. -->
  <section class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm" data-testid="dispute-card">
    <h2 class="text-lg font-bold text-gray-900">{{ $t('sales.dispute.title') }}</h2>

    <template v-if="status">
      <span class="mt-2 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold" :class="status === 'OPEN' ? 'bg-amber-100 text-amber-800' : 'bg-green-100 text-green-800'" data-testid="dispute-state">{{ $t(`sales.dispute.state.${status}`) }}</span>
      <p class="mt-3 text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('sales.dispute.reportedBy', { who: $t(`sales.party.${openedBy || 'BUYER'}`) }) }}</p>
      <p class="mt-1 whitespace-pre-line text-sm text-gray-700">{{ reason }}</p>
      <template v-if="resolution">
        <p class="mt-3 text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('sales.dispute.decision') }}</p>
        <p class="mt-1 whitespace-pre-line text-sm text-gray-900" data-testid="dispute-resolution">{{ resolution }}</p>
      </template>
      <p v-else class="mt-3 text-xs text-gray-500">{{ $t('sales.dispute.waiting') }}</p>
    </template>

    <template v-if="canOpen && status !== 'OPEN'">
      <p class="mt-2 text-sm text-gray-600">{{ $t('sales.dispute.help') }}</p>
      <button type="button" class="mt-3 rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50" data-testid="dispute-open" @click="writing = true">{{ $t('sales.dispute.open') }}</button>
      <PopUp v-if="writing" :title="$t('sales.dispute.open')" :closeable="!busy" :close-label="$t('common.close')" testid="dispute-popup" @close="writing = false">
      <form class="space-y-2" novalidate @submit.prevent="submit">
        <label for="dispute-reason" class="block text-sm font-medium text-gray-700">{{ $t('sales.dispute.reason') }}</label>
        <textarea id="dispute-reason" v-model="text" rows="3" maxlength="2000" class="w-full rounded-lg border px-3 py-2 text-sm" :class="attempted && !text.trim() ? 'border-red-400' : 'border-gray-300'" data-testid="dispute-reason" />
        <p v-if="error" class="text-xs text-red-600" role="alert">{{ error }}</p>
        <div class="flex gap-2">
          <button type="submit" class="rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60" :disabled="busy" data-testid="dispute-submit">{{ $t('sales.dispute.submit') }}</button>
          <button type="button" class="rounded-lg px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50" :disabled="busy" @click="writing = false">{{ $t('common.cancel') }}</button>
        </div>
      </form>
      </PopUp>
    </template>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import PopUp from '../PopUp.vue'

const props = defineProps<{
  status?: 'OPEN' | 'RESOLVED' | null
  reason?: string | null
  openedBy?: string | null
  resolution?: string | null
  /** The viewer is the buyer or the seller and the sale is finished. */
  canOpen?: boolean
  open?: (reason: string) => Promise<unknown>
}>()

const writing = ref(false)
const text = ref('')
const attempted = ref(false)
const busy = ref(false)
const error = ref<string | null>(null)

async function submit() {
  attempted.value = true
  if (!text.value.trim() || !props.open) return
  busy.value = true
  error.value = null
  try {
    await props.open(text.value.trim())
    writing.value = false
    text.value = ''
    attempted.value = false
  } catch (e: any) {
    error.value = e?.response?.data?.message || 'Could not open the dispute'
  } finally {
    busy.value = false
  }
}
</script>
