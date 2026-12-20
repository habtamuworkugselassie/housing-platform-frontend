<template>
  <WorkspaceLayout active="projects">
    <div class="mb-8 flex items-center justify-between">
      <div>
        <h1 class="text-3xl font-bold text-gray-900">{{ $t('construction.projects') }}</h1>
        <p class="mt-2 text-sm text-gray-600">{{ $t('construction.manageProjects') }}</p>
      </div>
      <button
        v-if="authStore.hasRole('REALTOR')"
        @click="showCreateModal = true"
        class="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-medium"
      >
        + {{ $t('construction.createProject') }}
      </button>
    </div>

    <!-- The shared table: search, sort, columns and paging are its own. The status is asked of the server. -->
    <DataTable
      tone="plain"
      :columns="columns"
      :rows="projects"
      :loading="loading"
      :error="error"
      :empty-text="$t('construction.noProjects')"
      :page="currentPage"
      :total-pages="totalPages"
      :total="total"
      :row-test-id="(p) => `project-${p.id}`"
      min-width="1100px"
      clickable
      @row-click="open"
      @page="changePage"
    >
      <template #toolbar>
        <label class="flex items-center gap-1.5 text-xs text-gray-500">
          <span>{{ $t('construction.status') }}</span>
          <select v-model="filters.status" class="rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-900" data-testid="project-status-filter" @change="applyFilters">
            <option value="">{{ $t('filters.all') }}</option>
            <option v-for="s in STATUSES" :key="s" :value="s">{{ getStatusLabel(s) }}</option>
          </select>
        </label>
        <button v-if="filters.status" type="button" class="rounded-lg border border-gray-300 px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50" @click="clearFilters">{{ $t('filters.clearFilters') }}</button>
      </template>
      <template #cell-name="{ row: p }"><span class="font-semibold text-gray-900">{{ p.name }}</span></template>
      <template #cell-status="{ row: p }">
        <span :class="getStatusColor(p.status)" class="rounded px-2 py-1 text-xs font-medium">{{ getStatusLabel(p.status) }}</span>
      </template>
      <template #cell-type="{ row: p }">
        <span class="rounded bg-gray-100 px-2 py-1 text-xs font-medium text-gray-600">{{ getTypeLabel(p.type) }}</span>
      </template>
      <template #cell-budget="{ row: p }">{{ formatPrice(p.budget, p.currency) }}</template>
      <template #cell-totalCost="{ row: p }">{{ formatPrice(p.totalCost, p.currency) }}</template>
      <template #cell-phases="{ row: p }">{{ p.completedPhases || 0 }}/{{ p.totalPhases || 0 }}</template>
      <template #cell-completion="{ row: p }">{{ p.overallCompletionPercentage || 0 }}%</template>
      <template #cell-startDate="{ row: p }">{{ formatDate(p.startDate) || '—' }}</template>
      <template #cell-plannedEndDate="{ row: p }">{{ formatDate(p.plannedEndDate) || '—' }}</template>
      <template #cell-actions="{ row: p }">
        <button type="button" class="text-xs font-semibold text-primary-700 hover:underline" :data-testid="`view-project-${p.id}`" @click="open(p)">{{ tr('View') }}</button>
      </template>
      <template #expanded="{ row: p }">
        <p v-if="p.description" class="whitespace-pre-line text-sm text-gray-600">{{ p.description }}</p>
        <p v-else class="text-sm text-gray-500">—</p>
      </template>
    </DataTable>

    <!-- Create Project Modal -->
    <div
      v-if="showCreateModal"
      class="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50"
      @click.self="showCreateModal = false"
    >
      <div class="relative top-20 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-md bg-white">
        <div class="mt-3">
          <h3 class="text-lg font-medium text-gray-900 mb-4">{{ $t('construction.createProject') }}</h3>
          
          <form @submit.prevent="createProject" class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-gray-700">{{ $t('construction.projectName') }} *</label>
              <input
                v-model="projectForm.name"
                type="text"
                required
                class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
              />
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700">{{ $t('construction.description') }}</label>
              <textarea
                v-model="projectForm.description"
                rows="3"
                class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
              />
            </div>

            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium text-gray-700">{{ $t('construction.projectType') }} *</label>
                <select
                  v-model="projectForm.type"
                  required
                  class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                >
                  <option value="">{{ $t('construction.selectType') }}</option>
                  <option value="NEW_CONSTRUCTION">{{ $t('construction.newConstruction') }}</option>
                  <option value="RENOVATION">{{ $t('construction.renovation') }}</option>
                  <option value="EXPANSION">{{ $t('construction.expansion') }}</option>
                  <option value="REPAIR">{{ $t('construction.repair') }}</option>
                  <option value="MAINTENANCE">{{ $t('construction.maintenance') }}</option>
                </select>
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-700">{{ $t('common.currency') }} *</label>
                <select
                  v-model="projectForm.currency"
                  required
                  class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                >
                  <option value="ETB">{{ $t('currency.etb') }}</option>
                  <option value="USD">{{ $t('currency.usd') }}</option>
                </select>
              </div>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700">{{ $t('construction.budget') }}</label>
              <input
                v-model.number="projectForm.budget"
                type="number"
                min="0"
                step="0.01"
                class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
              />
            </div>

            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium text-gray-700">{{ $t('construction.startDate') }}</label>
                <input
                  v-model="projectForm.startDate"
                  type="date"
                  class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                />
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-700">{{ $t('construction.plannedEndDate') }}</label>
                <input
                  v-model="projectForm.plannedEndDate"
                  type="date"
                  class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                />
              </div>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700">{{ $t('construction.location') }}</label>
              <div class="grid grid-cols-2 gap-4 mt-2">
                <input
                  v-model="projectForm.locationCity"
                  type="text"
                  :placeholder="$t('property.city')"
                  class="block w-full border border-gray-300 rounded-md px-3 py-2"
                />
                <input
                  v-model="projectForm.locationCountry"
                  type="text"
                  :placeholder="$t('property.country')"
                  class="block w-full border border-gray-300 rounded-md px-3 py-2"
                />
              </div>
              <input
                v-model="projectForm.locationAddress"
                type="text"
                :placeholder="$t('property.address')"
                class="mt-2 block w-full border border-gray-300 rounded-md px-3 py-2"
              />
            </div>

            <p v-if="createError" class="text-sm text-red-600" role="alert" data-testid="construction-project-create-error">{{ createError }}</p>
            <div class="flex justify-end gap-3 pt-4">
              <button
                type="button"
                @click="showCreateModal = false"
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
import { computed, ref, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import api from '@/shared/api/client'
import { useAuthStore } from '@/features/auth'
import { formatPrice as formatCurrencyPrice } from '@/shared/utils'
import DataTable from '@/shared/components/DataTable.vue'
import { tr } from '@/i18n/autoText'

const router = useRouter()
const { t } = useI18n()
const authStore = useAuthStore()

const loading = ref(false)
const submitting = ref(false)
const error = ref('')
const projects = ref([])
const currentPage = ref(0)
const pageSize = ref(20)
const totalPages = ref(1)
const total = ref(null)
const showCreateModal = ref(false)
const createError = ref('')
watch(showCreateModal, (open) => { if (open) createError.value = '' })

/** The status is filtered by the server; the type, which it does not filter, by the table. */
const filters = ref({ status: '' })
const STATUSES = ['PLANNING', 'IN_PROGRESS', 'ON_HOLD', 'COMPLETED', 'CANCELLED']
const TYPES = ['NEW_CONSTRUCTION', 'RENOVATION', 'EXPANSION', 'REPAIR', 'MAINTENANCE']

// `value` is what a column is searched, sorted and filtered by when that is not the field itself.
const columns = computed(() => [
  { key: 'name', label: t('construction.projectName') },
  { key: 'status', label: t('construction.status'), value: (p) => getStatusLabel(p.status) },
  { key: 'type', label: t('construction.type'), value: (p) => p.type, filter: 'select', options: TYPES.map((v) => ({ value: v, label: getTypeLabel(v) })) },
  { key: 'budget', label: t('construction.budget'), align: 'right', nowrap: true, value: (p) => Number(p.budget ?? 0), searchable: false },
  { key: 'totalCost', label: t('construction.totalCost'), align: 'right', nowrap: true, value: (p) => Number(p.totalCost ?? 0), searchable: false },
  { key: 'phases', label: t('construction.phases'), align: 'right', value: (p) => Number(p.completedPhases || 0), searchable: false },
  { key: 'completion', label: t('construction.completion'), align: 'right', value: (p) => Number(p.overallCompletionPercentage || 0), searchable: false },
  { key: 'location', label: t('construction.location'), value: (p) => [p.locationCity, p.locationCountry].filter(Boolean).join(', ') },
  { key: 'startDate', label: t('construction.startDate'), nowrap: true, value: (p) => p.startDate || '', searchable: false },
  { key: 'plannedEndDate', label: t('construction.plannedEnd'), nowrap: true, value: (p) => p.plannedEndDate || '', searchable: false },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])

const open = (project) => router.push(`/workspace/construction/projects/${project.id}`)

const projectForm = ref({
  name: '',
  description: '',
  type: '',
  currency: 'ETB',
  budget: null,
  startDate: '',
  plannedEndDate: '',
  locationAddress: '',
  locationCity: '',
  locationCountry: ''
})

const loadProjects = async () => {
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

    const response = await api.get('/construction-projects', { params })
    projects.value = response.data.content || response.data || []
    totalPages.value = response.data.totalPages || 1
    total.value = response.data.totalElements ?? null
  } catch (err) {
    console.error('Failed to load projects:', err)
    error.value = err.response?.data?.message || t('construction.failedToLoadProjects')
  } finally {
    loading.value = false
  }
}

