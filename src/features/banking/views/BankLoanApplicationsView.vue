<template>
  <WorkspaceLayout active="loanApplications">
    <div class="mb-8">
      <h1 class="text-3xl font-bold text-gray-900">Loan Applications Review</h1>
      <p class="mt-2 text-sm text-gray-500">{{ $t('banking.reviewManageLoanApplications') }}</p>
    </div>

    <!-- Filter Tabs -->
    <div class="mb-6 border-b border-gray-200">
      <nav class="-mb-px flex space-x-8">
        <button
          v-for="filter in statusFilters"
          :key="filter.value"
          @click="selectedStatus = filter.value"
          :class="[
            'whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors',
            selectedStatus === filter.value
              ? 'border-gray-200 text-gray-900'
              : 'border-transparent text-gray-500 hover:text-primary-700 hover:border-gray-300'
          ]"
        >
          {{ filter.label }}
          <span v-if="filter.count !== undefined" class="ml-2 bg-white/10 text-gray-600 py-0.5 px-2 rounded-full text-xs">
            {{ filter.count }}
          </span>
        </button>
      </nav>
    </div>

    <!-- The shared table: search, sort and paging are its own; a click on a row opens the application. -->
    <DataTable
      tone="plain"
      clickable
      :columns="columns"
      :rows="filteredApplications"
      :loading="loading"
      :error="error"
      :empty-text="$t('banking.noLoanApplicationsFound')"
      :initial-sort="{ key: 'createdAt', dir: 'desc' }"
      :row-test-id="(a) => `loan-application-${a.id}`"
      min-width="860px"
      @row-click="(a) => viewDetails(a.id)"
    >
      <template #cell-id="{ row: a }">
        <span class="font-semibold text-gray-900">Application #{{ a.id.substring(0, 8) }}</span>
      </template>
      <template #cell-status="{ row: a }">
        <span :class="['inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium', getStatusColor(a.status)]">{{ a.status }}</span>
      </template>
      <template #cell-requestedAmount="{ row: a }">
        <span class="font-semibold text-gray-900">{{ formatPrice(a.requestedAmount, a.currency || 'ETB') }}</span>
      </template>
      <template #cell-requestedTenureMonths="{ row: a }">{{ a.requestedTenureMonths }} months</template>
      <template #cell-buyerId="{ row: a }"><span v-if="a.buyerId">{{ a.buyerId.substring(0, 8) }}...</span><span v-else>—</span></template>
      <template #cell-createdAt="{ row: a }">{{ formatDate(a.createdAt) }}</template>
      <template #cell-actions="{ row: a }">
        <div class="flex flex-wrap items-center justify-end gap-2">
          <button
            v-if="a.status === 'SUBMITTED' && !readOnly"
            type="button"
            @click="moveToReview(a.id)"
            class="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Start Review
          </button>
          <button
            v-if="a.status === 'UNDER_REVIEW' && !readOnly"
            type="button"
            @click="showApproveModal(a)"
            class="px-3 py-1 text-sm bg-green-600 text-white rounded hover:bg-green-700"
          >
            Approve
          </button>
          <button
            v-if="a.status === 'UNDER_REVIEW' && !readOnly"
            type="button"
            @click="showRejectModal(a)"
            class="px-3 py-1 text-sm bg-red-600 text-white rounded hover:bg-red-700"
          >
            Reject
          </button>
          <router-link :to="`/workspace/loans/${a.id}`" class="font-semibold text-primary-700 hover:underline" :data-testid="`view-${a.id}`">View</router-link>
        </div>
      </template>
      <template #expanded="{ row: a }">
        <p class="text-xs font-medium text-gray-500">Purpose</p>
        <p class="text-sm text-gray-900 mt-1"><span v-if="a.purpose">{{ a.purpose }}</span><span v-else>—</span></p>
      </template>
    </DataTable>

    <!-- Approve Modal -->
    <div
      v-if="showApproveModalFlag && selectedApplication"
      class="fixed inset-0 bg-white overflow-y-auto h-full w-full z-50"
      @click.self="closeApproveModal"
    >
      <div class="relative top-20 mx-auto p-5 w-full max-w-2xl">
        <div class="bg-white border border-gray-200 rounded-lg p-6">
          <h3 class="text-lg font-medium text-gray-900 mb-4">Approve Loan Application</h3>
          
          <form @submit.prevent="approveApplication" class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-gray-500">Approved Amount *</label>
              <input
                v-model.number="approvalForm.approvedAmount"
                type="number"
                min="0"
                step="0.01"
                required
                class="mt-1 block w-full border border-gray-300 bg-gray-50 text-gray-900 rounded-md px-3 py-2 focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
              />
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-500">Approved Interest Rate (%) *</label>
              <input
                v-model.number="approvalForm.approvedInterestRate"
                type="number"
                min="0"
                max="100"
                step="0.01"
                required
                class="mt-1 block w-full border border-gray-300 bg-gray-50 text-gray-900 rounded-md px-3 py-2 focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
              />
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-500">Approved Tenure (months) *</label>
              <input
                v-model.number="approvalForm.approvedTenureMonths"
                type="number"
                min="1"
                required
                class="mt-1 block w-full border border-gray-300 bg-gray-50 text-gray-900 rounded-md px-3 py-2 focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
              />
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-500">Approval Notes</label>
              <textarea
                v-model="approvalForm.approvalNotes"
                rows="3"
                :placeholder="$t('banking.approvalNotesPlaceholder')"
                class="mt-1 block w-full border border-white/20 bg-white/5 text-white placeholder-gray-400 rounded-md px-3 py-2 focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
              />
            </div>

            <p v-if="approveError" class="text-sm text-red-600" role="alert" data-testid="loan-approve-error">{{ approveError }}</p>
            <div class="flex justify-end gap-3 pt-4">
              <button
                type="button"
                @click="closeApproveModal"
                class="px-4 py-2 bg-white text-black rounded-md hover:bg-primary-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                :disabled="submitting"
                class="px-4 py-2 bg-white text-black rounded-md hover:bg-primary-100 disabled:opacity-50 disabled:bg-white/50"
              >
                {{ submitting ? 'Approving...' : 'Approve' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>

    <!-- Reject Modal -->
    <div
      v-if="showRejectModalFlag && selectedApplication"
      class="fixed inset-0 bg-white overflow-y-auto h-full w-full z-50"
      @click.self="closeRejectModal"
    >
      <div class="relative top-20 mx-auto p-5 w-full max-w-2xl">
        <div class="bg-white border border-gray-200 rounded-lg p-6">
          <h3 class="text-lg font-medium text-gray-900 mb-4">Reject Loan Application</h3>
          
          <form @submit.prevent="rejectApplication" class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-gray-500">Rejection Reason *</label>
              <textarea
                v-model="rejectionForm.rejectionReason"
                rows="4"
                required
                :placeholder="$t('banking.rejectionReasonPlaceholder')"
                class="mt-1 block w-full border border-white/20 bg-white/5 text-white placeholder-gray-400 rounded-md px-3 py-2 focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
              />
            </div>

            <p v-if="rejectError" class="text-sm text-red-600" role="alert" data-testid="loan-reject-error">{{ rejectError }}</p>
            <div class="flex justify-end gap-3 pt-4">
              <button
                type="button"
                @click="closeRejectModal"
                class="px-4 py-2 bg-white text-black rounded-md hover:bg-primary-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                :disabled="submitting"
                class="px-4 py-2 bg-white text-black rounded-md hover:bg-primary-100 disabled:opacity-50 disabled:bg-white/50"
              >
                {{ submitting ? 'Rejecting...' : 'Reject' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </WorkspaceLayout>
</template>

<script setup>
import { confirmDialog } from '@/shared/dialogs'
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import DataTable from '@/shared/components/DataTable.vue'
import { tr } from '@/i18n/autoText'
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import api from '@/shared/api/client'
import { formatPrice as formatCurrencyPrice } from '@/shared/utils'
import { pendingJoinRequest } from '@/features/workspace/pendingMembership'

// Waiting for the company admin's approval: shown, nothing can be changed.
const readOnly = computed(() => !!pendingJoinRequest.value)

const router = useRouter()

const loading = ref(false)
const submitting = ref(false)
const error = ref('')
const applications = ref([])
const selectedStatus = ref('ALL')
const showApproveModalFlag = ref(false)
const showRejectModalFlag = ref(false)
const approveError = ref('')
const rejectError = ref('')
const selectedApplication = ref(null)

const approvalForm = ref({
  approvedAmount: 0,
  approvedInterestRate: 0,
  approvedTenureMonths: 0,
  approvalNotes: ''
})

const rejectionForm = ref({
  rejectionReason: ''
})

const statusFilters = computed(() => {
  const all = applications.value.length
  const submitted = applications.value.filter(a => a.status === 'SUBMITTED').length
  const underReview = applications.value.filter(a => a.status === 'UNDER_REVIEW').length
  const approved = applications.value.filter(a => a.status === 'APPROVED').length
  const rejected = applications.value.filter(a => a.status === 'REJECTED').length

  return [
    { label: tr('All'), value: 'ALL', count: all },
    { label: tr('Submitted'), value: 'SUBMITTED', count: submitted },
    { label: tr('Under Review'), value: 'UNDER_REVIEW', count: underReview },
    { label: tr('Approved'), value: 'APPROVED', count: approved },
    { label: tr('Rejected'), value: 'REJECTED', count: rejected }
  ]
})

const columns = computed(() => [
  { key: 'id', label: tr('Application') },
  { key: 'status', label: tr('Status') },
  { key: 'requestedAmount', label: tr('Requested Amount'), nowrap: true, value: (a) => (a.requestedAmount == null ? null : Number(a.requestedAmount)) },
  { key: 'requestedTenureMonths', label: tr('Tenure'), nowrap: true, value: (a) => (a.requestedTenureMonths == null ? null : Number(a.requestedTenureMonths)) },
  { key: 'buyerId', label: tr('Buyer ID') },
  { key: 'createdAt', label: tr('Applied Date'), nowrap: true, value: (a) => a.createdAt || '' },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])

const filteredApplications = computed(() => {
  if (selectedStatus.value === 'ALL') {
    return applications.value
  }
  return applications.value.filter(a => a.status === selectedStatus.value)
})

const loadApplications = async () => {
  loading.value = true
  error.value = ''
  try {
    const response = await api.get('/loan-applications/my-bank-applications')
    applications.value = response.data
  } catch (err) {
    console.error('Failed to load loan applications:', err)
    error.value = err.response?.data?.message || 'Failed to load loan applications'
  } finally {
    loading.value = false
  }
}

const showApproveModal = (application) => {
  selectedApplication.value = application
  approvalForm.value = {
    approvedAmount: application.requestedAmount,
    approvedInterestRate: 0,
    approvedTenureMonths: application.requestedTenureMonths,
    approvalNotes: ''
  }
  approveError.value = ''
  showApproveModalFlag.value = true
}

const showRejectModal = (application) => {
  selectedApplication.value = application
  rejectionForm.value = {
    rejectionReason: ''
  }
  rejectError.value = ''
  showRejectModalFlag.value = true
}

const moveToReview = async (applicationId) => {
  if (!await confirmDialog('Move this application to review?')) {
    return
  }

  error.value = ''
  try {
    await api.put(`/loan-applications/${applicationId}/review`)
    loadApplications()
  } catch (err) {
    error.value = err?.response?.data?.message || 'Failed to move application to review'
  }
}

const approveApplication = async () => {
  if (!selectedApplication.value) return

  submitting.value = true
  approveError.value = ''
  try {
    await api.put(`/loan-applications/${selectedApplication.value.id}/approve`, approvalForm.value)
    closeApproveModal()
    loadApplications()
  } catch (err) {
    approveError.value = err?.response?.data?.message || 'Failed to approve loan application'
  } finally {
    submitting.value = false
  }
}

const rejectApplication = async () => {
  if (!selectedApplication.value) return

  submitting.value = true
  rejectError.value = ''
  try {
    await api.put(`/loan-applications/${selectedApplication.value.id}/reject`, rejectionForm.value)
    closeRejectModal()
    loadApplications()
  } catch (err) {
    rejectError.value = err?.response?.data?.message || 'Failed to reject loan application'
  } finally {
    submitting.value = false
  }
}

const closeApproveModal = () => {
  showApproveModalFlag.value = false
  selectedApplication.value = null
  approvalForm.value = {
    approvedAmount: 0,
    approvedInterestRate: 0,
    approvedTenureMonths: 0,
    approvalNotes: ''
  }
}

const closeRejectModal = () => {
  showRejectModalFlag.value = false
  selectedApplication.value = null
  rejectionForm.value = {
    rejectionReason: ''
  }
}

const viewDetails = (applicationId) => {
  router.push(`/workspace/loans/${applicationId}`)
}

const getStatusColor = (status) => {
  const colors = {
    DRAFT: 'bg-gray-100 text-gray-800',
    SUBMITTED: 'bg-blue-100 text-blue-800',
    UNDER_REVIEW: 'bg-amber-100 text-amber-800',
    APPROVED: 'bg-green-100 text-green-800',
    REJECTED: 'bg-red-100 text-red-800',
    DISBURSED: 'bg-purple-100 text-purple-800',
    CLOSED: 'bg-gray-100 text-gray-800'
  }
  return colors[status] || 'bg-gray-100 text-gray-800'
}

const formatPrice = (price, currency = 'ETB') => {
  return formatCurrencyPrice(price, currency || 'ETB')
}

const formatDate = (dateString) => {
  if (!dateString) return 'N/A'
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}

onMounted(() => {
  loadApplications()
})
</script>