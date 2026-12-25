<template>
  <AdminLayout>
    <div class="space-y-6">
      <div>
        <h1 class="text-2xl sm:text-3xl font-bold text-admin-fg">{{ tr('TIN changes') }}</h1>
        <p class="mt-2 text-sm text-admin-subtle">{{ tr('A verified company cannot change its TIN by itself: it asks, and the TIN in use stays until one of us approves. eTrade helps the check; it does not prove who owns the company.') }}</p>
      </div>

      <!-- The shared table: the server searches, filters, sorts and pages the queue. -->
      <DataTable v-bind="table" :columns="columns" :empty-text="tr('No TIN change matches.')" :row-test-id="(c) => `tin-change-${c.id}`" min-width="60rem" @query="loadTable">
        <template #toolbar>
          <div class="flex flex-wrap gap-2" role="tablist">
            <button
              v-for="s in TABS"
              :key="s ?? 'ALL'"
              type="button"
              role="tab"
              :aria-selected="status === s"
              class="rounded-full px-3 py-1 text-xs font-semibold"
              :class="status === s ? 'bg-admin-accent text-admin-accent-fg' : 'border border-admin-line/20 bg-admin-surface text-admin-muted hover:text-admin-fg'"
              :data-testid="`tab-${s ?? 'ALL'}`"
              @click="setStatus(s)"
            >
              {{ s ? trv(words(s)) : tr('All') }}
            </button>
          </div>
        </template>
        <template #cell-etradeOutcome="{ row }">
          <span class="rounded-full px-2 py-0.5 text-[11px] font-semibold" :class="outcomeClass(row)">{{ trv(etradeOutcomeWords(row)) }}</span>
          <span v-if="row.tinUsedByOther" class="ms-2 rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-700" data-testid="flag-used">{{ tr('Held by another company') }}</span>
        </template>
        <template #cell-status="{ row }">
          <span class="rounded-full px-2 py-0.5 text-[11px] font-semibold" :class="TIN_CHANGE_STATUS_CLASS[row.status]">{{ trv(words(row.status)) }}</span>
        </template>
        <template #cell-actions="{ row }">
          <button type="button" class="btn-primary" :data-testid="`review-${row.id}`" @click="open(row)">{{ tr('Review') }}</button>
        </template>
      </DataTable>
    </div>

    <!-- The request: read and decided in a pop-up; a failure is shown inside it. -->
    <PopUp v-if="opened" :title="opened.organizationName || tr('TIN changes')" size="xl" tone="admin" testid="tin-change-popup" @close="opened = null">
      <div class="space-y-5 text-sm text-admin-fg" data-testid="tin-change-case">
        <p v-if="caseError" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert" data-testid="case-error">{{ caseError }}</p>

        <div class="flex flex-wrap items-center gap-2">
          <span class="rounded-full px-2 py-0.5 text-[11px] font-semibold" :class="TIN_CHANGE_STATUS_CLASS[opened.status]" data-testid="case-status">{{ trv(words(opened.status)) }}</span>
          <span class="rounded-full px-2 py-0.5 text-[11px] font-semibold" :class="outcomeClass(opened)" data-testid="case-outcome">{{ trv(etradeOutcomeWords(opened)) }}</span>
          <span v-if="opened.tinUsedByOther" class="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-700">{{ tr('Held by another company') }}</span>
        </div>

        <dl class="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2">
          <div v-for="f in facts" :key="f.label" class="flex gap-2"><dt class="text-admin-subtle">{{ f.label }}</dt><dd class="break-all">{{ f.value || '—' }}</dd></div>
        </dl>
        <p v-if="opened.reviewNote" class="rounded-lg bg-admin-sunken/60 px-3 py-2">{{ tr('Note') }}: {{ opened.reviewNote }}</p>

        <section>
          <h3 class="mb-2 text-xs font-semibold uppercase tracking-wide text-admin-subtle">{{ tr('What eTrade returned for the new TIN') }}</h3>
          <!-- The record as it was when eTrade was asked: kept with the request. -->
          <EtradeCheck v-if="opened.etradeSnapshot" tone="admin" :record="opened.etradeSnapshot" />
          <p v-else-if="opened.etradeOutcome === 'NOT_FOUND'" class="rounded-lg bg-amber-50 px-3 py-2 text-amber-900" data-testid="case-not-found">{{ tr('eTrade has no business registered under this TIN.') }}</p>
          <p v-else class="rounded-lg bg-amber-50 px-3 py-2 text-amber-900" data-testid="case-unavailable">{{ tr('eTrade could not be asked when the request was made. Ask again, or decide on the documents of the company.') }}</p>
        </section>

        <section v-if="opened.status === 'PENDING'" class="flex flex-wrap items-center justify-end gap-2 border-t border-admin-line/10 pt-4" data-testid="case-actions">
          <button type="button" class="btn btn-outline btn-sm" :disabled="busy" data-testid="case-recheck" @click="recheck">{{ busy ? tr('Checking…') : tr('Ask eTrade again') }}</button>
          <RowActionForm :label="tr('Reject')" look="danger" :hint="tr('The company reads the reason. Its TIN stays as it is.')" testid="case-reject" tone="admin" :fields="[{ key: 'note', label: tr('Reason'), type: 'textarea', required: true, maxlength: 2000 }]" :action="(typed) => decide('reject', String(typed.note || ''))" />
          <RowActionForm :label="tr('Approve the new TIN')" look="primary" :hint="tr('The new TIN comes into use now. The certificate of the old TIN is set aside and the TIN document of the company goes back to review, so its verification falls until the new certificate is checked.')" testid="case-approve" tone="admin" :fields="[{ key: 'note', label: tr('Note'), type: 'textarea', maxlength: 2000 }]" :action="(typed) => decide('approve', String(typed.note || ''))" />
        </section>
      </div>
    </PopUp>
  </AdminLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import AdminLayout from '../components/AdminLayout.vue'