const createProject = async () => {
  submitting.value = true
  createError.value = ''
  try {
    // The server files the project under the signed-in user's company and requires its id.
    await api.post('/construction-projects', { ...projectForm.value, realEstateCompanyId: authStore.user?.organizationId })
    showCreateModal.value = false
    resetForm()
    loadProjects()
  } catch (err) {
    createError.value = err?.response?.data?.message || t('construction.failedToCreateProject')
  } finally {
    submitting.value = false
  }
}

const resetForm = () => {
  projectForm.value = {
    name: '',
    description: '',
    type: '',
    currency: 'ETB',
    budget: null,
    startDate: '',
    plannedEndDate: '',
    locationAddress: '',
    locationCity: '',
    locationCountry: ''
  }
}

const applyFilters = () => {
  currentPage.value = 0
  loadProjects()
}

const clearFilters = () => {
  filters.value = { status: '' }
  applyFilters()
}

const changePage = (page) => {
  currentPage.value = page
  loadProjects()
}

const formatPrice = (price, currency = 'ETB') => {
  return formatCurrencyPrice(price, currency || 'ETB')
}

const formatDate = (dateString) => {
  if (!dateString) return ''
  return new Date(dateString).toLocaleDateString()
}

const getStatusColor = (status) => {
  const colors = {
    PLANNING: 'bg-gray-100 text-gray-800',
    IN_PROGRESS: 'bg-blue-100 text-blue-800',
    ON_HOLD: 'bg-amber-100 text-amber-800',
    COMPLETED: 'bg-green-100 text-green-800',
    CANCELLED: 'bg-red-100 text-red-800'
  }
  return colors[status] || 'bg-gray-100 text-gray-800'
}

const getStatusLabel = (status) => {
  const labels = {
    PLANNING: t('construction.planning'),
    IN_PROGRESS: t('construction.inProgress'),
    ON_HOLD: t('construction.onHold'),
    COMPLETED: t('construction.completed'),
    CANCELLED: t('construction.cancelled')
  }
  return labels[status] || status
}

const getTypeLabel = (type) => {
  const labels = {
    NEW_CONSTRUCTION: t('construction.newConstruction'),
    RENOVATION: t('construction.renovation'),
    EXPANSION: t('construction.expansion'),
    REPAIR: t('construction.repair'),
    MAINTENANCE: t('construction.maintenance')
  }
  return labels[type] || type
}

onMounted(() => {
  loadProjects()
})
</script>
