<template>
  <AdminLayout>
    <div class="space-y-6">
      <div>
        <h1 class="text-2xl sm:text-3xl font-bold text-admin-fg">Banking Management</h1>
        <p class="mt-2 text-sm text-admin-subtle">{{ $t('admin.manageBanking') }}</p>
      </div>

      <!-- The shared table (shared/components/DataTable.vue): the whole list is loaded, so it
           searches, sorts, filters and pages in the browser. -->
      <DataTable
        :columns="columns"
        :rows="creditProducts"
        :loading="loading"
        :error="loadError"
        :empty-text="tr('No credit products.')"
        min-width="56rem"
      >
        <template #cell-name="{ row }">
          <div class="text-sm font-medium text-admin-fg">{{ row.name }}</div>
        </template>
        <template #cell-bankName="{ row }"><span class="text-admin-fg">{{ row.bankName || 'N/A' }}</span></template>
        <template #cell-productType="{ row }"><span class="text-admin-fg">{{ row.productType }}</span></template>
        <template #cell-interestRate="{ row }"><span class="text-admin-fg">{{ row.interestRate }}%</span></template>
        <template #cell-status="{ row }">
          <span
            :class="[
              'px-2 py-1 text-xs font-medium rounded',
              row.status === 'ACTIVE' ? 'bg-green-500/30 text-admin-ok' : 'bg-gray-500/30 text-admin-muted'
            ]"
          >
            {{ row.status }}
          </span>
        </template>
        <template #cell-actions="{ row }">
          <button
            @click="viewProduct(row)"
            class="font-medium text-admin-fg hover:text-primary-400 transition-colors"
          >
            View
          </button>
        </template>
      </DataTable>

      <!-- View Credit Product Modal -->
      <div
        v-if="showViewDialog"
        class="fixed inset-0 bg-admin-nav/70 overflow-y-auto h-full w-full z-50 flex items-start justify-center pt-20 pb-8"
        @click.self="showViewDialog = false"
      >
        <div class="relative mx-auto p-5 border border-admin-line/10 w-full max-w-2xl shadow-lg rounded-md bg-admin-surface text-admin-fg">
          <div class="mt-3">
            <div class="flex items-center justify-between mb-4">
              <h3 class="text-lg font-medium text-admin-fg">Credit Product Details</h3>
              <button
                @click="showViewDialog = false"
                class="text-admin-subtle hover:text-primary-400 transition-colors"
              >
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div v-if="viewingProduct" class="space-y-4">
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-sm font-medium text-admin-subtle">Name</label>
                  <p class="mt-1 text-sm text-admin-fg">{{ viewingProduct.name || 'N/A' }}</p>
                </div>
                <div>
                  <label class="block text-sm font-medium text-admin-subtle">Bank</label>
                  <p class="mt-1 text-sm text-admin-fg">{{ viewingProduct.bankName || 'N/A' }}</p>
                </div>
                <div>
                  <label class="block text-sm font-medium text-admin-subtle">Type</label>
                  <p class="mt-1 text-sm text-admin-fg">{{ viewingProduct.productType || 'N/A' }}</p>
                </div>
                <div>
                  <label class="block text-sm font-medium text-admin-subtle">Interest Rate</label>
                  <p class="mt-1 text-sm text-admin-fg">{{ viewingProduct.interestRate || 'N/A' }}%</p>
                </div>
                <div>
                  <label class="block text-sm font-medium text-admin-subtle">Status</label>
                  <span
                    :class="[
                      'mt-1 inline-block px-2 py-1 text-xs font-medium rounded',
                      viewingProduct.status === 'ACTIVE' ? 'bg-green-500/30 text-admin-ok' : 'bg-gray-500/30 text-admin-muted'
                    ]"
                  >
                    {{ viewingProduct.status || 'N/A' }}
                  </span>
                </div>
                <div>
                  <label class="block text-sm font-medium text-admin-subtle">Min Amount</label>
                  <p class="mt-1 text-sm text-admin-fg">{{ viewingProduct.minAmount ? formatPrice(viewingProduct.minAmount, 'ETB') : 'N/A' }}</p>
                </div>
                <div>
                  <label class="block text-sm font-medium text-admin-subtle">Max Amount</label>
                  <p class="mt-1 text-sm text-admin-fg">{{ viewingProduct.maxAmount ? formatPrice(viewingProduct.maxAmount, 'ETB') : 'N/A' }}</p>
                </div>
                <div>
                  <label class="block text-sm font-medium text-admin-subtle">Term (Months)</label>
                  <p class="mt-1 text-sm text-admin-fg">{{ viewingProduct.termMonths || 'N/A' }}</p>
                </div>
                <div class="col-span-2">
                  <label class="block text-sm font-medium text-admin-subtle">Description</label>
                  <p class="mt-1 text-sm text-admin-fg">{{ viewingProduct.description || 'N/A' }}</p>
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
const creditProducts = ref([])

const showViewDialog = ref(false)
const viewingProduct = ref(null)

const loadError = ref('')

// `value` is what a column is searched and sorted by when that is not the field itself.
const columns = computed(() => [
  { key: 'name', label: tr('Credit Product') },
  { key: 'bankName', label: tr('Bank') },
  { key: 'productType', label: tr('Type'), filter: 'select' },
  { key: 'interestRate', label: tr('Interest Rate'), value: (r) => (r.interestRate == null || r.interestRate === '' ? null : Number(r.interestRate)) },
  { key: 'status', label: tr('Status'), filter: 'select' },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])

const loadProducts = async () => {
  loading.value = true
  loadError.value = ''
  try {
    const data = await adminApi.getCreditProducts({})
    creditProducts.value = Array.isArray(data) ? data : data?.content || []
  } catch (err) {
    loadError.value = err?.response?.data?.message || tr('Could not load the credit products.')
  } finally {
    loading.value = false
  }
}

const viewProduct = (product) => {
  viewingProduct.value = product
  showViewDialog.value = true
}

onMounted(() => {
  loadProducts()
})
</script>
