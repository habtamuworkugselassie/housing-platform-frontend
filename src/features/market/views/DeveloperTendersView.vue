<template>
  <WorkspaceLayout active="myTenders">
    <div class="space-y-5">
      <WorkspaceNav active="myTenders" :title="$t('tender.myTenders')" :subtitle="$t('tender.myTendersSubtitle')">
        <template #aside>
          <router-link v-if="!readOnly" :to="localized('/workspace/my-tenders/new')" class="btn btn-primary" data-testid="new-tender">{{ $t('tender.postTender') }}</router-link>
        </template>
      </WorkspaceNav>
      <div v-if="loading" class="h-48 animate-pulse rounded-2xl bg-white" />
      <p v-else-if="error" class="rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" data-testid="error">{{ error }}</p>
      <div v-else-if="!rows.length" class="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
        <span class="material-icons !text-5xl text-gray-300" aria-hidden="true">gavel</span>
        <p class="mt-3 font-semibold">{{ $t('tender.noneYet') }}</p>
        <p class="mt-1 text-sm text-gray-500">{{ $t('tender.noneYetText') }}</p>
      </div>
      <!-- The shared table: search, sort and paging are its own; it stacks into cards on a phone. -->
      <DataTable v-else tone="plain" :columns="columns" :rows="rows" min-width="720px">
        <template #cell-reference="{ row: x }"><span class="font-mono text-xs">{{ x.reference }}</span></template>
        <template #cell-title="{ row: x }">
          <router-link :to="localized(`/workspace/my-tenders/${x.id}`)" class="font-semibold hover:underline">{{ x.title }}</router-link>
          <p class="text-xs text-gray-500">{{ (locale === 'am' && x.categoryNameAm) || x.categoryNameEn }}</p>
        </template>
        <template #cell-submissionDeadline="{ row: x }"><span v-if="x.submissionDeadline">{{ new Date(x.submissionDeadline).toLocaleString() }}</span><span v-else>—</span></template>
        <template #cell-status="{ row: x }"><TenderStatusBadge :status="x.status" :deadline="x.submissionDeadline" :bids="x.bidCount ?? null" /></template>
        <template #cell-actions="{ row: x }"><router-link :to="localized(`/workspace/my-tenders/${x.id}`)" class="text-xs font-semibold text-primary-700 hover:underline">{{ $t('seller.view') }}</router-link></template>
      </DataTable>
    </div>
  </WorkspaceLayout>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { developerTenderApi } from '../api/tender.api'
import TenderStatusBadge from '../components/TenderStatusBadge.vue'
import WorkspaceNav from '@/features/workspace/components/WorkspaceNav.vue'
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import DataTable from '@/shared/components/DataTable.vue'
import { tr } from '@/i18n/autoText'
import { pendingJoinRequest } from '@/features/workspace/pendingMembership'

const { t, locale } = useI18n()
// Waiting for the company admin's approval: shown, nothing can be changed.
const readOnly = computed(() => !!pendingJoinRequest.value)
const rows = ref([])
const loading = ref(true)
const error = ref('')
// `value` is what a column is searched and sorted by when that is not the field itself.
const columns = computed(() => [
  { key: 'reference', label: t('tender.reference'), nowrap: true },
  { key: 'title', label: t('tender.title'), value: (x) => [x.title, (locale.value === 'am' && x.categoryNameAm) || x.categoryNameEn].filter(Boolean).join(' ') },
  { key: 'submissionDeadline', label: t('tender.deadline'), searchable: false },
  { key: 'invitationCount', label: t('tender.invitedCount'), align: 'right', searchable: false },
  { key: 'bidCount', label: t('tender.bids'), align: 'right', searchable: false },
  { key: 'status', label: t('quotes.statusLabel') },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])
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
