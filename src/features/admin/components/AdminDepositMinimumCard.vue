<template>
  <div class="flex flex-wrap items-end gap-3 rounded-xl border border-admin-line/20 bg-admin-surface p-4" data-testid="deposit-minimum-card">
    <div class="min-w-[12rem] flex-1">
      <p class="text-sm font-semibold text-admin-fg">{{ $t('admin.purchaseOrders.depositMinimum.title') }}</p>
      <p class="text-xs text-admin-subtle">{{ $t('admin.purchaseOrders.depositMinimum.help') }}</p>
    </div>
    <label class="text-xs text-admin-subtle">ETB
      <input v-model.number="minEtb" type="number" min="0" step="1" class="mt-1 block w-32 rounded-lg border border-admin-line/30 bg-transparent px-3 py-2 text-sm text-admin-fg" data-testid="minimum-etb" />
    </label>
    <label class="text-xs text-admin-subtle">USD
      <input v-model.number="minUsd" type="number" min="0" step="1" class="mt-1 block w-28 rounded-lg border border-admin-line/30 bg-transparent px-3 py-2 text-sm text-admin-fg" data-testid="minimum-usd" />
    </label>
    <button type="button" class="rounded-lg bg-admin-accent px-3 py-2 text-sm font-semibold text-admin-accent-fg disabled:opacity-60" :disabled="saving" data-testid="minimum-save" @click="save">{{ $t('common.save') }}</button>
    <p v-if="error" class="w-full text-xs text-red-500" role="alert">{{ error }}</p>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { purchaseApi } from '@/features/purchase/api/purchase.api'

/** The least a reservation deposit may be. 0 means no minimum: the percentage of the price alone. */
const minEtb = ref<number | string>(0)
const minUsd = ref<number | string>(0)
const saving = ref(false)
const error = ref<string | null>(null)

onMounted(async () => {
  try {
    const m = await purchaseApi.getDepositMinimum()
    minEtb.value = m.minEtb ?? 0
    minUsd.value = m.minUsd ?? 0
  } catch {
    /* the rest of the page still works */
  }
})

async function save() {
  saving.value = true
  error.value = null
  try {
    const m = await purchaseApi.setDepositMinimum({ minEtb: Number(minEtb.value) || 0, minUsd: Number(minUsd.value) || 0 })
    minEtb.value = m.minEtb ?? 0
    minUsd.value = m.minUsd ?? 0
  } catch (err: any) {
    error.value = err?.response?.data?.message || 'Could not save the minimum'
  } finally {
    saving.value = false
  }
}
</script>
