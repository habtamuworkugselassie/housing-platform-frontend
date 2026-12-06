<template>
  <div class="min-h-screen bg-violet-50 py-8 px-4 text-gray-900 sm:px-6">
    <div class="mx-auto max-w-6xl space-y-5">
      <div class="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p class="text-xs font-semibold uppercase tracking-[0.2em] text-primary-700">{{ $t('tender.devEyebrow') }}</p>
          <h1 class="text-2xl font-extrabold tracking-tight sm:text-3xl">{{ $t('tender.myTenders') }}</h1>
          <p class="mt-1 text-sm text-gray-600">{{ $t('tender.myTendersSubtitle') }}</p>
        </div>
        <router-link :to="localized('/developer/tenders/new')" class="rounded-full bg-primary-600 px-5 py-2.5 text-center text-sm font-bold text-white hover:bg-primary-700" data-testid="new-tender">{{ $t('tender.postTender') }}</router-link>
      </div>
      <div v-if="loading" class="h-48 animate-pulse rounded-2xl bg-white" />
      <p v-else-if="error" class="rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" data-testid="error">{{ error }}</p>
      <div v-else-if="!rows.length" class="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
        <span class="material-icons !text-5xl text-gray-300" aria-hidden="true">gavel</span>
        <p class="mt-3 font-semibold">{{ $t('tender.noneYet') }}</p>
        <p class="mt-1 text-sm text-gray-500">{{ $t('tender.noneYetText') }}</p>
      </div>
      <div v-else class="overflow-x-auto rounded-2xl border border-gray-200 bg-white">
        <table class="w-full min-w-[720px] text-sm" data-testid="tender-table">
          <thead class="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
            <tr><th class="p-3 text-left">{{ $t('tender.reference') }}</th><th class="p-3 text-left">{{ $t('tender.title') }}</th><th class="p-3 text-left">{{ $t('tender.deadline') }}</th><th class="p-3 text-right">{{ $t('tender.invitedCount') }}</th><th class="p-3 text-right">{{ $t('tender.bids') }}</th><th class="p-3 text-left">{{ $t('quotes.statusLabel') }}</th></tr>
          </thead>
          <tbody>
            <tr v-for="x in rows" :key="x.id" class="border-t border-gray-100">
              <td class="p-3 font-mono text-xs">{{ x.reference }}</td>
              <td class="p-3"><router-link :to="localized(`/developer/tenders/${x.id}`)" class="font-semibold hover:underline">{{ x.title }}</router-link><p class="text-xs text-gray-500">{{ (locale === 'am' && x.categoryNameAm) || x.categoryNameEn }}</p></td>
              <td class="p-3">{{ x.submissionDeadline ? new Date(x.submissionDeadline).toLocaleString() : '—' }}</td>
              <td class="p-3 text-right">{{ x.invitationCount }}</td>
              <td class="p-3 text-right">{{ x.bidCount }}</td>
              <td class="p-3"><TenderStatusBadge :status="x.status" :deadline="x.submissionDeadline" /></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { developerTenderApi } from '../api/tender.api'
import TenderStatusBadge from '../components/TenderStatusBadge.vue'

const { t, locale } = useI18n()
const rows = ref([])
const loading = ref(true)
const error = ref('')
function localized(p) {
  return `${locale.value === 'am' ? '/am' : ''}${p}`
}
onMounted(async () => {
  try {
    rows.value = await developerTenderApi.mine()
  } catch (e) {
    error.value = e?.response?.status === 403 ? e.response.data?.message || t('tender.notDeveloper') : e?.response?.data?.message || t('market.loadError')
  } finally {
    loading.value = false
  }
})
</script>
