<template>
  <WorkspaceLayout active="inventory">
    <div class="mb-8 flex items-center justify-between">
      <div>
        <h1 class="text-3xl font-bold text-gray-900">{{ $t('construction.materialInventory') }}</h1>
        <p class="mt-2 text-sm text-gray-600">{{ $t('construction.manageInventory') }}</p>
      </div>
      <button
        v-if="authStore.hasRole('REALTOR') || authStore.hasRole('SUPPLIER')"
        @click="showCreateModal = true"
        class="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-medium"
      >
        + {{ $t('construction.addInventory') }}
      </button>
    </div>

    <!-- Low Stock Alert -->
    <div v-if="lowStockItems.length > 0" class="mb-6 bg-amber-50 border border-amber-200 rounded-lg p-4">
      <div class="flex items-center gap-2 mb-2">
        <span class="text-gray-900">⚠️</span>
        <h3 class="text-sm font-semibold text-gray-900">{{ $t('construction.lowStockAlert') }}</h3>
      </div>
      <p class="text-sm text-gray-900">{{ $t('construction.lowStockItems', { count: lowStockItems.length }) }}</p>
    </div>

    <!-- The shared table: its search and the category filter replace the screen's own. -->
    <DataTable
      tone="plain"
      :columns="columns"
      :rows="inventory"
      :loading="loading"
      :error="error"
      :empty-text="$t('construction.noInventory')"
      :row-test-id="(i) => `inventory-${i.id}`"
      min-width="900px"
    >
      <template #cell-materialName="{ row: item }"><span class="font-semibold text-gray-900">{{ item.materialName }}</span></template>
      <template #cell-lowStock="{ row: item }">
        <span v-if="isLow(item)" class="rounded bg-red-100 px-2 py-1 text-xs font-medium text-red-800">{{ $t('construction.lowStock') }}</span>
        <span v-else>—</span>
      </template>
      <template #cell-quantityOnHand="{ row: item }"><span class="font-semibold text-gray-900">{{ item.quantityOnHand }} {{ item.unit }}</span></template>
      <template #cell-reorderLevel="{ row: item }">{{ item.reorderLevel }} {{ item.unit }}</template>
      <template #cell-unitPrice="{ row: item }">{{ formatPrice(item.unitPrice, item.currency) }}</template>
      <template #cell-actions="{ row: item }">
        <div class="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            class="rounded-md border border-primary-300 px-3 py-1 text-xs font-semibold text-primary-600 hover:bg-primary-50 hover:text-primary-700"
            :data-testid="`adjust-${item.id}`"
            @click="adjustInventory(item)"
          >
            {{ $t('construction.adjust') }}
          </button>
          <button
            v-if="authStore.hasRole('REALTOR') || authStore.hasRole('SUPPLIER')"
            type="button"
            class="rounded-md border border-gray-300 px-3 py-1 text-xs font-semibold text-gray-600 hover:bg-gray-50 hover:text-gray-700"
            :data-testid="`edit-${item.id}`"
            @click="editInventory(item)"
          >
            {{ $t('common.edit') }}
          </button>
        </div>
      </template>
    </DataTable>

    <!-- Adjust Inventory Modal -->
    <div
      v-if="showAdjustModal"
      class="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50"
      @click.self="showAdjustModal = false"
    >
      <div class="relative top-20 mx-auto p-5 border w-full max-w-md shadow-lg rounded-md bg-white">
        <div class="mt-3">
          <h3 class="text-lg font-medium text-gray-900 mb-4">{{ $t('construction.adjustInventory') }}</h3>
          
          <form @submit.prevent="saveAdjustment" class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-gray-700">{{ $t('construction.materialName') }}</label>
              <p class="text-sm text-gray-900 mt-1">{{ adjustmentForm.materialName }}</p>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700">{{ $t('construction.currentQuantity') }}</label>
              <p class="text-sm text-gray-900 mt-1">{{ adjustmentForm.currentQuantity }} {{ adjustmentForm.unit }}</p>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700">{{ $t('construction.adjustmentType') }} *</label>
              <select
                v-model="adjustmentForm.adjustmentType"
                required
                class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
              >
                <option value="">{{ $t('construction.selectAdjustmentType') }}</option>
                <option value="ADD">{{ $t('construction.add') }}</option>
                <option value="SUBTRACT">{{ $t('construction.subtract') }}</option>
                <option value="SET">{{ $t('construction.set') }}</option>
              </select>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700">{{ $t('construction.quantity') }} *</label>
              <input
                v-model.number="adjustmentForm.quantity"
                type="number"
                min="0"
                step="0.01"
                required
                class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
              />
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700">{{ $t('construction.reason') }}</label>
              <textarea
                v-model="adjustmentForm.reason"
                rows="2"
                class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
              />
            </div>

            <p v-if="adjustError" class="text-sm text-red-600" role="alert" data-testid="inventory-adjust-error">{{ adjustError }}</p>
            <div class="flex justify-end gap-3 pt-4">
              <button
                type="button"
                @click="showAdjustModal = false"
                class="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                {{ $t('common.cancel') }}
              </button>
              <button
                type="submit"
                :disabled="submitting"
                class="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50"
              >
                {{ submitting ? $t('common.loading') : $t('common.save') }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>

    <!-- Create/Edit Inventory Modal -->
    <div
      v-if="showCreateModal"
      class="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50"
      @click.self="showCreateModal = false"
    >
      <div class="relative top-20 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-md bg-white">
        <div class="mt-3">
          <h3 class="text-lg font-medium text-gray-900 mb-4">
            {{ editingItem ? $t('construction.editInventory') : $t('construction.addInventory') }}
          </h3>
          
          <form @submit.prevent="saveInventory" class="space-y-4">
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium text-gray-700">{{ $t('construction.materialName') }} *</label>
                <input
                  v-model="inventoryForm.materialName"
                  type="text"
                  required
                  class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                />
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-700">{{ $t('construction.category') }} *</label>
                <input
                  v-model="inventoryForm.category"
                  type="text"
                  required
                  class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                />
              </div>
            </div>

            <div class="grid grid-cols-3 gap-4">
              <div>
                <label class="block text-sm font-medium text-gray-700">{{ $t('construction.quantityOnHand') }} *</label>
                <input
                  v-model.number="inventoryForm.quantityOnHand"
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                />
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-700">{{ $t('construction.unit') }} *</label>
                <input
                  v-model="inventoryForm.unit"
                  type="text"
                  required
                  class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                />
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-700">{{ $t('common.currency') }} *</label>
                <select
                  v-model="inventoryForm.currency"
                  required
                  class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                >
                  <option value="ETB">{{ $t('currency.etb') }}</option>
                  <option value="USD">{{ $t('currency.usd') }}</option>
                </select>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium text-gray-700">{{ $t('construction.unitPrice') }} *</label>
                <input
                  v-model.number="inventoryForm.unitPrice"
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                />
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-700">{{ $t('construction.reorderLevel') }}</label>
                <input
                  v-model.number="inventoryForm.reorderLevel"
                  type="number"
                  min="0"
                  step="0.01"
                  class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                />
              </div>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700">{{ $t('construction.location') }}</label>
              <input
                v-model="inventoryForm.location"
                type="text"
                class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
              />
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700">{{ $t('construction.notes') }}</label>
              <textarea
                v-model="inventoryForm.notes"
                rows="2"
                class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
              />
            </div>

            <p v-if="inventoryError" class="text-sm text-red-600" role="alert" data-testid="inventory-save-error">{{ inventoryError }}</p>
            <div class="flex justify-end gap-3 pt-4">
              <button
                type="button"
                @click="closeInventoryModal"
                class="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                {{ $t('common.cancel') }}
              </button>
              <button
                type="submit"
                :disabled="submitting"
                class="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50"
              >
                {{ submitting ? $t('common.loading') : (editingItem ? $t('common.update') : $t('common.create')) }}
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
import { ref, computed, onMounted, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import api from '@/shared/api/client'
import { constructionApi, quantityChange } from '../api/construction.api'
import { useAuthStore } from '@/features/auth'
import { formatPrice as formatCurrencyPrice } from '@/shared/utils'
import DataTable from '@/shared/components/DataTable.vue'
import { tr } from '@/i18n/autoText'

const { t } = useI18n()
const authStore = useAuthStore()

const loading = ref(false)
const submitting = ref(false)
const error = ref('')
const inventory = ref([])
const showCreateModal = ref(false)
const showAdjustModal = ref(false)
const inventoryError = ref('')
const adjustError = ref('')
watch(showCreateModal, (open) => { if (open) inventoryError.value = '' })
watch(showAdjustModal, (open) => { if (open) adjustError.value = '' })
const editingItem = ref(null)

const inventoryForm = ref({
  materialName: '',
  category: '',
  quantityOnHand: 0,
  unit: '',
  unitPrice: 0,
  currency: 'ETB',
  reorderLevel: 0,
  location: '',
  notes: ''
})

const adjustmentForm = ref({
  inventoryId: null,
  materialName: '',
  currentQuantity: 0,
  unit: '',
  adjustmentType: '',
  quantity: 0,
  reason: ''
})

const isLow = (item) => item.quantityOnHand <= item.reorderLevel
const lowStockItems = computed(() => inventory.value.filter(isLow))

// `value` is what a column is searched, sorted and filtered by when that is not the field itself.
const columns = computed(() => [
  { key: 'materialName', label: t('construction.materialName') },
  { key: 'category', label: t('construction.category'), filter: 'select' },
  { key: 'lowStock', label: t('construction.status'), value: (i) => (isLow(i) ? t('construction.lowStock') : ''), filter: 'select' },
  { key: 'quantityOnHand', label: t('construction.quantityOnHand'), align: 'right', nowrap: true, value: (i) => Number(i.quantityOnHand ?? 0), searchable: false },
  { key: 'reorderLevel', label: t('construction.reorderLevel'), align: 'right', nowrap: true, value: (i) => Number(i.reorderLevel ?? 0), searchable: false },
  { key: 'unitPrice', label: t('construction.unitPrice'), align: 'right', nowrap: true, value: (i) => Number(i.unitPrice ?? 0), searchable: false },
  { key: 'location', label: t('construction.location') },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])

const loadInventory = async () => {
  loading.value = true
  error.value = ''
  try {
    // The API lists inventory per project, so gather every project the user can open.
    const projects = (await api.get('/construction-projects', { params: { size: 100 } })).data?.content || []
    const lists = await Promise.all(projects.map((pr) => api.get(`/material-inventory/project/${pr.id}`).then((r) => (r.data || []).map((i) => ({ ...i, projectName: i.projectName || pr.name }))).catch(() => [])))
    inventory.value = lists
      .flat()
      .map((i) => ({ ...i, quantityOnHand: Number(i.quantity), reorderLevel: Number(i.minimumStockLevel || 0), unitPrice: i.unitCost, currency: 'ETB', location: [i.projectName, i.warehouseLocation].filter(Boolean).join(' · ') }))
  } catch (err) {
    console.error('Failed to load inventory:', err)
    error.value = err.response?.data?.message || t('construction.failedToLoadInventory')
  } finally {
    loading.value = false
  }
}

const saveInventory = async () => {
  submitting.value = true
  inventoryError.value = ''
  try {
    if (editingItem.value) {
      await api.put(`/material-inventory/${editingItem.value.id}`, inventoryForm.value)
    } else {
      await api.post('/material-inventory', inventoryForm.value)
    }
    closeInventoryModal()
    loadInventory()
  } catch (err) {
    inventoryError.value = err?.response?.data?.message || t('construction.failedToSaveInventory')
  } finally {
    submitting.value = false
  }
}

const adjustInventory = (item) => {
  adjustmentForm.value = {
    inventoryId: item.id,
    materialName: item.materialName,
    currentQuantity: item.quantityOnHand,
    unit: item.unit,
    adjustmentType: '',
    quantity: 0,
    reason: ''
  }
  showAdjustModal.value = true
}

const saveAdjustment = async () => {
  submitting.value = true
  adjustError.value = ''
  try {
    const f = adjustmentForm.value
    await constructionApi.adjustInventory(f.inventoryId, quantityChange(f.adjustmentType, f.quantity, f.currentQuantity), f.reason)
    showAdjustModal.value = false
    loadInventory()
  } catch (err) {
    adjustError.value = err?.response?.data?.message || t('construction.failedToAdjustInventory')
  } finally {
    submitting.value = false
  }
}

const editInventory = (item) => {
  editingItem.value = item
  inventoryForm.value = {
    materialName: item.materialName,
    category: item.category,
    quantityOnHand: item.quantityOnHand,
    unit: item.unit,
    unitPrice: item.unitPrice,
    currency: item.currency || 'ETB',
    reorderLevel: item.reorderLevel || 0,
    location: item.location || '',
    notes: item.notes || ''
  }
  showCreateModal.value = true
}

const closeInventoryModal = () => {
  showCreateModal.value = false
  editingItem.value = null
  inventoryForm.value = {
    materialName: '',
    category: '',
    quantityOnHand: 0,
    unit: '',
    unitPrice: 0,
    currency: 'ETB',
    reorderLevel: 0,
    location: '',
    notes: ''
  }
}

const formatPrice = (price, currency = 'ETB') => {
  return formatCurrencyPrice(price, currency || 'ETB')
}

onMounted(() => {
  loadInventory()
})
</script>
