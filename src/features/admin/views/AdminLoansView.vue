<template>
  <AdminLayout>
    <div class="space-y-6">
      <div>
        <h1 class="text-2xl sm:text-3xl font-bold text-admin-fg">Loan Management</h1>
        <p class="mt-2 text-sm text-admin-subtle">{{ $t('admin.manageLoanApplications') }}</p>
      </div>

      <!-- The shared table (shared/components/DataTable.vue): search, sort and filter are its own.
           The status is filtered by the server, so its control sits in the table's toolbar. -->
      <DataTable
        :columns="columns"
        :rows="loans"
        :loading="loading"
        :error="loadError"
        :empty-text="$tr('No loan applications.')"
        :page="page"
        :total-pages="totalPages"
        :total="total"
        min-width="56rem"
        clickable
        @page="loadLoans"
        @row-click="viewLoan"
      >
        <template #toolbar>
          <select v-model="filters.status" class="rounded-lg border border-admin-line/20 bg-admin-sunken/40 px-2 py-1.5 text-sm text-admin-fg" data-testid="loans-status" @change="loadLoans(0)">
            <option value="">All Status</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </template>
        <template #cell-applicantName="{ row }">
          <div class="text-sm font-medium text-admin-fg">{{ row.applicantName || 'N/A' }}</div>
          <div class="text-sm text-admin-subtle">{{ row.applicantEmail || 'N/A' }}</div>
        </template>
        <template #cell-amount="{ row }">{{ formatPrice(row.loanAmountEtb, row.loanAmountUsd) }}</template>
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
                  <label class="block text-sm font-medium text-admin-subtle">Loan Amount (ETB)</label>
                  <p class="mt-1 text-sm text-admin-fg">{{ viewingLoan.loanAmountEtb ? formatPrice(viewingLoan.loanAmountEtb, 'ETB') : 'N/A' }}</p>
                </div>
                <div>
                  <label class="block text-sm font-medium text-admin-subtle">Loan Amount (USD)</label>
                  <p class="mt-1 text-sm text-admin-fg">{{ viewingLoan.loanAmountUsd ? formatPrice(viewingLoan.loanAmountUsd, 'USD') : 'N/A' }}</p>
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
import AdminLayout from '../components/AdminLayout.vue'
import { adminApi } from '../api/admin.api'
import { formatPrice } from '@/shared/utils'

const loading = ref(false)
const loans = ref([])
const filters = ref({ status: '' })

const showViewDialog = ref(false)
const viewingLoan = ref(null)

// What each column holds. `value` is what the column is searched and sorted by when that is not
// the field itself (an amount is sorted as a number, not as its printed text).
const columns = computed(() => [
  { key: 'applicantName', label: tr('Applicant'), value: (r) => `${r.applicantName || ''} ${r.applicantEmail || ''}`.trim() },
  { key: 'propertyTitle', label: tr('Property') },
  { key: 'amount', label: tr('Amount'), value: (r) => Number(r.loanAmountEtb ?? r.loanAmountUsd ?? 0), searchable: false },
  { key: 'status', label: tr('Status') },
  { key: 'createdAt', label: tr('Applied'), nowrap: true },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])

const page = ref(0)
const totalPages = ref(0)
const total = ref(null)
const loadError = ref('')

// The server pages this list; the table asks for a page and this loads it.
const loadLoans = async (toPage = 0) => {
  loading.value = true
  loadError.value = ''
  try {
    const data = await adminApi.getLoanApplications(filters.value, { page: typeof toPage === 'number' ? toPage : 0, size: 50 })
    const paged = data && 'content' in data
    loans.value = paged ? data.content : data
    page.value = paged ? data.number ?? 0 : 0
    totalPages.value = paged ? data.totalPages ?? 0 : 0
    total.value = paged ? data.totalElements ?? null : null
  } catch (err) {
    loadError.value = err?.response?.data?.message || tr('Could not load the loan applications.')
  } finally {
    loading.value = false
  }
}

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
