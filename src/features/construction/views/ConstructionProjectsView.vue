<template>
  <WorkspaceLayout active="projects">
    <div class="mb-8 flex items-center justify-between">
      <div>
        <h1 class="text-3xl font-bold text-gray-900">{{ $t('construction.projects') }}</h1>
        <p class="mt-2 text-sm text-gray-600">{{ $t('construction.manageProjects') }}</p>
      </div>
      <button
        v-if="authStore.hasRole('REALTOR') && !readOnly"
        @click="showCreateModal = true"
        class="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-medium"
      >
        + {{ $t('construction.createProject') }}
      </button>
    </div>

    <!-- The shared table. The server searches, filters, sorts and pages the whole list; status and
         type are the table's own filters, with the choices the server names. -->
    <DataTable
      tone="plain"
      v-bind="table"
      :columns="columns"
      :empty-text="$t('construction.noProjects')"
      :row-test-id="(p) => `project-${p.id}`"
      min-width="1100px"
      clickable
      @row-click="open"
      @query="loadTable"
    >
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
import { useServerTable } from '@/shared/api/serverTable'
import { tr } from '@/i18n/autoText'
import { pendingJoinRequest } from '@/features/workspace/pendingMembership'

// Waiting for the company admin's approval: shown, nothing can be changed.
const readOnly = computed(() => !!pendingJoinRequest.value)

const router = useRouter()
const { t } = useI18n()
const authStore = useAuthStore()

const submitting = ref(false)
const showCreateModal = ref(false)
const createError = ref('')
watch(showCreateModal, (open) => { if (open) createError.value = '' })

const TYPES = ['NEW_CONSTRUCTION', 'RENOVATION', 'EXPANSION', 'REPAIR', 'MAINTENANCE']

const columns = computed(() => [
  { key: 'name', label: t('construction.projectName') },
  { key: 'status', label: t('construction.status'), filter: 'select', value: (p) => getStatusLabel(p.status) },
  { key: 'type', label: t('construction.type'), filter: 'select', value: (p) => getTypeLabel(p.type) },
  { key: 'budget', label: t('construction.budget'), align: 'right', nowrap: true, value: (p) => Number(p.budget ?? 0) },
  { key: 'totalCost', label: t('construction.totalCost'), align: 'right', nowrap: true, value: (p) => Number(p.totalCost ?? 0) },
  { key: 'phases', label: t('construction.phases'), align: 'right', value: (p) => Number(p.completedPhases || 0) },
  { key: 'completion', label: t('construction.completion'), align: 'right', value: (p) => Number(p.overallCompletionPercentage || 0) },
  { key: 'location', serverKey: 'locationCity', label: t('construction.location'), value: (p) => [p.locationCity, p.locationCountry].filter(Boolean).join(', ') },
  { key: 'startDate', label: t('construction.startDate'), nowrap: true },
  { key: 'plannedEndDate', label: t('construction.plannedEnd'), nowrap: true },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])

// The server searches, filters, sorts and pages this list.
const { table, load: loadTable } = useServerTable(async (params) => (await api.get('/construction-projects', { params })).data, {
  sort: { key: 'createdAt', dir: 'desc' },
  failed: t('construction.failedToLoadProjects')
})
const loadProjects = () => loadTable()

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
