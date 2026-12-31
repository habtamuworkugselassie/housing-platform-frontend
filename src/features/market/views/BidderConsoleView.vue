<template>
  <WorkspaceLayout active="bids">
    <div class="space-y-5">
      <WorkspaceNav active="bids" :title="$t('bids.console')" :subtitle="$t('bids.consoleSubtitle')" />
      <div v-if="loading" class="h-48 animate-pulse rounded-2xl bg-white" />
      <p v-else-if="error" class="rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" data-testid="error">{{ error }}</p>
      <template v-else>
        <section>
          <h2 class="text-lg font-bold">{{ $t('bids.invitedTenders') }}</h2>
          <div v-if="!invited.length" class="mt-3 rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">{{ $t('bids.noInvitations') }} <router-link :to="localized('/marketplace/tenders')" class="font-semibold text-primary-700 hover:underline">{{ $t('tender.boardTitle') }}</router-link></div>
          <div v-else class="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-3" data-testid="invited">
            <TenderCard v-for="x in invited" :key="x.id" :tender="x" :to="localized(`/workspace/bids/${x.id}`)" />
          </div>
        </section>
        <section>
          <h2 class="text-lg font-bold">{{ $t('bids.myBids') }}</h2>
          <div v-if="!mine.length" class="mt-3 rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">{{ $t('bids.noBids') }}</div>
          <!-- The shared table: search, sort and paging are its own; it stacks into cards on a phone. -->
          <div v-else class="mt-3">
            <DataTable tone="plain" :columns="columns" :rows="mine" min-width="640px">
              <template #cell-tenderReference="{ row: b }"><span class="font-mono text-xs">{{ b.tenderReference }}</span></template>
              <template #cell-tenderTitle="{ row: b }"><router-link :to="localized(`/workspace/bids/${b.tenderId}`)" class="font-semibold hover:underline">{{ b.tenderTitle }}</router-link></template>
              <template #cell-totalAmount="{ row: b }"><span class="font-semibold">{{ money(b.totalAmount, b.currency) }}</span></template>
              <template #cell-status="{ row: b }"><span class="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-bold">{{ $t(`tender.bidStatus.${b.status}`) }}</span></template>
              <template #cell-updatedAt="{ row: b }"><span class="text-xs text-gray-500">{{ new Date(b.updatedAt).toLocaleString() }}</span></template>
              <template #cell-actions="{ row: b }"><router-link :to="localized(`/workspace/bids/${b.tenderId}`)" class="text-xs font-semibold text-primary-700 hover:underline">{{ $t('seller.view') }}</router-link></template>
            </DataTable>
          </div>
        </section>
        <section class="rounded-2xl border border-gray-200 bg-white p-5" data-testid="prefs">
          <h2 class="text-lg font-bold">{{ $t('bids.prefsTitle') }}</h2>
          <p class="mt-1 text-sm text-gray-600">{{ $t('bids.prefsText') }}</p>
          <label class="mt-3 flex items-center gap-2 text-sm"><input v-model="prefs.autoInvite" type="checkbox" :disabled="readOnly" @change="savePrefs" /> {{ $t('bids.autoInvite') }}</label>
          <p class="mt-3 text-sm font-semibold">{{ $t('bids.extraCategories') }}</p>
          <div class="mt-1 flex flex-wrap gap-2">
            <label v-for="c in tenderable" :key="c.id" class="flex items-center gap-1.5 rounded-full border border-gray-300 px-3 py-1 text-xs"><input v-model="prefs.categoryIds" type="checkbox" :value="c.id" :disabled="readOnly" @change="savePrefs" /> {{ (locale === 'am' && c.nameAm) || c.nameEn }}</label>
          </div>
          <p v-if="prefsNotice" class="mt-2 text-xs text-green-700">{{ prefsNotice }}</p>
          <p v-if="prefsError" class="text-sm text-red-700" role="alert" data-testid="prefs-error">{{ prefsError }}</p>
        </section>
      </template>
    </div>
  </WorkspaceLayout>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { marketApi, money } from '../api/market.api'
import { bidApi } from '../api/tender.api'
import TenderCard from '../components/TenderCard.vue'
import WorkspaceNav from '@/features/workspace/components/WorkspaceNav.vue'
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import DataTable from '@/shared/components/DataTable.vue'
import { tr } from '@/i18n/autoText'
import { pendingJoinRequest } from '@/features/workspace/pendingMembership'

// Waiting for the company admin's approval: shown, nothing can be changed.
const readOnly = computed(() => !!pendingJoinRequest.value)
const { t, locale } = useI18n()
const invited = ref([])
const mine = ref([])
const tenderable = ref([])
const prefs = reactive({ autoInvite: true, categoryIds: [] })
const loading = ref(true)
const error = ref('')
const prefsNotice = ref('')
const prefsError = ref('')
// `value` is what a column is searched and sorted by when that is not the field itself.
const columns = computed(() => [
  { key: 'tenderReference', label: t('tender.reference'), nowrap: true },
  { key: 'tenderTitle', label: t('tender.title') },
  { key: 'totalAmount', label: t('tender.amount'), align: 'right', nowrap: true, value: (b) => (b.totalAmount == null ? null : Number(b.totalAmount)), searchable: false },
  { key: 'status', label: t('quotes.statusLabel'), value: (b) => t(`tender.bidStatus.${b.status}`) },
  { key: 'updatedAt', label: t('bids.lastUpdate'), searchable: false },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])
function localized(p) {
  return `${locale.value === 'am' ? '/am' : ''}${p}`
}
async function savePrefs() {
  prefsError.value = ''
  prefsNotice.value = ''
  try {
    const p = await bidApi.savePrefs({ autoInvite: prefs.autoInvite, categoryIds: prefs.categoryIds })
    prefs.autoInvite = p.autoInvite
    prefs.categoryIds = p.categoryIds
    prefsNotice.value = t('bids.prefsSaved')
  } catch (e) {
    // Shown beside the preferences; the page-level error would replace the whole page.
    prefsError.value = e?.response?.data?.message || t('market.loadError')
  }
}
onMounted(async () => {
  try {
    const [inv, my, p, cats] = await Promise.all([bidApi.invitations(), bidApi.mine(), bidApi.prefs(), marketApi.categories()])
    invited.value = inv
    mine.value = my
    prefs.autoInvite = p.autoInvite
    prefs.categoryIds = p.categoryIds
    tenderable.value = cats.flatMap((g) => g.children).filter((c) => c.tenderable)
  } catch (e) {
    error.value = e?.response?.status === 403 ? e.response.data?.message || t('bids.noOrganization') : e?.response?.data?.message || t('market.loadError')
  } finally {
    loading.value = false
  }
})
</script>
