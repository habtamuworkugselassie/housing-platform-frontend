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

    <!-- The shared table: search, sort and paging are its own. The project decides what is loaded. -->
    <DataTable
      tone="plain"
      :columns="columns"
      :rows="usageRecords"
      :loading="loading"
      :error="error"
      :empty-text="$t('construction.noUsageRecords')"
      :initial-sort="{ key: 'usageDate', dir: 'desc' }"
      :row-test-id="(u) => `usage-${u.id}`"
      min-width="1000px"
      clickable
      @row-click="(u) => (viewing = u)"
    >
      <template #toolbar>
        <label class="flex items-center gap-1.5 text-xs text-gray-500">
          <span>{{ $t('construction.project') }}</span>
          <select v-model="filters.projectId" class="max-w-[12rem] rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-900" data-testid="usage-project-filter" @change="loadUsage">
            <option value="">{{ $t('filters.all') }}</option>
            <option v-for="proj in projects" :key="proj.id" :value="proj.id">{{ proj.name }}</option>
          </select>
        </label>
        <label class="flex items-center gap-1.5 text-xs text-gray-500">
          <span>{{ $t('construction.dateFrom') }}</span>
          <input v-model="filters.dateFrom" type="date" class="rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-900" data-testid="usage-date-from" />
        </label>
        <button v-if="filters.projectId || filters.dateFrom" type="button" class="rounded-lg border border-gray-300 px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50" @click="clearFilters">{{ $t('filters.clearFilters') }}</button>
      </template>
      <template #cell-materialName="{ row: u }"><span class="font-semibold text-gray-900">{{ u.materialName }}</span></template>
      <template #cell-projectName="{ row: u }">
        <span v-if="u.projectName" class="rounded bg-gray-100 px-2 py-1 text-xs font-medium text-gray-600">{{ u.projectName }}</span>
        <span v-else>—</span>
      </template>
      <template #cell-type="{ row: u }"><span class="rounded bg-amber-100 px-2 py-1 text-xs font-medium text-amber-700">{{ typeLabel(u.type) }}</span></template>
      <template #cell-phaseName="{ row: u }">
        <span v-if="u.phaseName" class="rounded bg-blue-100 px-2 py-1 text-xs font-medium text-blue-600">{{ u.phaseName }}</span>
        <span v-else>—</span>
      </template>
      <template #cell-quantity="{ row: u }"><span class="font-semibold text-gray-900">{{ u.quantity }} {{ u.unit }}</span></template>
      <template #cell-unitCost="{ row: u }">{{ formatPrice(u.unitCost, u.currency) }}</template>
      <template #cell-totalCost="{ row: u }"><span class="font-semibold text-gray-900">{{ formatPrice(u.totalCost, u.currency) }}</span></template>
      <template #cell-usageDate="{ row: u }">{{ formatDate(u.usageDate) || '—' }}</template>
      <template #cell-notes="{ row: u }">
        <p v-if="u.notes" class="max-w-[16rem] truncate" :title="u.notes">{{ u.notes }}</p>
        <span v-else>—</span>
      </template>
      <template #cell-actions="{ row: u }">
        <button type="button" class="text-xs font-semibold text-primary-700 hover:underline" :data-testid="`view-usage-${u.id}`" @click="viewing = u">{{ tr('View') }}</button>
      </template>
    </DataTable>

    <!-- One usage record, read in full. -->
    <PopUp v-if="viewing" :title="viewing.materialName" :close-label="$t('common.close')" testid="usage-popup" @close="viewing = null">
      <dl class="grid grid-cols-2 gap-4 text-sm">
        <div v-for="f in viewingFields" :key="f.label">
          <dt class="text-xs font-medium text-gray-500">{{ f.label }}</dt>
          <dd class="mt-1 font-semibold text-gray-900">{{ f.value || '—' }}</dd>
        </div>
        <div class="col-span-2">
          <dt class="text-xs font-medium text-gray-500">{{ $t('construction.notes') }}</dt>
          <dd class="mt-1 whitespace-pre-line text-gray-700">{{ viewing.notes || '—' }}</dd>
        </div>
      </dl>
    </PopUp>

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
import { today } from '@/shared/utils/deviceTime'
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import { ref, computed, watch, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import api from '@/shared/api/client'
import { useAuthStore } from '@/features/auth'
import { formatPrice as formatCurrencyPrice } from '@/shared/utils'
import DataTable from '@/shared/components/DataTable.vue'
import PopUp from '@/shared/components/PopUp.vue'
import { tr } from '@/i18n/autoText'

const { t } = useI18n()
const authStore = useAuthStore()

const loading = ref(false)
const submitting = ref(false)
const error = ref('')
/** What the server returned for the chosen project(s); the date is applied here. */
const loaded = ref([])
const projects = ref([])
const projectPhases = ref([])
const showCreateModal = ref(false)
const usageError = ref('')
watch(showCreateModal, (open) => { if (open) usageError.value = '' })
/** The record open in the pop-up. */
const viewing = ref(null)

const filters = ref({
  projectId: '',
  dateFrom: ''
})
const usageRecords = computed(() => loaded.value.filter((u) => !filters.value.dateFrom || (u.usageDate || '') >= filters.value.dateFrom))

const typeLabel = (type) => t(`construction.usageTypes.${type}`)
// `value` is what a column is searched, sorted and filtered by when that is not the field itself.
const columns = computed(() => [
  { key: 'materialName', label: t('construction.materialName') },
  { key: 'projectName', label: t('construction.project') },
  { key: 'type', label: t('construction.usageType'), value: (u) => typeLabel(u.type), filter: 'select' },
  { key: 'phaseName', label: t('construction.phase') },
  { key: 'quantity', label: t('construction.quantity'), align: 'right', nowrap: true, value: (u) => Number(u.quantity ?? 0), searchable: false },
  { key: 'unitCost', label: t('construction.unitCost'), align: 'right', nowrap: true, value: (u) => Number(u.unitCost ?? 0), searchable: false },
  { key: 'totalCost', label: t('construction.totalCost'), align: 'right', nowrap: true, value: (u) => Number(u.totalCost ?? 0), searchable: false },
  { key: 'usageDate', label: t('construction.usageDate'), nowrap: true, value: (u) => u.usageDate || '', searchable: false },
  { key: 'notes', label: t('construction.notes') },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])
const viewingFields = computed(() => {
  const u = viewing.value
  if (!u) return []
  return [
    { label: t('construction.project'), value: u.projectName },
    { label: t('construction.phase'), value: u.phaseName },
    { label: t('construction.usageType'), value: typeLabel(u.type) },
    { label: t('construction.usageDate'), value: formatDate(u.usageDate) },
    { label: t('construction.quantity'), value: `${u.quantity} ${u.unit || ''}`.trim() },
    { label: t('construction.unitCost'), value: formatPrice(u.unitCost, u.currency) },
    { label: t('construction.totalCost'), value: formatPrice(u.totalCost, u.currency) }
  ]
})

const usageTypes = ['CONSTRUCTION', 'REPAIR', 'MAINTENANCE', 'WASTE', 'RETURNED']
const blankForm = () => ({
  projectId: '',
  phaseId: '',
  inventoryId: '',
  quantity: 0,
  type: 'CONSTRUCTION',
  usageDate: today(),
  notes: ''
})
const usageForm = ref(blankForm())
const projectStock = ref([])
const selectedStock = computed(() => projectStock.value.find((i) => i.id === usageForm.value.inventoryId) || null)

// The API lists usage per project, so gather every project the user can open (or the one chosen).
const loadUsage = async () => {
  loading.value = true
  error.value = ''
  try {
    if (!projects.value.length) await loadProjects()
    const wanted = filters.value.projectId ? projects.value.filter((p) => p.id === filters.value.projectId) : projects.value
    const lists = await Promise.all(
      wanted.map((p) => api.get(`/material-usage/project/${p.id}/all`).then((r) => (r.data || []).map((u) => ({ ...u, projectName: u.projectName || p.name }))).catch(() => []))
    )
    loaded.value = lists.flat()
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
  usageForm.value = blankForm()
  projectPhases.value = []
  projectStock.value = []
}

const clearFilters = () => {
  const reload = !!filters.value.projectId
  filters.value = { projectId: '', dateFrom: '' }
  if (reload) loadUsage()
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
