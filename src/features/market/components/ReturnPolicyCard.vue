<template>
  <section class="rounded-2xl border border-gray-200 bg-white p-5" data-testid="return-policy">
    <h2 class="text-lg font-extrabold tracking-tight">{{ $t('seller.returns.title') }}</h2>
    <p class="mt-1 text-sm text-gray-600">{{ $t('seller.returns.hint') }}</p>
    <form v-if="policy" class="mt-4 space-y-4" @submit.prevent="save">
      <div class="grid gap-2 sm:grid-cols-2">
        <label v-for="o in ['NOT_PERMITTED', 'FINITE_WINDOW']" :key="o" class="flex cursor-pointer items-start gap-2 rounded-xl border p-3 text-sm" :class="policy.type === o ? 'border-primary-500 bg-primary-50' : 'border-gray-200'">
          <input v-model="policy.type" type="radio" :value="o" class="mt-0.5" :data-testid="`returns-${o}`" />
          <span class="font-semibold">{{ $t(`seller.returns.type.${o}`) }}</span>
        </label>
      </div>
      <div v-if="policy.type === 'FINITE_WINDOW'" class="grid gap-3 sm:grid-cols-2">
        <label class="block text-sm">
          <span class="font-semibold text-gray-700">{{ $t('seller.returns.days') }}</span>
          <input v-model.number="policy.windowDays" type="number" min="1" max="90" required class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" data-testid="returns-days" />
        </label>
        <label class="block text-sm">
          <span class="font-semibold text-gray-700">{{ $t('seller.returns.fees') }}</span>
          <select v-model="policy.fees" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2">
            <option value="CUSTOMER_PAYS">{{ $t('seller.returns.feesCustomer') }}</option>
            <option value="FREE">{{ $t('seller.returns.feesFree') }}</option>
          </select>
        </label>
      </div>
      <label class="block text-sm">
        <span class="font-semibold text-gray-700">{{ $t('seller.returns.notes') }}</span>
        <textarea v-model.trim="policy.notes" rows="2" maxlength="500" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" :placeholder="$t('seller.returns.notesHint')"></textarea>
      </label>
      <p v-if="error" class="text-sm font-medium text-red-700" role="alert">{{ error }}</p>
      <p v-if="saved" class="text-sm font-medium text-green-700" role="status">{{ $t('seller.returns.saved') }}</p>
      <button type="submit" class="btn btn-primary" :disabled="busy" data-testid="returns-save">{{ busy ? $t('common.saving') : $t('common.save') }}</button>
    </form>
  </section>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { sellerApi } from '../api/market.api'

/** The seller's return policy: no returns until they say otherwise. Shown on their product pages. */
const { t } = useI18n()
const policy = ref(null)
const busy = ref(false)
const saved = ref(false)
const error = ref('')

onMounted(async () => {
  try {
    policy.value = await sellerApi.returnPolicy()
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  }
})

async function save() {
  busy.value = true
  saved.value = false
  error.value = ''
  try {
    const body = { type: policy.value.type, windowDays: policy.value.type === 'FINITE_WINDOW' ? policy.value.windowDays : null, fees: policy.value.type === 'FINITE_WINDOW' ? policy.value.fees || 'CUSTOMER_PAYS' : null, notes: policy.value.notes || null }
    policy.value = await sellerApi.saveReturnPolicy(body)
    saved.value = true
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    busy.value = false
  }
}
</script>
