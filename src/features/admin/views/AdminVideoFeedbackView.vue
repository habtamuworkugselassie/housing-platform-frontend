<template>
  <AdminLayout>
    <div class="space-y-6">
      <div>
        <h1 class="text-2xl sm:text-3xl font-bold text-admin-fg">{{ $t('admin.videoFeedback.title') }}</h1>
        <p class="mt-2 text-sm text-admin-subtle">{{ $t('admin.videoFeedback.subtitle') }}</p>
      </div>

      <!-- The shared table (shared/components/DataTable.vue). The server searches, filters, sorts and
           pages the whole list; the status buttons sit in the table's toolbar. -->
      <DataTable
        v-bind="table"
        :columns="columns"
        :empty-text="$t('admin.videoFeedback.empty')"
        min-width="72rem"
        @query="loadTable"
      >
        <template #toolbar>
          <button
            v-for="opt in statusFilters"
            :key="opt.value"
            type="button"
            class="rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors"
            :class="statusFilter === opt.value
              ? 'border-primary-400 bg-primary-500/15 text-admin-fg'
              : 'border-admin-line/20 text-admin-subtle hover:text-admin-fg'"
            :data-testid="`video-status-${opt.value || 'all'}`"
            @click="setFilter(opt.value)"
          >
            {{ opt.label }}
          </button>
        </template>
        <template #cell-video="{ row }">
          <div class="aspect-video w-56 overflow-hidden rounded-lg bg-black">
            <video :src="mediaUrl(row.videoUrl)" class="h-full w-full" controls preload="metadata" playsinline />
          </div>
        </template>
        <template #cell-submitterName="{ row }">
          <p class="text-sm font-semibold text-admin-fg">{{ row.submitterName }}</p>
          <p class="break-all text-xs text-admin-subtle">{{ row.submitterEmail }}</p>
        </template>
        <template #cell-submitterRole="{ row }">
          <span
            class="rounded px-1.5 py-0.5 text-xs font-semibold uppercase tracking-wide"
            :class="row.submitterRole === 'EXHIBITOR' ? 'bg-primary-500/20 text-primary-300' : 'bg-admin-line/20 text-admin-subtle'"
          >
            {{ roleLabel(row) }}
          </span>
        </template>
        <template #cell-caption="{ row }"><p v-if="row.caption" class="min-w-[12rem] whitespace-pre-line text-sm text-admin-muted">{{ row.caption }}</p></template>
        <template #cell-status="{ row }">
          <span class="rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide" :class="statusBadgeClass(row.status)">{{ row.status }}</span>
        </template>
        <template #cell-createdAt="{ row }"><span class="text-xs text-admin-faint">{{ formatDate(row.createdAt) }}</span></template>
        <template #cell-actions="{ row }">
          <div class="flex flex-wrap items-center justify-end gap-2">
            <button
              v-if="row.status !== 'APPROVED'"
              type="button"
              :disabled="busyId === row.id"
              class="rounded-lg bg-admin-accent px-3 py-1.5 text-xs font-semibold text-admin-accent-fg hover:bg-admin-accent-hover disabled:opacity-50"
              @click="approve(row)"
            >
              {{ $t('admin.videoFeedback.approve') }}
            </button>
            <button
              v-if="row.status !== 'REJECTED'"
              type="button"
              :disabled="busyId === row.id"
              class="rounded-lg border border-admin-line/30 px-3 py-1.5 text-xs font-medium text-admin-muted hover:text-admin-fg disabled:opacity-50"
              @click="reject(row)"
            >
              {{ $t('admin.videoFeedback.reject') }}
            </button>
            <button
              type="button"
              :disabled="busyId === row.id"
              class="rounded-lg border border-red-500/40 px-3 py-1.5 text-xs font-medium text-admin-danger hover:bg-red-500/10 disabled:opacity-50"
              @click="remove(row)"
            >
              {{ $t('admin.videoFeedback.delete') }}
            </button>
          </div>
        </template>
      </DataTable>
    </div>
  </AdminLayout>
</template>

<script setup>
import { confirmDialog } from '@/shared/dialogs'
import { ref, computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import AdminLayout from '../components/AdminLayout.vue'
import { adminApi } from '../api/admin.api'
import { mediaUrl } from '@/shared/api/client'
import DataTable from '@/shared/components/DataTable.vue'
import { useServerTable } from '@/shared/api/serverTable'
import { tr } from '@/i18n/autoText'

const { t } = useI18n()
const statusFilter = ref('PENDING')
const busyId = ref('')
const { table, load: loadTable } = useServerTable((params) => adminApi.listVideoFeedback(params), {
  sort: { key: 'createdAt', dir: 'desc' },
  extra: () => ({ status: statusFilter.value }),
  failed: t('admin.videoFeedback.loadError')
})
const load = (toPage) => loadTable(typeof toPage === 'number' ? { page: toPage } : undefined)

const roleLabel = (item) => (item.submitterRole === 'EXHIBITOR' ? t('admin.videoFeedback.roleExhibitor') : t('admin.videoFeedback.roleVisitor'))

// `value` is what a column is searched and sorted by.
const columns = computed(() => [
  { key: 'video', label: tr('Video'), sortable: false, searchable: false },
  { key: 'submitterName', label: tr('Submitted by'), value: (i) => [i.submitterName, i.submitterEmail].filter(Boolean).join(' ') },
  { key: 'submitterRole', label: tr('Role'), value: (i) => roleLabel(i) },
  { key: 'companyName', label: tr('Company') },
  { key: 'caption', label: tr('Caption') },
  // The status is chosen with the buttons above the table.
  { key: 'status', label: tr('Status'), filter: false },
  { key: 'createdAt', label: tr('Submitted'), nowrap: true, searchable: false },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])

const statusFilters = computed(() => [
  { value: 'PENDING', label: t('admin.videoFeedback.filterPending') },
  { value: 'APPROVED', label: t('admin.videoFeedback.filterApproved') },
  { value: 'REJECTED', label: t('admin.videoFeedback.filterRejected') },
  { value: '', label: t('admin.videoFeedback.filterAll') }
])

function statusBadgeClass(status) {
  if (status === 'APPROVED') return 'bg-green-500/20 text-green-300'
  if (status === 'REJECTED') return 'bg-red-500/20 text-red-300'
  return 'bg-amber-500/20 text-amber-300'
}

function formatDate(iso) {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleString()
  } catch {
    return iso
  }
}

function setFilter(value) {
  statusFilter.value = value
  load(0)
}

async function approve(item) {
  busyId.value = item.id
  try {
    await adminApi.approveVideoFeedback(item.id)
    await load()
  } finally {
    busyId.value = ''
  }
}

async function reject(item) {
  busyId.value = item.id
  try {
    await adminApi.rejectVideoFeedback(item.id)
    await load()
  } finally {
    busyId.value = ''
  }
}

async function remove(item) {
  if (!await confirmDialog(t('admin.videoFeedback.confirmDelete'))) return
  busyId.value = item.id
  try {
    await adminApi.deleteVideoFeedback(item.id)
    await load()
  } finally {
    busyId.value = ''
  }
}

onMounted(() => load(0))
</script>
