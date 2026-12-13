<template>
  <section class="rounded-2xl border border-gray-200 bg-white p-5" data-testid="return-policy">
    <h2 class="text-lg font-extrabold tracking-tight">{{ $t('seller.returns.title') }}</h2>
    <p class="mt-1 text-sm text-gray-600">{{ $t('seller.returns.hint') }}</p>
    <p v-if="loadError" class="mt-3 text-sm font-medium text-red-700" role="alert" data-testid="returns-load-error">{{ loadError }}</p>
    <!-- The saved policy as text; the form opens in a pop-up (docs/BOUNDARIES.md, rule 4). -->
    <div v-if="policy" class="mt-4 flex flex-wrap items-start justify-between gap-3">
      <div class="min-w-0 text-sm" data-testid="returns-summary">
        <p class="font-semibold">{{ summary }}</p>
        <p v-if="policy.notes" class="mt-1 break-words text-gray-600">{{ policy.notes }}</p>
      </div>
      <PopUpForm :label="$t('common.edit')" :title="$t('seller.returns.title')" testid="returns-edit" :closeable="!busy" @open="openForm">
        <form v-if="draft" class="space-y-4" @submit.prevent="save">
          <div class="grid gap-2 sm:grid-cols-2">
            <label v-for="o in ['NOT_PERMITTED', 'FINITE_WINDOW']" :key="o" class="flex cursor-pointer items-start gap-2 rounded-xl border p-3 text-sm" :class="draft.type === o ? 'border-primary-500 bg-primary-50' : 'border-gray-200'">
              <input v-model="draft.type" type="radio" :value="o" class="mt-0.5" :data-testid="`returns-${o}`" />
              <span class="font-semibold">{{ $t(`seller.returns.type.${o}`) }}</span>
            </label>
          </div>
          <div v-if="draft.type === 'FINITE_WINDOW'" class="grid gap-3 sm:grid-cols-2">
            <label class="block text-sm">
              <span class="font-semibold text-gray-700">{{ $t('seller.returns.days') }}</span>
              <input v-model.number="draft.windowDays" type="number" min="1" max="90" required class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" data-testid="returns-days" />
            </label>
            <label class="block text-sm">
              <span class="font-semibold text-gray-700">{{ $t('seller.returns.fees') }}</span>
              <select v-model="draft.fees" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2">
                <option value="CUSTOMER_PAYS">{{ $t('seller.returns.feesCustomer') }}</option>
                <option value="FREE">{{ $t('seller.returns.feesFree') }}</option>
              </select>
            </label>
          </div>
          <label class="block text-sm">
            <span class="font-semibold text-gray-700">{{ $t('seller.returns.notes') }}</span>
            <textarea v-model.trim="draft.notes" rows="2" maxlength="500" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" :placeholder="$t('seller.returns.notesHint')"></textarea>
          </label>
          <p v-if="error" class="text-sm font-medium text-red-700" role="alert">{{ error }}</p>
          <p v-if="saved" class="text-sm font-medium text-green-700" role="status">{{ $t('seller.returns.saved') }}</p>
          <button type="submit" class="btn btn-primary" :disabled="busy" data-testid="returns-save">{{ busy ? $t('common.saving') : $t('common.save') }}</button>
        </form>
      </PopUpForm>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { sellerApi } from '../api/market.api'
import PopUpForm from '@/shared/components/PopUpForm.vue'

/** The seller's return policy: no returns until they say otherwise. Shown on their product pages. */
const { t } = useI18n()
const policy = ref(null)
/** The copy the pop-up edits, so the card keeps showing what is saved until Save succeeds. */
const draft = ref(null)
const loadError = ref('')
const busy = ref(false)
const saved = ref(false)
const error = ref('')

onMounted(async () => {
  try {
    policy.value = await sellerApi.returnPolicy()
  } catch (e) {
    loadError.value = e?.response?.data?.message || t('market.loadError')
  }
})

const summary = computed(() => {
  const p = policy.value
  if (!p || p.type !== 'FINITE_WINDOW') return t('market.returnsNone')
  return t(p.fees === 'FREE' ? 'market.returnsFree' : 'market.returnsPaid', { n: p.windowDays })
})

function openForm() {
  draft.value = { ...policy.value }
  saved.value = false
  error.value = ''
}

async function save() {
  busy.value = true
  saved.value = false
  error.value = ''
  try {
    const d = draft.value
    const body = { type: d.type, windowDays: d.type === 'FINITE_WINDOW' ? d.windowDays : null, fees: d.type === 'FINITE_WINDOW' ? d.fees || 'CUSTOMER_PAYS' : null, notes: d.notes || null }
    policy.value = await sellerApi.saveReturnPolicy(body)
    draft.value = { ...policy.value }
    saved.value = true
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    busy.value = false
  }
}
</script>
