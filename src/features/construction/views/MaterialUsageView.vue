<template>
  <WorkspaceLayout active="inventory">
    <div class="mb-8 flex items-center justify-between">
      <div>
        <h1 class="text-3xl font-bold text-gray-900">{{ $t('construction.materialUsage') }}</h1>
        <p class="mt-2 text-sm text-gray-600">{{ $t('construction.trackMaterialUsage') }}</p>
      </div>
      <button
        v-if="authStore.hasRole('REALTOR')"
        @click="showCreateModal = true"
        class="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-medium"
      >
        + {{ $t('construction.recordUsage') }}
      </button>
    </div>

    <!-- Filters -->
    <div class="mb-6 bg-white p-4 rounded-lg shadow">
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div>
          <label class="block text-sm font-medium text-gray-700">{{ $t('construction.project') }}</label>
          <select
            v-model="filters.projectId"
            @change="loadUsage"
            class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3"
          >
            <option value="">{{ $t('filters.all') }}</option>
            <option v-for="proj in projects" :key="proj.id" :value="proj.id">
              {{ proj.name }}
            </option>
          </select>
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700">{{ $t('construction.materialName') }}</label>
          <input
            v-model="filters.materialName"
            type="text"
            :placeholder="$t('construction.searchByMaterial')"
            @input="loadUsage"
            class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3"
          />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700">{{ $t('construction.dateFrom') }}</label>
          <input
            v-model="filters.dateFrom"
            type="date"
            @change="loadUsage"
            class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3"
          />
        </div>
        <div class="flex items-end">
          <button
            @click="clearFilters"
            class="w-full px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
          >
            {{ $t('filters.clearFilters') }}
          </button>
        </div>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="text-center py-12">
      <div class="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
    </div>

    <!-- Usage List -->
    <div v-if="!loading" class="space-y-4">
      <div
        v-for="usage in usageRecords"
        :key="usage.id"
        class="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow p-6"
      >
        <div class="flex items-start justify-between">
          <div class="flex-1">
            <div class="flex items-center gap-3 mb-2">
              <h3 class="text-lg font-semibold text-gray-900">{{ usage.materialName }}</h3>
              <span v-if="usage.projectName" class="px-2 py-1 text-xs font-medium text-gray-600 bg-gray-100 rounded">
                {{ usage.projectName }}
              </span>
              <span class="px-2 py-1 text-xs font-medium text-amber-700 bg-amber-100 rounded">{{ $t(`construction.usageTypes.${usage.type}`) }}</span>
              <span v-if="usage.phaseName" class="px-2 py-1 text-xs font-medium text-blue-600 bg-blue-100 rounded">
                {{ usage.phaseName }}
              </span>
            </div>
            
            <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
              <div>
                <label class="text-xs font-medium text-gray-500">{{ $t('construction.quantity') }}</label>
                <p class="text-sm font-semibold text-gray-900 mt-1">
                  {{ usage.quantity }} {{ usage.unit }}
                </p>
              </div>
              <div>
                <label class="text-xs font-medium text-gray-500">{{ $t('construction.unitCost') }}</label>
                <p class="text-sm font-semibold text-gray-900 mt-1">
                  {{ formatPrice(usage.unitCost, usage.currency || 'ETB') }}
                </p>
              </div>
              <div>
                <label class="text-xs font-medium text-gray-500">{{ $t('construction.totalCost') }}</label>
                <p class="text-sm font-semibold text-gray-900 mt-1">
                  {{ formatPrice(usage.totalCost, usage.currency || 'ETB') }}
                </p>
              </div>
              <div>
                <label class="text-xs font-medium text-gray-500">{{ $t('construction.usageDate') }}</label>
                <p class="text-sm text-gray-900 mt-1">{{ formatDate(usage.usageDate) }}</p>
              </div>
            </div>

            <div v-if="usage.notes" class="mt-3 text-sm text-gray-600">
              <strong>{{ $t('construction.notes') }}:</strong> {{ usage.notes }}
            </div>

          </div>
        </div>
      </div>

      <div v-if="usageRecords.length === 0" class="text-center py-12 bg-white rounded-lg shadow">
        <p class="text-sm text-gray-500">{{ $t('construction.noUsageRecords') }}</p>
      </div>
    </div>

    <!-- Pagination -->
    <div v-if="totalPages > 1" class="mt-8 flex justify-center">
      <nav class="flex space-x-2">
        <button
          @click="changePage(currentPage - 1)"
          :disabled="currentPage === 0"
          class="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
        >
          {{ $t('common.previous') }}
        </button>
        <span class="px-4 py-2 text-sm text-gray-700">
          {{ $t('common.page') }} {{ currentPage + 1 }} {{ $t('common.of') }} {{ totalPages }}
        </span>
        <button
          @click="changePage(currentPage + 1)"
          :disabled="currentPage >= totalPages - 1"
          class="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
        >
          {{ $t('common.next') }}
        </button>
      </nav>
    </div>

    <!-- Create/Edit Usage Modal -->
    <div
      v-if="showCreateModal"
      class="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50"
      @click.self="showCreateModal = false"
    >
      <div class="relative top-20 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-md bg-white">
        <div class="mt-3">
          <h3 class="text-lg font-medium text-gray-900 mb-4">
            {{ $t('construction.recordUsage') }}
          </h3>
          
          <form @submit.prevent="saveUsage" class="space-y-4">
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium text-gray-700">{{ $t('construction.project') }}</label>
                <select
                  v-model="usageForm.projectId"
                  class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                >
                  <option value="">{{ $t('construction.selectProject') }}</option>
                  <option v-for="proj in projects" :key="proj.id" :value="proj.id">
                    {{ proj.name }}
                  </option>
                </select>
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-700">{{ $t('construction.phase') }}</label>
                <select
                  v-model="usageForm.phaseId"
                  :disabled="!usageForm.projectId"
                  class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                >
                  <option value="">{{ $t('construction.selectPhase') }}</option>
                  <option v-for="phase in projectPhases" :key="phase.id" :value="phase.id">
                    {{ phase.name }}
                  </option>
                </select>
              </div>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700">{{ $t('construction.materialName') }} *</label>
              <select
                v-model="usageForm.inventoryId"
                required
                :disabled="!usageForm.projectId"
                class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                data-testid="usage-inventory"
              >
                <option value="">{{ $t('construction.usageSelectStock') }}</option>
                <option v-for="inv in projectStock" :key="inv.id" :value="inv.id">
                  {{ inv.materialName }} · {{ $t('construction.usageAvailable', { n: inv.availableQuantity, unit: inv.unit }) }}
                </option>
              </select>
              <p v-if="usageForm.projectId && !projectStock.length" class="mt-1 text-xs text-gray-500">{{ $t('construction.usageNoStock') }}</p>
            </div>

            <div class="grid grid-cols-3 gap-4">
              <div>
                <label class="block text-sm font-medium text-gray-700">{{ $t('construction.quantity') }} *</label>
                <input
                  v-model.number="usageForm.quantity"
                  type="number"
                  min="0.01"
                  :max="selectedStock ? selectedStock.availableQuantity : undefined"
                  step="0.01"
                  required
                  class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                />
                <p v-if="selectedStock" class="mt-1 text-xs text-gray-500">{{ selectedStock.unit }}</p>
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-700">{{ $t('construction.usageType') }} *</label>
                <select
                  v-model="usageForm.type"
                  required
                  class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                >
                  <option v-for="ty in usageTypes" :key="ty" :value="ty">{{ $t(`construction.usageTypes.${ty}`) }}</option>
                </select>
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-700">{{ $t('construction.usageDate') }} *</label>
                <input
                  v-model="usageForm.usageDate"
                  type="date"
                  required
                  class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                />
              </div>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700">{{ $t('construction.notes') }}</label>
              <textarea
                v-model="usageForm.notes"
                rows="2"
                class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
              />
            </div>

            <p v-if="usageError" class="text-sm text-red-600" role="alert" data-testid="material-usage-save-error">{{ usageError }}</p>
            <div class="flex justify-end gap-3 pt-4">
              <button
                type="button"
                @click="closeUsageModal"
                class="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                {{ $t('common.cancel') }}
              </button>
              <button
                type="submit"
                :disabled="submitting"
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
import { ref, computed, watch, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import api from '@/shared/api/client'
import { useAuthStore } from '@/features/auth'
import { formatPrice as formatCurrencyPrice } from '@/shared/utils'

const { t } = useI18n()
const authStore = useAuthStore()

const loading = ref(false)
const submitting = ref(false)
const error = ref('')
const usageRecords = ref([])
const projects = ref([])
const projectPhases = ref([])
const currentPage = ref(0)
const pageSize = ref(20)
const totalPages = ref(1)
const showCreateModal = ref(false)
const usageError = ref('')
watch(showCreateModal, (open) => { if (open) usageError.value = '' })
const editingUsage = ref(null)

const filters = ref({
  projectId: '',
  materialName: '',
  dateFrom: ''
})

const usageTypes = ['CONSTRUCTION', 'REPAIR', 'MAINTENANCE', 'WASTE', 'RETURNED']
const blankForm = () => ({
  projectId: '',
  phaseId: '',
  inventoryId: '',
  quantity: 0,
  type: 'CONSTRUCTION',
  usageDate: new Date().toISOString().split('T')[0],
  notes: ''
})
const usageForm = ref(blankForm())
const projectStock = ref([])
const selectedStock = computed(() => projectStock.value.find((i) => i.id === usageForm.value.inventoryId) || null)

// The API lists usage per project, so gather every project the user can open and filter here.
const loadUsage = async () => {
  loading.value = true
  error.value = ''
  try {
    if (!projects.value.length) await loadProjects()
    const wanted = filters.value.projectId ? projects.value.filter((p) => p.id === filters.value.projectId) : projects.value
    const lists = await Promise.all(
      wanted.map((p) => api.get(`/material-usage/project/${p.id}/all`).then((r) => (r.data || []).map((u) => ({ ...u, projectName: u.projectName || p.name }))).catch(() => []))
    )
    const q = (filters.value.materialName || '').toLowerCase()
    const from = filters.value.dateFrom || ''
    usageRecords.value = lists
      .flat()
      .filter((u) => !q || (u.materialName || '').toLowerCase().includes(q))
      .filter((u) => !from || (u.usageDate || '') >= from)
      .sort((a, b) => String(b.usageDate).localeCompare(String(a.usageDate)))
    totalPages.value = 1
  } catch (err) {
    console.error('Failed to load usage:', err)
    error.value = err.response?.data?.message || t('construction.failedToLoadUsage')
  } finally {
    loading.value = false
  }
}

const loadProjects = async () => {
  try {
    const response = await api.get('/construction-projects', { params: { size: 100 } })
    projects.value = response.data.content || response.data || []
  } catch (err) {
    console.error('Failed to load projects:', err)
  }
}

const loadProjectPhases = async (projectId) => {
  if (!projectId) {
    projectPhases.value = []
    return
  }
  
  try {
    const response = await api.get(`/construction-projects/${projectId}`)
    projectPhases.value = response.data.phases || []
  } catch (err) {
    console.error('Failed to load phases:', err)
    projectPhases.value = []
  }
}

const loadProjectStock = async (projectId) => {
  try {
    const response = await api.get(`/material-inventory/project/${projectId}`)
    projectStock.value = (response.data || []).filter((i) => Number(i.availableQuantity) > 0)
  } catch (err) {
    console.error('Failed to load stock:', err)
    projectStock.value = []
  }
}

watch(() => usageForm.value.projectId, (newProjectId) => {
  usageForm.value.phaseId = ''
  usageForm.value.inventoryId = ''
  if (newProjectId) {
    loadProjectPhases(newProjectId)
    loadProjectStock(newProjectId)
  } else {
    projectPhases.value = []
    projectStock.value = []
  }
})

const saveUsage = async () => {
  submitting.value = true
  usageError.value = ''
  try {
    const stock = selectedStock.value
    await api.post('/material-usage', {
      projectId: usageForm.value.projectId,
      phaseId: usageForm.value.phaseId || null,
      materialId: stock?.materialId,
      inventoryId: stock?.id,
      quantity: usageForm.value.quantity,
      unit: stock?.unit,
      unitCost: stock?.unitCost,
      usageDate: usageForm.value.usageDate,
      type: usageForm.value.type,
      notes: usageForm.value.notes || null
    })
    closeUsageModal()
    loadUsage()
  } catch (err) {
    usageError.value = err?.response?.data?.message || t('construction.failedToSaveUsage')
  } finally {
    submitting.value = false
  }
}

const closeUsageModal = () => {
  showCreateModal.value = false
  editingUsage.value = null
  usageForm.value = blankForm()
  projectPhases.value = []
  projectStock.value = []
}

const clearFilters = () => {
  filters.value = { projectId: '', materialName: '', dateFrom: '' }
  currentPage.value = 0
  loadUsage()
}

const changePage = (page) => {
  currentPage.value = page
  loadUsage()
}

const formatPrice = (price, currency = 'ETB') => {
  return formatCurrencyPrice(price, currency || 'ETB')
}

const formatDate = (dateString) => {
  if (!dateString) return ''
  return new Date(dateString).toLocaleDateString()
}

onMounted(loadUsage)
</script>