import DataTable from '@/shared/components/DataTable.vue'
import PopUp from '@/shared/components/PopUp.vue'
import RowActionForm from '@/shared/components/RowActionForm.vue'
import EtradeCheck from '@/shared/components/EtradeCheck.vue'
import { tr, trv } from '@/i18n/autoText'
import { useServerTable } from '@/shared/api/serverTable'
import { companyTinApi, etradeOutcomeWords, TIN_CHANGE_STATUS_CLASS, type TinChange, type TinChangeStatus } from '@/features/workspace/api/companyTin.api'
import { refreshAdminBadges } from '../composables/useAdmin'

/** The admins' queue of TIN change requests and the request each row opens. */
const TABS: (TinChangeStatus | null)[] = ['PENDING', 'APPROVED', 'REJECTED', null]
const status = ref<TinChangeStatus | null>('PENDING')
const { table, load: loadTable } = useServerTable((params: Record<string, unknown>) => companyTinApi.adminList(params), {
  sort: { key: 'createdAt', dir: 'asc' },
  extra: () => ({ status: status.value }),
  failed: tr('The TIN changes could not be loaded.')
})

const words = (s?: string | null) => {
  const w = (s || '').toLowerCase().replace(/_/g, ' ')
  return w ? w[0].toUpperCase() + w.slice(1) : ''
}
const when = (iso?: string | null) => (iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '')
const outcomeClass = (c: TinChange) =>
  c.etradeOutcome === 'FOUND' && c.etradeNameMatches !== false ? 'bg-green-100 text-green-700' : c.etradeOutcome === 'FOUND' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'

const columns = computed(() => [
  // The company's name is not a field of the request: it is shown, not filtered or sorted by.
  { key: 'organizationName', label: tr('Company'), sortable: false, filter: false },
  { key: 'currentTin', label: tr('TIN in use') },
  { key: 'requestedTin', label: tr('New TIN') },
  { key: 'etradeOutcome', label: tr('eTrade'), value: (c: TinChange) => trv(etradeOutcomeWords(c)) },
  { key: 'createdAt', label: tr('Asked on'), nowrap: true, value: (c: TinChange) => when(c.createdAt), exportValue: (c: TinChange) => c.createdAt || '' },
  // The state is chosen with the tabs above the table.
  { key: 'status', label: tr('Status'), filter: false, value: (c: TinChange) => trv(words(c.status)) },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])

function setStatus(s: TinChangeStatus | null) {
  status.value = s
  loadTable({ page: 0 })
}

// ---- the opened request
const opened = ref<TinChange | null>(null)
const caseError = ref('')
const busy = ref(false)
const facts = computed(() => {
  const c = opened.value
  if (!c) return []
  return [
    { label: tr('TIN in use'), value: c.currentTin },
    { label: tr('New TIN'), value: c.requestedTin },
    { label: tr('Why it changes'), value: c.reason },
    { label: tr('Asked by'), value: c.requestedByName },
    { label: tr('Asked on'), value: when(c.createdAt) },
    { label: tr('eTrade asked on'), value: when(c.etradeCheckedAt) },
    { label: tr('Decided by'), value: c.reviewedByName },
    { label: tr('Decided on'), value: when(c.reviewedAt) }
  ]
})

async function open(row: TinChange) {
  caseError.value = ''
  opened.value = row
  try {
    opened.value = await companyTinApi.adminGet(row.id)
  } catch (e: any) {
    caseError.value = e?.response?.data?.message || tr('The request could not be loaded.')
  }
}

async function recheck() {
  if (!opened.value) return
  busy.value = true
  caseError.value = ''
  try {
    opened.value = await companyTinApi.act(opened.value.id, 'recheck')
    await loadTable()
  } catch (e: any) {
    caseError.value = e?.response?.data?.message || tr('eTrade could not be asked.')
  } finally {
    busy.value = false
  }
}

/** A failure is thrown to the form that asked, which shows it. */
async function decide(step: 'approve' | 'reject', note: string) {
  if (!opened.value) return
  opened.value = await companyTinApi.act(opened.value.id, step, note)
  refreshAdminBadges()
  await loadTable()
}

onMounted(() => loadTable())
</script>
