<template>
  <AdminLayout>
    <div class="space-y-6">
      <div>
        <h1 class="text-2xl sm:text-3xl font-bold text-admin-fg">Loan Management</h1>
        <p class="mt-2 text-sm text-admin-subtle">{{ $t('admin.manageLoanApplications') }}</p>
      </div>

      <!-- The shared table (shared/components/DataTable.vue). The server searches, filters, sorts and
           pages the whole list, and names the statuses there are. -->
      <DataTable v-bind="table" :columns="columns" :empty-text="$tr('No loan applications.')" min-width="56rem" clickable @query="loadLoans" @row-click="viewLoan">
        <template #cell-applicantName="{ row }">
          <div class="text-sm font-medium text-admin-fg">{{ row.applicantName || 'N/A' }}</div>
          <div class="text-sm text-admin-subtle">{{ row.applicantEmail || 'N/A' }}</div>
        </template>
        <template #cell-requestedAmount="{ row }">{{ money(row) }}</template>
        <template #cell-status="{ row }">
          <span :class="['px-2 py-1 text-xs font-medium rounded', getStatusClass(row.status)]">{{ row.status }}</span>
        </template>
        <template #cell-createdAt="{ row }">{{ formatDate(row.createdAt) }}</template>
        <template #cell-actions="{ row }">
          <button class="text-admin-fg hover:text-primary-400 transition-colors" @click="viewLoan(row)">View</button>
        </template>
      </DataTable>

      <!-- View Loan Modal -->
      <div
        v-if="showViewDialog"
        class="fixed inset-0 bg-admin-nav/70 overflow-y-auto h-full w-full z-50 flex items-start justify-center pt-20 pb-8"
        @click.self="showViewDialog = false"
      >
        <div class="relative mx-auto p-5 border border-admin-line/10 w-full max-w-2xl shadow-lg rounded-md bg-admin-surface text-admin-fg">
          <div class="mt-3">
            <div class="flex items-center justify-between mb-4">
              <h3 class="text-lg font-medium text-admin-fg">Loan Application Details</h3>
              <button
                @click="showViewDialog = false"
                class="text-admin-subtle hover:text-primary-400 transition-colors"
              >
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div v-if="viewingLoan" class="space-y-4">
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-sm font-medium text-admin-subtle">Applicant Name</label>
                  <p class="mt-1 text-sm text-admin-fg">{{ viewingLoan.applicantName || 'N/A' }}</p>
                </div>
                <div>
                  <label class="block text-sm font-medium text-admin-subtle">Applicant Email</label>
                  <p class="mt-1 text-sm text-admin-fg">{{ viewingLoan.applicantEmail || 'N/A' }}</p>
                </div>
                <div>
                  <label class="block text-sm font-medium text-admin-subtle">Property</label>
                  <p class="mt-1 text-sm text-admin-fg">{{ viewingLoan.propertyTitle || 'N/A' }}</p>
                </div>
                <div>
                  <label class="block text-sm font-medium text-admin-subtle">Status</label>
                  <span
                    :class="[
                      'mt-1 inline-block px-2 py-1 text-xs font-medium rounded',
                      getStatusClass(viewingLoan.status)
                    ]"
                  >
                    {{ viewingLoan.status || 'N/A' }}
                  </span>
                </div>
                <div>
                  <label class="block text-sm font-medium text-admin-subtle">Amount</label>
                  <p class="mt-1 text-sm text-admin-fg">{{ money(viewingLoan) }}</p>
                </div>
                <div>
                  <label class="block text-sm font-medium text-admin-subtle">Bank</label>
                  <p class="mt-1 text-sm text-admin-fg">{{ viewingLoan.bankName || 'N/A' }}</p>
                </div>
                <div>
                  <label class="block text-sm font-medium text-admin-subtle">Applied Date</label>
                  <p class="mt-1 text-sm text-admin-fg">{{ formatDate(viewingLoan.createdAt) }}</p>
                </div>
                <div>
                  <label class="block text-sm font-medium text-admin-subtle">Loan ID</label>
                  <p class="mt-1 text-sm text-admin-fg">{{ viewingLoan.id || 'N/A' }}</p>
                </div>
              </div>
            </div>
            <div class="mt-6 flex justify-end">
              <button
                @click="showViewDialog = false"
                class="px-4 py-2 bg-admin-accent text-admin-accent-fg rounded-md hover:bg-admin-accent-hover transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </AdminLayout>
</template>

<script setup>
import { computed, ref, onMounted } from 'vue'
import DataTable from '@/shared/components/DataTable.vue'
import { tr } from '@/i18n/autoText'
import { useServerTable } from '@/shared/api/serverTable'
import AdminLayout from '../components/AdminLayout.vue'
import { adminApi } from '../api/admin.api'


const showViewDialog = ref(false)
const viewingLoan = ref(null)

// What each column holds. `value` is what the column is searched and sorted by when that is not
// the field itself (an amount is sorted as a number, not as its printed text).
const money = (r) => (r.requestedAmount == null ? '—' : `${r.currency || 'ETB'} ${Number(r.requestedAmount).toLocaleString()}`)
// The applicant and the property are named by the server from other records: it cannot sort or
// filter by them, and the table offers neither there. The search reads the application's own text.
const columns = computed(() => [
  { key: 'applicantName', label: tr('Applicant'), value: (r) => `${r.applicantName || ''} ${r.applicantEmail || ''}`.trim() },
  { key: 'propertyTitle', label: tr('Property') },
  { key: 'bankName', label: tr('Bank') },
  { key: 'requestedAmount', label: tr('Amount'), align: 'right', value: (r) => Number(r.requestedAmount ?? 0) },
  { key: 'status', label: tr('Status'), filter: 'select' },
  { key: 'createdAt', label: tr('Applied'), nowrap: true },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])

// The server searches, filters, sorts and pages this list.
const { table, load: loadLoans } = useServerTable((params) => adminApi.getLoanApplications(params), {
  sort: { key: 'createdAt', dir: 'desc' },
  failed: tr('Could not load the loan applications.')
})

const getStatusClass = (status) => {
  const classes = {
    PENDING: 'bg-admin-nav/30 text-admin-fg',
    APPROVED: 'bg-green-500/30 text-admin-ok',
    REJECTED: 'bg-red-500/30 text-admin-danger'
  }
  return classes[status] || 'bg-gray-500/30 text-admin-muted'
}

const formatDate = (dateString) => {
  if (!dateString) return 'N/A'
  return new Date(dateString).toLocaleDateString()
}

const viewLoan = (loan) => {
  viewingLoan.value = loan
  showViewDialog.value = true
}

onMounted(() => {
  loadLoans()
})
</script>
