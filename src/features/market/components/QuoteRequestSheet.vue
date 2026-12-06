<template>
  <div class="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" :aria-label="$t('quotes.sheetTitle')" @click.self="$emit('close')">
    <form class="w-full max-w-lg space-y-4 rounded-t-2xl bg-white p-5 shadow-xl sm:rounded-2xl" data-testid="quote-sheet" @submit.prevent="submit">
      <div class="flex items-start justify-between gap-3">
        <div>
          <p class="text-xs font-semibold uppercase tracking-[0.2em] text-primary-700">{{ $t('quotes.eyebrow') }}</p>
          <h2 class="text-lg font-extrabold tracking-tight">{{ $t('quotes.sheetTitle') }}</h2>
          <p class="mt-1 text-sm text-gray-600">{{ listing.title }} · {{ listing.seller.name }}</p>
        </div>
        <button type="button" class="rounded-full p-1 text-gray-500 hover:bg-gray-100" :aria-label="$t('common.close')" @click="$emit('close')">✕</button>
      </div>

      <div v-if="sent" class="rounded-xl bg-green-50 p-4 text-sm text-green-800" data-testid="quote-sent">
        <p class="font-semibold">{{ $t('quotes.sentTitle') }}</p>
        <p class="mt-1">{{ $t('quotes.sentText') }}</p>
        <router-link :to="localized(`/my/quotes/${sent.id}`)" class="mt-2 inline-block font-semibold text-primary-700 hover:underline">{{ $t('quotes.viewRequest') }}</router-link>
      </div>

      <template v-else>
        <div class="grid gap-3 sm:grid-cols-2">
          <label class="block text-sm">
            <span class="font-semibold text-gray-700">{{ $t('quotes.quantity') }}</span>
            <div class="mt-1 flex rounded-lg border border-gray-300">
              <input v-model.number="form.quantity" type="number" min="0.01" step="any" class="w-full rounded-l-lg px-3 py-2 text-sm" data-testid="quote-qty" />
              <span v-if="listing.unit" class="flex items-center rounded-r-lg bg-gray-50 px-3 text-xs text-gray-500">{{ listing.unit }}</span>
            </div>
          </label>
          <label class="block text-sm">
            <span class="font-semibold text-gray-700">{{ $t('quotes.neededBy') }}</span>
            <input v-model="form.neededBy" type="date" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
          </label>
        </div>
        <label class="block text-sm">
          <span class="font-semibold text-gray-700">{{ $t('quotes.deliveryRegion') }}</span>
          <input v-model="form.deliveryRegion" type="text" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" :placeholder="$t('quotes.deliveryRegionHint')" />
        </label>
        <label class="block text-sm">
          <span class="font-semibold text-gray-700">{{ $t('quotes.message') }}</span>
          <textarea v-model="form.message" rows="3" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" :placeholder="$t('quotes.messageHint')" />
        </label>
        <p v-if="error" class="text-sm font-medium text-red-700" role="alert">{{ error }}</p>
        <div class="flex justify-end gap-2">
          <button type="button" class="rounded-full border border-gray-300 px-4 py-2 text-sm font-semibold" @click="$emit('close')">{{ $t('common.cancel') }}</button>
          <button type="submit" class="rounded-full bg-primary-600 px-5 py-2 text-sm font-bold text-white hover:bg-primary-700 disabled:opacity-50" :disabled="busy" data-testid="quote-submit">{{ busy ? $t('common.saving') : $t('quotes.send') }}</button>
        </div>
      </template>
    </form>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { orderApi } from '../api/market.api'

const props = defineProps({ listing: { type: Object, required: true } })
defineEmits(['close'])
const { t, locale } = useI18n()
const form = reactive({ quantity: props.listing.minOrderQty || null, neededBy: '', deliveryRegion: '', message: '' })
const busy = ref(false)
const error = ref('')
const sent = ref(null)

function localized(p) {
  return `${locale.value === 'am' ? '/am' : ''}${p}`
}
async function submit() {
  busy.value = true
  error.value = ''
  try {
    sent.value = await orderApi.requestQuote({
      listingId: props.listing.id,
      quantity: form.quantity || null,
      unit: props.listing.unit || undefined,
      deliveryRegion: form.deliveryRegion || undefined,
      neededBy: form.neededBy || null,
      message: form.message || undefined
    })
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    busy.value = false
  }
}
</script>
