<template>
  <AdminLayout>
    <div class="space-y-6">
      <div>
        <h1 class="text-2xl sm:text-3xl font-bold text-admin-fg">{{ $t('documents.admin.title') }}</h1>
        <p class="mt-2 text-sm text-admin-subtle">{{ $t('documents.admin.subtitle') }}</p>
      </div>

      <!-- The shared table (shared/components/DataTable.vue). The server searches, filters, sorts and
           pages the whole list; the status tabs sit in the table's toolbar. -->
      <DataTable
        v-bind="table"
        :columns="columns"
        :empty-text="$t('documents.admin.empty')"
        :row-test-id="(d) => `admin-doc-${d.id}`"
        min-width="64rem"
        @query="loadTable"
      >
        <template #toolbar>
          <div class="flex flex-wrap gap-2" role="tablist">
            <button
              v-for="s in FILTERS"
              :key="s ?? 'ALL'"
              type="button"
              role="tab"
              :aria-selected="status === s"
              class="rounded-full px-3 py-1 text-xs font-semibold"
              :class="status === s ? 'bg-admin-accent text-admin-accent-fg' : 'border border-admin-line/20 bg-admin-surface text-admin-muted hover:text-admin-fg'"
              :data-testid="`filter-${s ?? 'ALL'}`"
              @click="setStatus(s)"
            >
              <span v-if="s">{{ $t(`documents.status.${s}`) }}</span><span v-else>{{ $t('documents.admin.all') }}</span>
            </button>
          </div>
        </template>
        <template #cell-documentType="{ row }">
          <span class="font-semibold text-admin-fg">{{ $t(`documents.types.${row.documentType}`) }}</span>
        </template>
        <template #cell-status="{ row }">
          <span class="rounded-full px-2 py-0.5 text-[11px] font-semibold" :class="STATUS_CLASS[row.status]">{{ $t(`documents.status.${row.status}`) }}</span>
        </template>
        <template #cell-actions="{ row }">
          <div class="flex flex-wrap items-center justify-end gap-2">
            <button type="button" class="rounded-lg border border-admin-line/30 px-3 py-1.5 text-xs font-semibold text-admin-fg" @click="open(row)">{{ $t('documents.view') }}</button>
            <input v-model="notes[row.id]" type="text" maxlength="2000" :placeholder="$t('documents.admin.notePlaceholder')" :aria-label="$t('documents.admin.notePlaceholder')" class="min-w-[12rem] rounded-lg border border-admin-line/30 bg-transparent px-3 py-1.5 text-xs text-admin-fg" />
            <button v-if="row.status !== 'VERIFIED'" type="button" class="rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60" :disabled="busy === row.id" :data-testid="`verify-${row.id}`" @click="verify(row)">{{ $t('documents.admin.verify') }}</button>
            <button v-if="row.status !== 'REJECTED'" type="button" class="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60" :disabled="busy === row.id" :data-testid="`reject-${row.id}`" @click="reject(row)">{{ $t('documents.admin.reject') }}</button>
          </div>
        </template>
        <!-- The fingerprint of the file and the note of the last review. -->
        <template #expanded="{ row }">
          <p v-if="row.sha256" class="break-all font-mono text-[10px] text-admin-subtle">SHA-256 {{ row.sha256 }}</p>
          <p v-if="row.reviewNote" class="mt-1 whitespace-pre-line text-xs text-admin-muted">{{ $t('documents.admin.note') }}: {{ row.reviewNote }}</p>
          <p v-if="!row.sha256 && !row.reviewNote" class="text-xs text-admin-subtle">Nothing more is recorded for this document.</p>
        </template>
      </DataTable>
    </div>
  </AdminLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AdminLayout from '../components/AdminLayout.vue'
import DataTable from '@/shared/components/DataTable.vue'
import { tr } from '@/i18n/autoText'
import { useServerTable } from '@/shared/api/serverTable'
import { openProtectedFile } from '@/shared/api/protectedFile'
import { documentsApi, type PropertyDocument, type PropertyDocumentStatus } from '@/features/property/api/documents.api'

/** Admins check sellers' title deeds and lease contracts before they appear in agreements. */
const { t } = useI18n()
const FILTERS: (PropertyDocumentStatus | null)[] = ['PENDING', 'VERIFIED', 'REJECTED', null]
const STATUS_CLASS: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-800',
  VERIFIED: 'bg-green-100 text-green-700',
  REJECTED: 'bg-red-100 text-red-700'
}

const status = ref<PropertyDocumentStatus | null>('PENDING')
// The server searches, filters, sorts and pages the list; oldest first, the next to review on top.
const { table, load: loadTable, error, rows: docs } = useServerTable((params: Record<string, unknown>) => documentsApi.adminList(params), {
  sort: { key: 'createdAt', dir: 'asc' },
  extra: () => ({ status: status.value }),
  failed: t('documents.errors.loadFailed')
})
const load = () => loadTable()
const busy = ref<string | null>(null)
const notes = reactive<Record<string, string>>({})

const columns = computed(() => [
  { key: 'documentType', label: tr('Document'), value: (d: PropertyDocument) => t(`documents.types.${d.documentType}`) },
  { key: 'documentNumber', label: tr('Number') },
  { key: 'propertyTitle', label: tr('Property') },
  { key: 'issuingAuthority', label: tr('Issued by') },
  { key: 'issuedOn', label: tr('Issued on'), nowrap: true },
  { key: 'fileName', label: tr('File') },
  // The status is chosen with the tabs above the table.
  { key: 'status', label: tr('Status'), filter: false, value: (d: PropertyDocument) => t(`documents.status.${d.status}`) },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])

function setStatus(s: PropertyDocumentStatus | null) {
  status.value = s
  loadTable({ page: 0 })
}

async function review(d: PropertyDocument, action: 'verify' | 'reject') {
  busy.value = d.id
  error.value = null
  try {
    const updated = action === 'verify' ? await documentsApi.verify(d.id, notes[d.id]) : await documentsApi.reject(d.id, notes[d.id] ?? '')
    docs.value = docs.value.map((x) => (x.id === d.id ? updated : x))
    // It leaves the filtered list once its status no longer matches: read the page again, so the
    // count under the table and the pages are right and the next document moves up.
    if (status.value && updated.status !== status.value) await load()
  } catch (err: any) {
    error.value = err?.response?.data?.message || t('documents.errors.reviewFailed')
  } finally {
    busy.value = null
  }
}
const verify = (d: PropertyDocument) => review(d, 'verify')
const reject = (d: PropertyDocument) => review(d, 'reject')

async function open(d: PropertyDocument) {
  try {
    await openProtectedFile(documentsApi.adminFilePath(d.id))
  } catch {
    error.value = t('documents.errors.openFailed')
  }
}

onMounted(load)
</script>
