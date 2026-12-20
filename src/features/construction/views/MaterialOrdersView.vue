<template>
  <WorkspaceLayout active="materialOrders">
    <div class="mb-8 flex items-center justify-between">
      <div>
        <h1 class="text-3xl font-bold text-gray-900">{{ $t('construction.materialOrders') }}</h1>
        <p class="mt-2 text-sm text-gray-600">{{ $t('construction.manageMaterialOrders') }}</p>
      </div>
      <button
        v-if="authStore.hasRole('REALTOR') || authStore.hasRole('SUPPLIER')"
        @click="showCreateModal = true"
        class="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-medium"
      >
        + {{ $t('construction.createOrder') }}
      </button>
    </div>

    <!-- An order opened from the list (its address carries the id): a pop-up over this page. -->
    <MaterialOrderDetail
      v-if="route.params.id"
      :key="String(route.params.id)"
      :order-id="String(route.params.id)"
      :my-supplier-id="mySupplierId"
      :admin="authStore.isAdmin"
      @close="router.push('/workspace/construction/orders')"
      @changed="loadOrders"
    />

    <!-- The shared table: search, sort, columns and paging are its own. The status and the project are asked of the server. -->
    <DataTable
      tone="plain"
      :columns="columns"
      :rows="orders"
      :loading="loading"
      :error="error"
      :empty-text="$t('construction.noOrders')"
      :page="currentPage"
      :total-pages="totalPages"
      :total="total"
      :row-test-id="(o) => `order-${o.id}`"
      min-width="1000px"
      clickable
      @row-click="open"
      @page="changePage"
    >
      <template #toolbar>
        <label class="flex items-center gap-1.5 text-xs text-gray-500">
          <span>{{ $t('construction.status') }}</span>
          <select v-model="filters.status" class="rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-900" data-testid="order-status-filter" @change="applyFilters">
            <option value="">{{ $t('filters.all') }}</option>
            <option v-for="s in STATUSES" :key="s" :value="s">{{ getOrderStatusLabel(s) }}</option>
          </select>
        </label>
        <label v-if="authStore.hasRole('REALTOR')" class="flex items-center gap-1.5 text-xs text-gray-500">
          <span>{{ $t('construction.project') }}</span>
          <select v-model="filters.projectId" class="max-w-[12rem] rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-900" data-testid="order-project-filter" @change="applyFilters">
            <option value="">{{ $t('filters.all') }}</option>
            <option v-for="proj in projects" :key="proj.id" :value="proj.id">{{ proj.name }}</option>
          </select>
        </label>
        <button v-if="filters.status || filters.projectId" type="button" class="rounded-lg border border-gray-300 px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50" @click="clearFilters">{{ $t('filters.clearFilters') }}</button>
      </template>
      <template #cell-orderNumber="{ row: o }"><span class="font-semibold text-gray-900">{{ o.orderNumber }}</span></template>
      <template #cell-status="{ row: o }">
        <span :class="getOrderStatusColor(o.status)" class="rounded px-2 py-1 text-xs font-medium">{{ getOrderStatusLabel(o.status) }}</span>
      </template>
      <template #cell-totalAmount="{ row: o }"><span class="font-semibold text-gray-900">{{ formatPrice(o.totalAmount, o.currency) }}</span></template>
      <template #cell-orderDate="{ row: o }">{{ formatDate(o.orderDate) || '—' }}</template>
      <template #cell-expectedDeliveryDate="{ row: o }">{{ formatDate(o.expectedDeliveryDate) || '—' }}</template>
      <template #cell-items="{ row: o }">
        <div v-if="o.items && o.items.length" class="flex flex-wrap gap-1.5">
          <span v-for="item in o.items.slice(0, 3)" :key="item.id" class="rounded bg-gray-100 px-2 py-1 text-xs text-gray-700">{{ item.materialName }} ({{ item.quantity }} {{ item.unit }})</span>
          <span v-if="o.items.length > 3" class="text-xs text-gray-500">+{{ o.items.length - 3 }} {{ $t('construction.more') }}</span>
        </div>
        <span v-else>—</span>
      </template>
      <template #cell-actions="{ row: o }">
        <button type="button" class="text-xs font-semibold text-primary-700 hover:underline" :data-testid="`view-order-${o.id}`" @click="open(o)">{{ tr('View') }}</button>
      </template>
      <!-- Every item of the order: the row shows the first three. -->
      <template #expanded="{ row: o }">
        <p class="mb-1 text-xs font-medium text-gray-500">{{ $t('construction.items') }}</p>
        <ul v-if="o.items && o.items.length" class="space-y-1 text-sm text-gray-700">
          <li v-for="item in o.items" :key="item.id">{{ item.materialName }} ({{ item.quantity }} {{ item.unit }})</li>
        </ul>
        <p v-else class="text-sm text-gray-500">—</p>
      </template>
    </DataTable>

    <!-- Create Order Modal -->
    <div
      v-if="showCreateModal"
      class="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50"
      @click.self="showCreateModal = false"
    >
      <div class="relative top-10 mx-auto p-5 border w-full max-w-4xl shadow-lg rounded-md bg-white max-h-[90vh] overflow-y-auto">
        <div class="mt-3">
          <h3 class="text-lg font-medium text-gray-900 mb-4">{{ $t('construction.createOrder') }}</h3>
          
          <form @submit.prevent="createOrder" class="space-y-4">
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium text-gray-700">{{ $t('construction.supplier') }} *</label>
                <select
                  v-model="orderForm.supplierId"
                  required
                  class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                >
                  <option value="">{{ $t('construction.selectSupplier') }}</option>
                  <option v-for="supplier in suppliers" :key="supplier.id" :value="supplier.id">
                    {{ supplier.name }}
                  </option>
                </select>
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-700">{{ $t('construction.project') }}</label>
                <select
                  v-model="orderForm.projectId"
                  class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                >
                  <option value="">{{ $t('construction.generalOrder') }}</option>
                  <option v-for="proj in projects" :key="proj.id" :value="proj.id">
                    {{ proj.name }}
                  </option>
                </select>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium text-gray-700">{{ $t('common.currency') }} *</label>
                <select
                  v-model="orderForm.currency"
                  required
                  class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                >
                  <option value="ETB">{{ $t('currency.etb') }}</option>
                  <option value="USD">{{ $t('currency.usd') }}</option>
                </select>
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-700">{{ $t('construction.expectedDeliveryDate') }}</label>
                <input
                  v-model="orderForm.expectedDeliveryDate"
                  type="date"
                  class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                />
              </div>
            </div>

            <!-- Order Items -->
            <div>
              <div class="flex items-center justify-between mb-2">
                <label class="block text-sm font-medium text-gray-700">{{ $t('construction.orderItems') }} *</label>
                <button
                  type="button"
                  @click="addOrderItem"
                  class="text-sm text-primary-600 hover:text-primary-700"
                >
                  + {{ $t('construction.addItem') }}
                </button>
              </div>
              
              <div v-for="(item, index) in orderForm.items" :key="index" class="border border-gray-200 rounded-lg p-4 mb-3">
                <div class="grid grid-cols-2 gap-4 mb-3">
                  <div>
                    <label class="block text-xs font-medium text-gray-700">{{ $t('construction.materialName') }} *</label>
                    <input
                      v-model="item.materialName"
                      type="text"
                      required
                      class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label class="block text-xs font-medium text-gray-700">{{ $t('construction.category') }} *</label>
                    <input
                      v-model="item.category"
                      type="text"
                      required
                      class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div class="grid grid-cols-4 gap-4">
                  <div>
                    <label class="block text-xs font-medium text-gray-700">{{ $t('construction.quantity') }} *</label>
                    <input
                      v-model.number="item.quantity"
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label class="block text-xs font-medium text-gray-700">{{ $t('construction.unit') }} *</label>
                    <input
                      v-model="item.unit"
                      type="text"
                      required
                      class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label class="block text-xs font-medium text-gray-700">{{ $t('construction.unitPrice') }} *</label>
                    <input
                      v-model.number="item.unitPrice"
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                    />
                  </div>
                  <div class="flex items-end">
                    <button
                      type="button"
                      @click="removeOrderItem(index)"
                      class="w-full px-3 py-2 text-sm text-red-600 hover:text-red-700 border border-red-300 rounded-md"
                    >
                      {{ $t('common.delete') }}
                    </button>
                  </div>
                </div>
                <div v-if="item.quantity && item.unitPrice" class="mt-2 text-xs text-gray-600">
                  {{ $t('construction.total') }}: {{ formatPrice(item.quantity * item.unitPrice, orderForm.currency) }}
                </div>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium text-gray-700">{{ $t('construction.taxAmount') }}</label>
                <input
                  v-model.number="orderForm.taxAmount"
                  type="number"
                  min="0"
                  step="0.01"
                  class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                />
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-700">{{ $t('construction.shippingCost') }}</label>
                <input
                  v-model.number="orderForm.shippingCost"
                  type="number"
                  min="0"
                  step="0.01"
                  class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                />
              </div>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700">{{ $t('construction.deliveryAddress') }}</label>
              <input
                v-model="orderForm.deliveryAddress"
                type="text"
                class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
              />
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700">{{ $t('construction.notes') }}</label>
              <textarea
                v-model="orderForm.notes"
                rows="2"
                class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
              />
            </div>

            <p v-if="orderError" class="text-sm text-red-600" role="alert" data-testid="material-order-create-error">{{ orderError }}</p>
            <div class="flex justify-end gap-3 pt-4 border-t">
              <button
                type="button"
                @click="showCreateModal = false"
                class="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                {{ $t('common.cancel') }}
              </button>
              <button
                type="submit"
                :disabled="submitting || orderForm.items.length === 0"
                class="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50"
              >
                {{ submitting ? $t('common.loading') : $t('common.create') }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </WorkspaceLayout>
</template>

<script setup>
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import { computed, ref, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import api from '@/shared/api/client'
import { useAuthStore } from '@/features/auth'
import MaterialOrderDetail from '../components/MaterialOrderDetail.vue'
import { formatPrice as formatCurrencyPrice } from '@/shared/utils'
import DataTable from '@/shared/components/DataTable.vue'
import { tr } from '@/i18n/autoText'

const router = useRouter()
const route = useRoute()
const { t } = useI18n()
const authStore = useAuthStore()

const loading = ref(false)
const submitting = ref(false)
const error = ref('')
const orders = ref([])
/** The supplier this account works for, when it is one: which side of an order it is on. */
const mySupplierId = ref('')
const suppliers = ref([])
const projects = ref([])
const currentPage = ref(0)
const pageSize = ref(20)
const totalPages = ref(1)
const total = ref(null)
const showCreateModal = ref(false)
const orderError = ref('')
watch(showCreateModal, (open) => { if (open) orderError.value = '' })

/** Both are filtered by the server. */
const filters = ref({
  status: '',
  projectId: ''
})
const STATUSES = ['DRAFT', 'PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED']

// `value` is what a column is searched and sorted by when that is not the field itself.
const columns = computed(() => [
  { key: 'orderNumber', label: t('construction.orderNumber'), nowrap: true },
  { key: 'status', label: t('construction.status'), value: (o) => getOrderStatusLabel(o.status) },
  { key: 'supplierName', label: t('construction.supplier') },
  { key: 'projectName', label: t('construction.project'), value: (o) => o.projectName || t('construction.generalOrder') },
  { key: 'totalAmount', label: t('construction.totalAmount'), align: 'right', nowrap: true, value: (o) => Number(o.totalAmount ?? 0), searchable: false },
  { key: 'orderDate', label: t('construction.orderDate'), nowrap: true, value: (o) => o.orderDate || '', searchable: false },
  { key: 'expectedDeliveryDate', label: t('construction.expectedDelivery'), nowrap: true, value: (o) => o.expectedDeliveryDate || '', searchable: false },
  { key: 'items', label: t('construction.items'), value: (o) => (o.items || []).map((i) => i.materialName).join(', ') },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])

const open = (order) => router.push(`/workspace/construction/orders/${order.id}`)

const orderForm = ref({
  supplierId: '',
  projectId: '',
  currency: 'ETB',
  expectedDeliveryDate: '',
  taxAmount: null,
  shippingCost: null,
  deliveryAddress: '',
  notes: '',
  items: []
})

const loadOrders = async () => {
  loading.value = true
  error.value = ''
  try {
    const params = {
      page: currentPage.value,
      size: pageSize.value
    }
    
    if (filters.value.status) {
      params.status = filters.value.status
    }
    
    if (filters.value.projectId) {
      params.projectId = filters.value.projectId
    }

    // If supplier, filter by supplier
    if (authStore.hasRole('SUPPLIER')) {
      // Get supplier ID from user's organization
      try {
        const supplierResponse = await api.get('/suppliers/my-supplier')
        params.supplierId = supplierResponse.data.id
        mySupplierId.value = String(supplierResponse.data.id)
      } catch (err) {
        console.error('Failed to get supplier:', err)
      }
    }

    const response = await api.get('/material-orders', { params })
    orders.value = response.data.content || response.data || []
    totalPages.value = response.data.totalPages || 1
    total.value = response.data.totalElements ?? null
  } catch (err) {
    console.error('Failed to load orders:', err)
    error.value = err.response?.data?.message || t('construction.failedToLoadOrders')
  } finally {
    loading.value = false
  }
}

const loadSuppliers = async () => {
  try {
    const response = await api.get('/suppliers')
    suppliers.value = response.data || []
  } catch (err) {
    console.error('Failed to load suppliers:', err)
  }
}

const loadProjects = async () => {
  if (!authStore.hasRole('REALTOR')) return
  
  try {
    const response = await api.get('/construction-projects', { params: { size: 100 } })
    projects.value = response.data.content || response.data || []
  } catch (err) {
    console.error('Failed to load projects:', err)
  }
}

const createOrder = async () => {
  if (orderForm.value.items.length === 0) {
    orderError.value = t('construction.atLeastOneItemRequired')
    return
  }

  submitting.value = true
  orderError.value = ''
  try {
    await api.post('/material-orders', orderForm.value)
    showCreateModal.value = false
    resetOrderForm()
    loadOrders()
  } catch (err) {
    orderError.value = err?.response?.data?.message || t('construction.failedToCreateOrder')
  } finally {
    submitting.value = false
  }
}

const addOrderItem = () => {
  orderForm.value.items.push({
    materialName: '',
    category: '',
    unit: '',
    quantity: 0,
    unitPrice: 0
  })
}

const removeOrderItem = (index) => {
  orderForm.value.items.splice(index, 1)
}

const resetOrderForm = () => {
  orderForm.value = {
    supplierId: '',
    projectId: '',
    currency: 'ETB',
    expectedDeliveryDate: '',
    taxAmount: null,
    shippingCost: null,
    deliveryAddress: '',
    notes: '',
    items: []
  }
}

const applyFilters = () => {
  currentPage.value = 0
  loadOrders()
}

const clearFilters = () => {
  filters.value = { status: '', projectId: '' }
  applyFilters()
}

const changePage = (page) => {
  currentPage.value = page
  loadOrders()
}

const formatPrice = (price, currency = 'ETB') => {
  return formatCurrencyPrice(price, currency || 'ETB')
}

const formatDate = (dateString) => {
  if (!dateString) return ''
  return new Date(dateString).toLocaleDateString()
}

const getOrderStatusColor = (status) => {
  const colors = {
    DRAFT: 'bg-gray-100 text-gray-800',
    PENDING: 'bg-amber-100 text-amber-800',
    CONFIRMED: 'bg-blue-100 text-blue-800',
    PROCESSING: 'bg-purple-100 text-purple-800',
    SHIPPED: 'bg-indigo-100 text-indigo-800',
    DELIVERED: 'bg-green-100 text-green-800',
    CANCELLED: 'bg-red-100 text-red-800',
    RETURNED: 'bg-orange-100 text-orange-800'
  }
  return colors[status] || 'bg-gray-100 text-gray-800'
}

const getOrderStatusLabel = (status) => {
  const labels = {
    DRAFT: t('construction.draft'),
    PENDING: t('construction.pending'),
    CONFIRMED: t('construction.confirmed'),
    PROCESSING: t('construction.processing'),
    SHIPPED: t('construction.shipped'),
    DELIVERED: t('construction.delivered'),
    CANCELLED: t('construction.cancelled'),
    RETURNED: t('construction.returned')
  }
  return labels[status] || status
}

onMounted(() => {
  loadOrders()
  loadSuppliers()
  loadProjects()
})
</script>
