<template>
  <WorkspaceLayout active="banking">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-gray-900">
      <div class="mb-8 flex items-center justify-between">
        <div>
          <h1 class="text-3xl font-bold text-gray-900">Credit Products</h1>
          <p class="mt-2 text-sm text-gray-500">{{ $t('banking.manageCreditProductsSubtitle') }}</p>
        </div>
        <button
          v-if="!readOnly"
          @click="showCreateModal = true"
          class="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-medium transition-colors"
        >
          + Create Credit Product
        </button>
      </div>

      <!-- The shared table: search, filters, sort and paging are its own; the description is in the row's details. -->
      <DataTable
        tone="plain"
        :columns="columns"
        :rows="products"
        :loading="loading"
        :error="error"
        :empty-text="$t('banking.noCreditProductsCreateFirst')"
        :row-test-id="(p) => `credit-product-${p.id}`"
        min-width="820px"
      >
        <template #cell-name="{ row: product }"><span class="font-semibold text-gray-900">{{ product.name }}</span></template>
        <template #cell-status="{ row: product }">
          <span :class="[
            'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
            product.status === 'ACTIVE' ? 'bg-green-100 text-green-800' :
            product.status === 'PENDING_APPROVAL' ? 'bg-primary-50 text-gray-900' :
            'bg-gray-100 text-gray-600'
          ]">
            {{ product.status }}
          </span>
        </template>
        <template #cell-interestRate="{ row: product }">{{ product.interestRate }}%</template>
        <template #cell-loanAmount="{ row: product }">{{ formatPrice(product.minLoanAmount, product.currency || 'ETB') }} - {{ formatPrice(product.maxLoanAmount, product.currency || 'ETB') }}</template>
        <template #cell-tenure="{ row: product }">{{ product.minTenureMonths }} - {{ product.maxTenureMonths }} months</template>
        <template #cell-actions="{ row: product }">
          <div v-if="!readOnly" class="flex justify-end gap-2">
            <button
              type="button"
              @click="editProduct(product)"
              class="px-3 py-1 text-sm text-gray-900 hover:text-primary-700 font-medium transition-colors"
              :data-testid="`edit-${product.id}`"
            >
              Edit
            </button>
            <button
              type="button"
              @click="deleteProduct(product.id)"
              class="px-3 py-1 text-sm text-red-700 hover:text-primary-700 font-medium transition-colors"
              :data-testid="`delete-${product.id}`"
            >
              Delete
            </button>
          </div>
        </template>
        <template #expanded="{ row: product }">
          <p class="text-xs font-medium text-gray-500">Description</p>
          <p class="text-sm text-gray-500 mt-1"><span v-if="product.description">{{ product.description }}</span><span v-else>No description</span></p>
        </template>
      </DataTable>

      <!-- Create/Edit Modal -->
      <div
        v-if="showCreateModal || editingProduct"
        class="fixed inset-0 bg-black/40 overflow-y-auto h-full w-full z-50"
        @click.self="closeModal"
      >
        <div class="relative top-20 mx-auto p-5 w-full max-w-2xl">
          <div class="bg-white border border-gray-200 rounded-lg p-6">
            <h3 class="text-lg font-medium text-gray-900 mb-4">
              {{ editingProduct ? 'Edit Credit Product' : 'Create Credit Product' }}
            </h3>
          
            <form @submit.prevent="saveProduct" class="space-y-4">
              <div>
                <label class="block text-sm font-medium text-gray-500">Product Name *</label>
                <input
                  v-model="productForm.name"
                  type="text"
                  required
                  class="mt-1 block w-full border border-gray-300 bg-white text-gray-900 rounded-md px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-400"
                />
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-500">Description</label>
                <textarea
                  v-model="productForm.description"
                  rows="3"
                  class="mt-1 block w-full border border-gray-300 bg-white text-gray-900 rounded-md px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-400"
                />
              </div>

              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-sm font-medium text-gray-500">Product Type *</label>
                  <select
                    v-model="productForm.productType"
                    required
                    class="mt-1 block w-full border border-gray-300 bg-white text-gray-900 rounded-md px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-400"
                  >
                    <option value="HOME_PURCHASE">Home Purchase</option>
                    <option value="CONSTRUCTION_LOAN">Construction Loan</option>
                    <option value="MATERIAL_FINANCING">Material Financing</option>
                    <option value="REFINANCING">{{ $t('banking.refinancing') }}</option>
                  </select>
                </div>

                <div>
                  <label class="block text-sm font-medium text-gray-500">Interest Rate (%) *</label>
                  <input
                    v-model.number="productForm.interestRate"
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    required
                    class="mt-1 block w-full border border-gray-300 bg-white text-gray-900 rounded-md px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-400"
                  />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-sm font-medium text-gray-500">Min Tenure (months) *</label>
                  <input
                    v-model.number="productForm.minTenureMonths"
                    type="number"
                    min="1"
                    required
                    class="mt-1 block w-full border border-gray-300 bg-white text-gray-900 rounded-md px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-400"
                  />
                </div>

                <div>
                  <label class="block text-sm font-medium text-gray-500">Max Tenure (months) *</label>
                  <input
                    v-model.number="productForm.maxTenureMonths"
                    type="number"
                    min="1"
                    required
                    class="mt-1 block w-full border border-gray-300 bg-white text-gray-900 rounded-md px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-400"
                  />
                </div>
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-500">Max Loan-to-Value Ratio *</label>
                <input
                  v-model.number="productForm.maxLoanToValueRatio"
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  required
                  class="mt-1 block w-full border border-gray-300 bg-white text-gray-900 rounded-md px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-400"
                />
              </div>

              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-sm font-medium text-gray-500">Min Loan Amount *</label>
                  <div class="mt-1 flex gap-2">
                    <input
                      v-model.number="productForm.minLoanAmount"
                      type="number"
                      min="0"
                      required
                      class="flex-1 border border-gray-300 bg-white text-gray-900 rounded-md px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-400"
                    />
                    <select
                      v-model="productForm.currency"
                      required
                      class="w-32 border border-gray-300 bg-white text-gray-900 rounded-md px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-400"
                    >
                      <option value="ETB">ETB</option>
                      <option value="USD">USD</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label class="block text-sm font-medium text-gray-500">Max Loan Amount *</label>
                  <div class="mt-1 flex gap-2">
                    <input
                      v-model.number="productForm.maxLoanAmount"
                      type="number"
                      min="0"
                      required
                      class="flex-1 border border-gray-300 bg-white text-gray-900 rounded-md px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-400"
                    />
                    <select
                      v-model="productForm.currency"
                      required
                      class="w-32 border border-gray-300 bg-white text-gray-900 rounded-md px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-400"
                    >
                      <option value="ETB">ETB</option>
                      <option value="USD">USD</option>
                    </select>
                  </div>
                </div>
              </div>

              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-sm font-medium text-gray-500">Processing Fee</label>
                  <input
                    v-model.number="productForm.processingFee"
                    type="number"
                    min="0"
                    class="mt-1 block w-full border border-gray-300 bg-white text-gray-900 rounded-md px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-400"
                  />
                </div>

                <div>
                  <label class="block text-sm font-medium text-gray-500">Prepayment Penalty</label>
                  <input
                    v-model.number="productForm.prepaymentPenalty"
                    type="number"
                    min="0"
                    class="mt-1 block w-full border border-gray-300 bg-white text-gray-900 rounded-md px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-400"
                  />
                </div>
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-500">Eligibility Criteria</label>
                <textarea
                  v-model="productForm.eligibilityCriteria"
                  rows="3"
                  class="mt-1 block w-full border border-gray-300 bg-white text-gray-900 rounded-md px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-400"
                />
              </div>

              <p v-if="productError" class="text-sm text-red-600" role="alert" data-testid="credit-product-save-error">{{ productError }}</p>
              <div class="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  @click="closeModal"
                  class="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  class="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700"
                >
                  {{ editingProduct ? 'Update' : 'Create' }}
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
import { confirmDialog } from '@/shared/dialogs'
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import DataTable from '@/shared/components/DataTable.vue'
import { computed, ref, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { tr } from '@/i18n/autoText'
import api from '@/shared/api/client'
import { formatPrice as formatCurrencyPrice } from '@/shared/utils'
import { pendingJoinRequest } from '@/features/workspace/pendingMembership'

// Waiting for the company admin's approval: shown, nothing can be changed.
const readOnly = computed(() => !!pendingJoinRequest.value)

const route = useRoute()

const loading = ref(false)
const error = ref('')
const products = ref([])
const showCreateModal = ref(false)
const editingProduct = ref(null)
const productError = ref('')
watch(() => showCreateModal.value || !!editingProduct.value, (open) => { if (open) productError.value = '' })

const productForm = ref({
  name: '',
  description: '',
  productType: 'HOME_PURCHASE',
  interestRate: 0,
  minTenureMonths: 12,
  maxTenureMonths: 360,
  maxLoanToValueRatio: 0.8,
  minLoanAmount: 0,
  maxLoanAmount: 0,
  currency: 'ETB',
  processingFee: 0,
  prepaymentPenalty: 0,
  eligibilityCriteria: ''
})

const bankId = ref(route.params.bankId)

const columns = computed(() => [
  { key: 'name', label: tr('Name') },
  { key: 'status', label: tr('Status'), filter: 'select' },
  { key: 'productType', label: tr('Product Type'), filter: 'select' },
  { key: 'interestRate', label: tr('Interest Rate'), nowrap: true, value: (p) => (p.interestRate == null ? null : Number(p.interestRate)) },
  { key: 'loanAmount', label: tr('Loan Amount'), value: (p) => (p.minLoanAmount == null ? null : Number(p.minLoanAmount)) },
  { key: 'tenure', label: tr('Tenure'), nowrap: true, value: (p) => (p.minTenureMonths == null ? null : Number(p.minTenureMonths)) },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])

const loadProducts = async () => {
  if (!bankId.value) {
    error.value = 'Bank ID is required'
    return
  }

  loading.value = true
  error.value = ''
  try {
    const response = await api.get(`/banks/${bankId.value}/credit-products`)
    products.value = response.data
  } catch (err) {
    console.error('Failed to load credit products:', err)
    error.value = err.response?.data?.message || 'Failed to load credit products'
  } finally {
    loading.value = false
  }
}

const saveProduct = async () => {
  productError.value = ''
  try {
    if (editingProduct.value) {
      await api.put(`/banks/${bankId.value}/credit-products/${editingProduct.value.id}`, productForm.value)
    } else {
      await api.post(`/banks/${bankId.value}/credit-products`, productForm.value)
    }
    closeModal()
    loadProducts()
  } catch (err) {
    productError.value = err?.response?.data?.message || 'Failed to save credit product'
  }
}

const editProduct = (product) => {
  editingProduct.value = product
  productForm.value = {
    name: product.name,
    description: product.description || '',
    productType: product.productType,
    interestRate: product.interestRate,
    minTenureMonths: product.minTenureMonths,
    maxTenureMonths: product.maxTenureMonths,
    maxLoanToValueRatio: product.maxLoanToValueRatio,
    minLoanAmount: product.minLoanAmount,
    maxLoanAmount: product.maxLoanAmount,
    currency: product.currency || 'ETB',
    processingFee: product.processingFee || 0,
    prepaymentPenalty: product.prepaymentPenalty || 0,
    eligibilityCriteria: product.eligibilityCriteria || ''
  }
  showCreateModal.value = true
}

const deleteProduct = async (productId) => {
  if (!await confirmDialog('Are you sure you want to delete this credit product?')) {
    return
  }

  error.value = ''
  try {
    await api.delete(`/banks/${bankId.value}/credit-products/${productId}`)
    loadProducts()
  } catch (err) {
    error.value = err?.response?.data?.message || 'Failed to delete credit product'
  }
}

const closeModal = () => {
  showCreateModal.value = false
  editingProduct.value = null
  productForm.value = {
    name: '',
    description: '',
    productType: 'HOME_PURCHASE',
    interestRate: 0,
    minTenureMonths: 12,
    maxTenureMonths: 360,
    maxLoanToValueRatio: 0.8,
    minLoanAmount: 0,
    maxLoanAmount: 0,
    currency: 'ETB',
    processingFee: 0,
    prepaymentPenalty: 0,
    eligibilityCriteria: ''
  }
}

const formatPrice = (price, currency = 'ETB') => {
  return formatCurrencyPrice(price, currency || 'ETB')
}

onMounted(() => {
  loadProducts()
})
</script>