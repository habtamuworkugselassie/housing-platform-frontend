<template>
      <!-- What a buyer gets back on cancelling: set by a super admin, kept by each order. -->
  <section class="rounded-xl border border-admin-line/20 bg-admin-surface p-4" data-testid="terms-card">
        <p class="text-sm font-semibold text-admin-fg">{{ $t('sales.admin.terms.title') }}</p>
        <p class="mt-1 text-xs text-admin-subtle">{{ $t('sales.admin.terms.help') }}</p>
        <div class="mt-3 flex flex-wrap items-end gap-3">
          <label class="text-xs text-admin-subtle">{{ $t('sales.admin.terms.percent') }}
            <input v-model.number="terms.buyerRefundPercent" type="number" min="0" max="100" step="1" :disabled="!superAdmin" class="mt-1 block w-32 rounded-lg border border-admin-line/30 bg-transparent px-3 py-2 text-sm text-admin-fg disabled:opacity-60" data-testid="terms-percent" />
          </label>
          <label class="text-xs text-admin-subtle">{{ $t('sales.admin.terms.days') }}
            <input v-model.number="terms.coolingOffDays" type="number" min="0" max="60" step="1" :disabled="!superAdmin" class="mt-1 block w-32 rounded-lg border border-admin-line/30 bg-transparent px-3 py-2 text-sm text-admin-fg disabled:opacity-60" data-testid="terms-days" />
          </label>
          <button v-if="superAdmin" type="button" class="rounded-lg bg-admin-accent px-3 py-2 text-sm font-semibold text-admin-accent-fg disabled:opacity-60" :disabled="savingTerms" data-testid="terms-save" @click="saveTerms">{{ $t('common.save') }}</button>
          <span v-if="termsSaved" class="text-xs font-semibold text-emerald-600" role="status">{{ $t('sales.admin.terms.saved') }}</span>
        </div>
        <p class="mt-2 text-xs text-admin-subtle">{{ superAdmin ? $t('sales.admin.terms.daysHelp') : $t('sales.admin.terms.superOnly') }}</p>
        <p v-if="termsError" class="mt-2 text-xs text-red-500" role="alert">{{ termsError }}</p>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useAuthStore } from '@/features/auth'
import { salesAdminApi } from '@/features/sales/sales.api'

const auth = useAuthStore()
/** Only a super admin may change the terms; other admins see them. */
const superAdmin = computed(() => auth.hasRole('SUPER_ADMIN'))

const terms = reactive({ buyerRefundPercent: 90, coolingOffDays: 3 })
const savingTerms = ref(false)
const termsSaved = ref(false)
const termsError = ref<string | null>(null)

async function saveTerms() {
  savingTerms.value = true
  termsSaved.value = false
  termsError.value = null
  try {
    Object.assign(terms, await salesAdminApi.setTerms({ buyerRefundPercent: Number(terms.buyerRefundPercent), coolingOffDays: Number(terms.coolingOffDays) }))
    termsSaved.value = true
  } catch (e: any) {
    termsError.value = e?.response?.data?.message || 'Could not save'
  } finally {
    savingTerms.value = false
  }
}

onMounted(async () => {
  try {
    Object.assign(terms, await salesAdminApi.terms())
  } catch (e: any) {
    termsError.value = e?.response?.data?.message || 'Could not load'
  }
})
</script>
