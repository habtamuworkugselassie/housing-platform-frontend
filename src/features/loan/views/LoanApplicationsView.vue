<template>
  <WorkspaceLayout active="loans">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-gray-900">
      <div class="mb-8 flex items-center justify-between">
        <div>
          <h1 class="text-3xl font-bold text-gray-900">{{ $t('loan.myLoanApplications') }}</h1>
          <p class="mt-2 text-sm text-gray-500">{{ $t('loan.viewManageApplications') }}</p>
        </div>
        <button
          v-if="!readOnly"
          @click="showCreateModal = true"
          class="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-medium transition-colors"
        >
          + {{ $t('loan.applyForLoan') }}
        </button>
      </div>

      <!-- No application yet: the way to make the first one. -->
      <div v-if="!loading && !error && applications.length === 0" class="text-center py-12 bg-white border border-gray-200 rounded-lg">
        <svg class="mx-auto h-12 w-12 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
        </svg>
        <h3 class="mt-2 text-sm font-medium text-gray-900">{{ $t('loan.noLoanApplications') }}</h3>
        <p class="mt-1 text-sm text-gray-500">{{ $t('loan.getStarted') }}</p>
        <div class="mt-6">
          <button
            v-if="!readOnly"
            @click="showCreateModal = true"
            class="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-medium transition-colors"
          >
            {{ $t('loan.applyForLoan') }}
          </button>
        </div>
      </div>

      <!-- The shared table: search, status filter, sort and paging are its own; a click on a row opens the application. -->
      <DataTable
        v-else
        tone="plain"
        clickable
        :columns="columns"
        :rows="applications"
        :loading="loading"
        :error="error"
        :empty-text="$t('loan.noLoanApplications')"
        :initial-sort="{ key: 'createdAt', dir: 'desc' }"
        :row-test-id="(a) => `loan-application-${a.id}`"
        min-width="820px"
        @row-click="(a) => viewDetails(a.id)"
      >
        <template #cell-id="{ row: a }">
          <span class="font-semibold text-gray-900">Loan Application #{{ a.id.substring(0, 8) }}</span>
        </template>
        <template #cell-status="{ row: a }">
          <span :class="['inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium', getStatusColor(a.status)]">{{ a.status }}</span>
        </template>
        <template #cell-requestedAmount="{ row: a }">
          <span class="font-semibold text-gray-900">{{ formatPrice(a.requestedAmount, a.currency || 'ETB') }}</span>
        </template>
        <template #cell-requestedTenureMonths="{ row: a }">{{ a.requestedTenureMonths }} {{ $t('loan.tenureMonths') }}</template>
        <template #cell-approvedAmount="{ row: a }">
          <span v-if="a.approvedAmount" class="font-semibold text-green-400">{{ formatPrice(a.approvedAmount, a.approvedCurrency || a.currency || 'ETB') }}</span>
          <span v-else>—</span>
        </template>
        <template #cell-createdAt="{ row: a }">{{ formatDate(a.createdAt) }}</template>
        <template #cell-actions="{ row: a }">
          <router-link :to="`/workspace/loans/${a.id}`" class="font-semibold text-primary-700 hover:underline" :data-testid="`view-${a.id}`">View</router-link>
        </template>
        <template #expanded="{ row: a }">
          <div class="space-y-3">
            <div v-if="a.purpose">
              <p class="text-xs font-medium text-gray-500">{{ $t('loan.purpose') }}</p>
              <p class="text-sm text-gray-900 mt-1">{{ a.purpose }}</p>
            </div>
            <div v-if="a.rejectionReason" class="p-3 bg-red-900/40 border border-red-200 rounded">
              <p class="text-xs font-medium text-red-700">{{ $t('loan.rejectionReason') }}</p>
              <p class="text-sm text-red-700 mt-1">{{ a.rejectionReason }}</p>
            </div>
            <p v-if="!a.purpose && !a.rejectionReason" class="text-sm text-gray-500">—</p>
          </div>
        </template>
      </DataTable>

      <!-- Create Loan Application Modal -->
      <div
        v-if="showCreateModal"
        class="fixed inset-0 bg-black/40 overflow-y-auto h-full w-full z-50 flex items-start justify-center pt-20 pb-8"
        @click.self="closeModal"
      >
        <div class="relative mx-auto p-5 border border-gray-200 w-full max-w-2xl shadow-lg rounded-md bg-white text-gray-900">
          <div class="mt-3">
            <h3 class="text-lg font-medium text-gray-900 mb-4">{{ $t('loan.applyForLoan') }}</h3>
          
            <form @submit.prevent="submitApplication" class="space-y-4">
              <div>
                <label class="block text-sm font-medium text-gray-600">Bank *</label>
                <select
                  v-model="applicationForm.bankId"
                  required
                  @change="loadCreditProducts"
                  class="mt-1 block w-full border border-gray-300 bg-white text-gray-900 rounded-md px-3 py-2 focus:ring-primary-500 focus:border-primary-400"
                >
                  <option value="">{{ $t('loan.selectBank') }}</option>
                  <option
                    v-for="bank in banks"
                    :key="bank.id"
                    :value="bank.id"
                  >
                    {{ bank.name }}
                  </option>
                </select>
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-600">Credit Product *</label>
                <select
                  v-model="applicationForm.creditProductId"
                  required
                  :disabled="!applicationForm.bankId || creditProductsLoading"
                  class="mt-1 block w-full border border-gray-300 bg-white text-gray-900 rounded-md px-3 py-2 focus:ring-primary-500 focus:border-primary-400 disabled:opacity-50"
                >
                  <option value="">{{ $t('loan.selectCreditProduct') }}</option>
                  <option
                    v-for="product in creditProducts"
                    :key="product.id"
                    :value="product.id"
                  >
                    {{ product.name }} - {{ product.interestRate }}% interest
                  </option>
                </select>
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-600">Property ID (Optional)</label>
                <input
                  v-model="applicationForm.propertyId"
                  type="text"
                  :placeholder="$t('loan.leaveEmptyPropertySpecific')"
                  class="mt-1 block w-full border border-gray-300 bg-white text-gray-900 placeholder-gray-400 rounded-md px-3 py-2 focus:ring-primary-500 focus:border-primary-400"
                />
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-600">{{ $t('loan.requestedAmount') }} *</label>
                <div class="mt-1 flex gap-2">
                  <input
                    v-model.number="applicationForm.requestedAmount"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    class="flex-1 border border-gray-300 bg-white text-gray-900 rounded-md px-3 py-2 focus:ring-primary-500 focus:border-primary-400"
                  />
                  <select
                    v-model="applicationForm.currency"
                    required
                    class="w-32 border border-gray-300 bg-white text-gray-900 rounded-md px-3 py-2 focus:ring-primary-500 focus:border-primary-400"
                  >
                    <option value="">{{ $t('currency.selectCurrency') }}</option>
                    <option value="ETB">{{ $t('currency.etb') }}</option>
                    <option value="USD">{{ $t('currency.usd') }}</option>
                  </select>
                </div>
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-600">{{ $t('loan.requestedTenure') }} ({{ $t('loan.tenureMonths') }}) *</label>
                <input
                  v-model.number="applicationForm.requestedTenureMonths"
                  type="number"
                  min="1"
                  required
                  class="mt-1 block w-full border border-gray-300 bg-white text-gray-900 rounded-md px-3 py-2 focus:ring-primary-500 focus:border-primary-400"
                />
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-600">Purpose</label>
                <textarea
                  v-model="applicationForm.purpose"
                  rows="3"
                  :placeholder="$t('loan.describePurpose')"
                  class="mt-1 block w-full border border-gray-300 bg-white text-gray-900 placeholder-gray-400 rounded-md px-3 py-2 focus:ring-primary-500 focus:border-primary-400"
                />
              </div>

              <p v-if="applicationError" class="text-sm text-red-600" role="alert" data-testid="loan-application-create-error">{{ applicationError }}</p>
              <div class="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  @click="closeModal"
                  class="px-4 py-2 border border-gray-300 rounded-md text-gray-900 hover:bg-primary-50 hover:border-primary-500 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  :disabled="submitting"
                  class="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50 transition-colors"
                >
                  {{ submitting ? $t('common.loading') : $t('common.submit') }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  </WorkspaceLayout>
</template>

<script setup>
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import DataTable from '@/shared/components/DataTable.vue'
import { computed, ref, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { tr } from '@/i18n/autoText'
import api from '@/shared/api/client'
import { formatPrice as formatCurrencyPrice } from '@/shared/utils'
import { pendingJoinRequest } from '@/features/workspace/pendingMembership'

// Waiting for the company admin's approval: shown, nothing can be changed.
const readOnly = computed(() => !!pendingJoinRequest.value)
const router = useRouter()
const { t } = useI18n()

const loading = ref(false)
const submitting = ref(false)
const error = ref('')
const applications = ref([])
const banks = ref([])
const creditProducts = ref([])
const creditProductsLoading = ref(false)
const showCreateModal = ref(false)
const applicationError = ref('')
watch(showCreateModal, (open) => { if (open) applicationError.value = '' })

const applicationForm = ref({
  bankId: '',
  creditProductId: '',
  propertyId: '',
  requestedAmount: 0,
  currency: 'ETB',
  requestedTenureMonths: 12,
  purpose: ''
})

const columns = computed(() => [
  { key: 'id', label: tr('Application') },
  { key: 'status', label: tr('Status'), filter: 'select' },
  { key: 'requestedAmount', label: t('loan.requestedAmount'), nowrap: true, value: (a) => (a.requestedAmount == null ? null : Number(a.requestedAmount)) },
  { key: 'requestedTenureMonths', label: t('loan.requestedTenure'), nowrap: true, value: (a) => (a.requestedTenureMonths == null ? null : Number(a.requestedTenureMonths)) },
  { key: 'approvedAmount', label: t('loan.approvedAmount'), nowrap: true, value: (a) => (a.approvedAmount ? Number(a.approvedAmount) : null) },
  { key: 'createdAt', label: tr('Applied Date'), nowrap: true, value: (a) => a.createdAt || '' },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])

const loadApplications = async () => {
  loading.value = true
  error.value = ''
  try {
    const response = await api.get('/loan-applications/my-applications')
    applications.value = response.data
  } catch (err) {
    console.error('Failed to load loan applications:', err)
    error.value = err.response?.data?.message || 'Failed to load loan applications'
  } finally {
    loading.value = false
  }
}

const loadBanks = async () => {
  try {
    const response = await api.get('/organizations?type=BANK&status=APPROVED')
    banks.value = response.data
  } catch (err) {
    console.error('Failed to load banks:', err)
  }
}

const loadCreditProducts = async () => {
  if (!applicationForm.value.bankId) {
    creditProducts.value = []
    return
  }

  creditProductsLoading.value = true
  applicationError.value = ''
  try {
    const response = await api.get(`/banks/${applicationForm.value.bankId}/credit-products?status=ACTIVE`)
    creditProducts.value = response.data
  } catch (err) {
    console.error('Failed to load credit products:', err)
    applicationError.value = err?.response?.data?.message || 'Failed to load credit products'
  } finally {
    creditProductsLoading.value = false
  }
}

const submitApplication = async () => {
  submitting.value = true
  applicationError.value = ''
  try {
    const payload = {
      bankId: applicationForm.value.bankId,
      creditProductId: applicationForm.value.creditProductId,
      propertyId: applicationForm.value.propertyId || null,
      requestedAmount: applicationForm.value.requestedAmount,
      currency: applicationForm.value.currency,
      requestedTenureMonths: applicationForm.value.requestedTenureMonths,
      purpose: applicationForm.value.purpose || null
    }

    await api.post('/loan-applications', payload)
    closeModal()
    loadApplications()
  } catch (err) {
    applicationError.value = err?.response?.data?.message || 'Failed to submit loan application'
  } finally {
    submitting.value = false
  }
}

const viewDetails = (applicationId) => {
  router.push(`/workspace/loans/${applicationId}`)
}

const getStatusColor = (status) => {
  const colors = {
    DRAFT: 'bg-gray-100 text-gray-700',
    SUBMITTED: 'bg-blue-100 text-blue-800',
    UNDER_REVIEW: 'bg-primary-100 text-primary-800',
    APPROVED: 'bg-green-100 text-green-800',
    REJECTED: 'bg-red-100 text-red-700',
    DISBURSED: 'bg-purple-100 text-purple-800',
    CLOSED: 'bg-gray-100 text-gray-700'
  }
  return colors[status] || 'bg-gray-100 text-gray-700'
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

const closeModal = () => {
  showCreateModal.value = false
  applicationForm.value = {
    bankId: '',
    creditProductId: '',
    propertyId: '',
    requestedAmount: 0,
    currency: 'ETB',
    requestedTenureMonths: 12,
    purpose: ''
  }
  creditProducts.value = []
}

onMounted(() => {
  loadApplications()
  loadBanks()
})
</script>