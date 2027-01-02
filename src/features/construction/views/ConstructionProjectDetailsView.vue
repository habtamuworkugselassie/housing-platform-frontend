<template>
  <WorkspaceLayout active="projects">
    <div v-if="loading" class="text-center py-12">
      <div class="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      <p class="mt-4 text-gray-600">{{ $t('common.loading') }}</p>
    </div>

    <div v-else-if="project" class="space-y-6">
      <!-- Header -->
      <div class="flex items-start justify-between">
        <div>
          <button
            @click="$router.back()"
            class="mb-4 text-sm text-gray-600 hover:text-gray-900"
          >
            ← {{ $t('common.back') }}
          </button>
          <div class="flex items-center gap-3 mb-2">
            <h1 class="text-3xl font-bold text-gray-900">{{ project.name }}</h1>
            <span :class="getStatusColor(project.status)" class="px-3 py-1 text-sm font-medium rounded">
              {{ getStatusLabel(project.status) }}
            </span>
          </div>
          <p v-if="project.description" class="text-gray-600">{{ project.description }}</p>
        </div>
        <div class="flex gap-2">
          <button
            v-if="authStore.hasRole('REALTOR') && !readOnly"
            @click="showPhaseModal = true"
            class="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
          >
            + {{ $t('construction.addPhase') }}
          </button>
          <button
            v-if="authStore.hasRole('REALTOR') && !readOnly"
            @click="updateProjectStatus"
            class="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            {{ $t('construction.updateStatus') }}
          </button>
        </div>
      </div>

      <!-- Project Stats -->
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div class="bg-white p-4 rounded-lg shadow">
          <label class="text-xs font-medium text-gray-500">{{ $t('construction.budget') }}</label>
          <p class="text-xl font-bold text-gray-900 mt-1">
            {{ formatPrice(project.budget, project.currency || 'ETB') }}
          </p>
        </div>
        <div class="bg-white p-4 rounded-lg shadow">
          <label class="text-xs font-medium text-gray-500">{{ $t('construction.totalCost') }}</label>
          <p class="text-xl font-bold text-gray-900 mt-1">
            {{ formatPrice(project.totalCost, project.currency || 'ETB') }}
          </p>
        </div>
        <div class="bg-white p-4 rounded-lg shadow">
          <label class="text-xs font-medium text-gray-500">{{ $t('construction.completion') }}</label>
          <p class="text-xl font-bold text-gray-900 mt-1">
            {{ project.overallCompletionPercentage || 0 }}%
          </p>
          <div class="mt-2 bg-gray-200 rounded-full h-2">
            <div
              class="bg-primary-600 h-2 rounded-full transition-all"
              :style="{ width: (project.overallCompletionPercentage || 0) + '%' }"
            ></div>
          </div>
        </div>
        <div class="bg-white p-4 rounded-lg shadow">
          <label class="text-xs font-medium text-gray-500">{{ $t('construction.phases') }}</label>
          <p class="text-xl font-bold text-gray-900 mt-1">
            {{ project.completedPhases || 0 }}/{{ project.totalPhases || 0 }}
          </p>
        </div>
      </div>

      <!-- The project's parts, one at a time; the tab is in the address so a link can open it. -->
      <nav class="flex flex-wrap gap-1 border-b border-gray-200" aria-label="Project" data-testid="project-tabs">
        <button
          v-for="t in tabs"
          :key="t.key"
          type="button"
          class="-mb-px rounded-t-lg border-b-2 px-3 py-2 text-sm font-medium"
          :class="tab === t.key ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500 hover:text-gray-800'"
          :aria-current="tab === t.key ? 'page' : undefined"
          :data-testid="`tab-${t.key}`"
          @click="openTab(t.key)"
        >
          {{ t.label }}
        </button>
      </nav>

      <template v-if="tab === 'overview'">
        <!-- Project Info -->
        <div class="bg-white rounded-lg shadow p-6">
          <h3 class="text-lg font-semibold text-gray-900 mb-4">{{ $t('construction.projectDetails') }}</h3>
          <dl class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <dt class="text-sm font-medium text-gray-500">{{ $t('construction.type') }}</dt>
              <dd class="text-sm text-gray-900 mt-1">{{ getTypeLabel(project.type) }}</dd>
            </div>
            <div>
              <dt class="text-sm font-medium text-gray-500">{{ $t('construction.currency') }}</dt>
              <dd class="text-sm text-gray-900 mt-1">{{ project.currency || 'ETB' }}</dd>
            </div>
            <div v-if="project.startDate">
              <dt class="text-sm font-medium text-gray-500">{{ $t('construction.startDate') }}</dt>
              <dd class="text-sm text-gray-900 mt-1">{{ formatDate(project.startDate) }}</dd>
            </div>
            <div v-if="project.plannedEndDate">
              <dt class="text-sm font-medium text-gray-500">{{ $t('construction.plannedEndDate') }}</dt>
              <dd class="text-sm text-gray-900 mt-1">{{ formatDate(project.plannedEndDate) }}</dd>
            </div>
            <div v-if="project.locationAddress">
              <dt class="text-sm font-medium text-gray-500">{{ $t('construction.location') }}</dt>
              <dd class="text-sm text-gray-900 mt-1">
                {{ project.locationAddress }}{{ project.locationCity ? ', ' + project.locationCity : '' }}{{ project.locationCountry ? ', ' + project.locationCountry : '' }}
              </dd>
            </div>
          </dl>
        </div>

        <!-- Phases -->
        <div class="bg-white rounded-lg shadow p-6">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-lg font-semibold text-gray-900">{{ $t('construction.phases') }}</h3>
            <button
              v-if="authStore.hasRole('REALTOR') && !readOnly"
              @click="showPhaseModal = true"
              class="text-sm text-primary-600 hover:text-primary-700"
            >
              + {{ $t('construction.addPhase') }}
            </button>
          </div>

          <!-- The shared table; a phase's description opens under its row. -->
          <DataTable tone="plain" :columns="phaseColumns" :rows="phases" :searchable="false" :empty-text="$t('construction.noPhases')" :row-test-id="(p) => `phase-${p.id}`" min-width="860px">
            <template #cell-sequence="{ row: phase }"><span class="font-medium text-gray-500">#{{ phase.sequence }}</span></template>
            <template #cell-name="{ row: phase }"><span class="font-semibold text-gray-900">{{ phase.name }}</span></template>
            <template #cell-status="{ row: phase }">
              <span :class="getPhaseStatusColor(phase.status)" class="px-2 py-1 text-xs font-medium rounded">{{ getPhaseStatusLabel(phase.status) }}</span>
            </template>
            <template #cell-completion="{ row: phase }">
              <div class="min-w-[6rem]">
                <div class="bg-gray-200 rounded-full h-2">
                  <div class="bg-primary-600 h-2 rounded-full transition-all" :style="{ width: (phase.completionPercentage || 0) + '%' }"></div>
                </div>
                <p class="text-xs text-gray-600 mt-1">{{ phase.completionPercentage || 0 }}%</p>
              </div>
            </template>
            <template #cell-budget="{ row: phase }"><span class="font-semibold text-gray-900">{{ formatPrice(phase.budget, project.currency || 'ETB') }}</span></template>
            <template #cell-actualCost="{ row: phase }"><span class="font-semibold text-gray-900">{{ formatPrice(phase.actualCost, project.currency || 'ETB') }}</span></template>
            <template #cell-startDate="{ row: phase }"><span v-if="phase.startDate">{{ formatDate(phase.startDate) }}</span><span v-else>—</span></template>
            <template #cell-plannedEndDate="{ row: phase }"><span v-if="phase.plannedEndDate">{{ formatDate(phase.plannedEndDate) }}</span><span v-else>—</span></template>
            <template #cell-actions="{ row: phase }">
              <div v-if="!readOnly" class="flex flex-wrap justify-end gap-2">
                <button type="button" class="px-3 py-1 text-sm text-primary-600 hover:text-primary-700" @click="editPhase(phase)">{{ $t('common.edit') }}</button>
                <!-- A phase with tasks takes its % from them: the server would overwrite a typed one. -->
                <button v-if="!phase.progressFromTasks" type="button" class="px-3 py-1 text-sm text-blue-600 hover:text-blue-700" @click="updatePhaseCompletion(phase)">{{ $t('construction.updateCompletion') }}</button>
                <span v-else class="px-3 py-1 text-xs text-gray-500" :data-testid="`phase-progress-tasks-${phase.id}`">Progress follows its tasks</span>
              </div>
            </template>
            <template #expanded="{ row: phase }">
              <p v-if="phase.description" class="text-sm text-gray-600">{{ phase.description }}</p>
              <p v-else class="text-sm text-gray-500">—</p>
            </template>
          </DataTable>
        </div>

        <!-- Bill of quantities -->
        <div class="bg-white rounded-lg shadow p-6">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-lg font-semibold text-gray-900">{{ $t('boq.title') }}</h3>
            <router-link
              :to="`/workspace/construction/projects/${project.id}/boq`"
              class="text-sm text-primary-600 hover:text-primary-700"
              data-testid="boq-link"
            >
              {{ $t('common.viewAll') }} →
            </router-link>
          </div>
          <p class="text-sm text-gray-500">{{ $t('boq.projectCardHint') }}</p>
        </div>

        <!-- Material Orders -->
        <div class="bg-white rounded-lg shadow p-6">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-lg font-semibold text-gray-900">{{ $t('construction.materialOrders') }}</h3>
            <router-link
              :to="`/workspace/construction/projects/${project.id}/orders`"
              class="text-sm text-primary-600 hover:text-primary-700"
            >
              {{ $t('common.viewAll') }} →
            </router-link>
          </div>
          <p class="text-sm text-gray-500">{{ $t('construction.viewOrdersInOrdersPage') }}</p>
        </div>

        <!-- Material Usage -->
        <div class="bg-white rounded-lg shadow p-6">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-lg font-semibold text-gray-900">{{ $t('construction.materialUsage') }}</h3>
            <router-link
              :to="`/workspace/construction/usage`"
              class="text-sm text-primary-600 hover:text-primary-700"
            >
              {{ $t('common.viewAll') }} →
            </router-link>
          </div>
          <p class="text-sm text-gray-500">{{ $t('construction.viewUsageInUsagePage') }}</p>
        </div>
      </template>

      <!-- A task changed moves its phase's progress, so the phases are read again; a change order
           decided moves the budget beside it. -->
      <p v-if="choicesError" class="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800" role="alert" data-testid="choices-error">{{ choicesError }}</p>
      <template v-if="choices">
        <ProjectTasksPanel v-if="tab === 'tasks'" :project-id="project.id" :phases="phases" :choices="choices" :read-only="readOnly" @changed="loadProject({ quiet: true })" />
        <ProjectSchedulePanel v-if="tab === 'schedule'" :project-id="project.id" :phases="phases" />
        <template v-if="tab === 'budget'">
          <ProjectBudgetPanel ref="budgetPanel" :project-id="project.id" />
          <ProjectChangeOrdersPanel :project-id="project.id" :phases="phases" :choices="choices" :currency="project.currency" :read-only="readOnly" @changed="budgetPanel?.load()" />
        </template>
        <ProjectDailyLogPanel v-if="tab === 'log'" :project-id="project.id" :choices="choices" :read-only="readOnly" />
        <ProjectMilestonesPanel v-if="tab === 'milestones'" :project-id="project.id" :phases="phases" :choices="choices" :read-only="readOnly" />
        <ProjectIssuesPanel v-if="tab === 'issues'" :project-id="project.id" :phases="phases" :choices="choices" :read-only="readOnly" />
        <ProjectDocumentsPanel v-if="tab === 'documents'" :project-id="project.id" :phases="phases" :choices="choices" :read-only="readOnly" />
      </template>
    </div>

    <!-- Phase Modal -->
    <div
      v-if="showPhaseModal"
      class="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50"
      @click.self="showPhaseModal = false"
    >
      <div class="relative top-20 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-md bg-white">
        <div class="mt-3">
          <h3 class="text-lg font-medium text-gray-900 mb-4">
            {{ editingPhase ? $t('construction.editPhase') : $t('construction.addPhase') }}
          </h3>
          
          <form @submit.prevent="savePhase" class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-gray-700">{{ $t('construction.phaseName') }} *</label>
              <input
                v-model="phaseForm.name"
                type="text"
                required
                class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
              />
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700">{{ $t('construction.description') }}</label>
              <textarea
                v-model="phaseForm.description"
                rows="3"
                class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
              />
            </div>

            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium text-gray-700">{{ $t('construction.phaseType') }} *</label>
                <select
                  v-model="phaseForm.type"
                  required
                  class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                >
                  <option value="">{{ $t('construction.selectPhaseType') }}</option>
                  <option value="SITE_PREPARATION">{{ $t('construction.sitePreparation') }}</option>
                  <option value="EXCAVATION">{{ $t('construction.excavation') }}</option>
                  <option value="FOUNDATION">{{ $t('construction.foundation') }}</option>
                  <option value="FRAMING">{{ $t('construction.framing') }}</option>
                  <option value="ROOFING">{{ $t('construction.roofing') }}</option>
                  <option value="ELECTRICAL">{{ $t('construction.electrical') }}</option>
                  <option value="PLUMBING">{{ $t('construction.plumbing') }}</option>
                  <option value="HVAC">{{ $t('construction.hvac') }}</option>
                  <option value="INSULATION">{{ $t('construction.insulation') }}</option>
                  <option value="DRYWALL">{{ $t('construction.drywall') }}</option>
                  <option value="PAINTING">{{ $t('construction.painting') }}</option>
                  <option value="FLOORING">{{ $t('construction.flooring') }}</option>
                  <option value="FINISHING">{{ $t('construction.finishing') }}</option>
                  <option value="LANDSCAPING">{{ $t('construction.landscaping') }}</option>
                  <option value="INSPECTION">{{ $t('construction.inspection') }}</option>
                  <option value="OTHER">{{ $t('construction.other') }}</option>
                </select>
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-700">{{ $t('construction.sequence') }} *</label>
                <input
                  v-model.number="phaseForm.sequence"
                  type="number"
                  min="1"
                  required
                  class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                />
              </div>
            </div>

            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium text-gray-700">{{ $t('construction.budget') }}</label>
                <input
                  v-model.number="phaseForm.budget"
                  type="number"
                  min="0"
                  step="0.01"
                  class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                />
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-700">{{ $t('construction.plannedEndDate') }}</label>
                <input
                  v-model="phaseForm.plannedEndDate"
                  type="date"
                  class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                />
              </div>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700">{{ $t('construction.notes') }}</label>
              <textarea
                v-model="phaseForm.notes"
                rows="2"
                class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
              />
            </div>

            <p v-if="phaseError" class="text-sm text-red-600" role="alert" data-testid="construction-phase-error">{{ phaseError }}</p>
            <div class="flex justify-end gap-3 pt-4">
              <button
                type="button"
                @click="closePhaseModal"
                class="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                {{ $t('common.cancel') }}
              </button>
              <button
                type="submit"
                :disabled="submitting"
                class="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50"
              >
                {{ submitting ? $t('common.loading') : (editingPhase ? $t('common.update') : $t('common.create')) }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>

    <!-- Update Completion Modal -->
    <div
      v-if="showCompletionModal"
      class="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50"
      @click.self="showCompletionModal = false"
    >
      <div class="relative top-20 mx-auto p-5 border w-full max-w-md shadow-lg rounded-md bg-white">
        <div class="mt-3">
          <h3 class="text-lg font-medium text-gray-900 mb-4">{{ $t('construction.updateCompletion') }}</h3>
          <form @submit.prevent="saveCompletion" class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-gray-700">{{ $t('construction.completionPercentage') }} (%)</label>
              <input
                v-model.number="completionPercentage"
                type="number"
                min="0"
                max="100"
                required
                class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
              />
              <div class="mt-2 bg-gray-200 rounded-full h-4">
                <div
                  class="bg-primary-600 h-4 rounded-full transition-all"
                  :style="{ width: (completionPercentage || 0) + '%' }"
                ></div>
              </div>
            </div>
            <p v-if="completionError" class="text-sm text-red-600" role="alert" data-testid="construction-completion-error">{{ completionError }}</p>
            <div class="flex justify-end gap-3 pt-4">
              <button
                type="button"
                @click="showCompletionModal = false"
                class="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                {{ $t('common.cancel') }}
              </button>
              <button
                type="submit"
                :disabled="submitting"
                class="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50"
              >
                {{ submitting ? $t('common.loading') : $t('common.update') }}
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
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import api from '@/shared/api/client'
import { useAuthStore } from '@/features/auth'
import { formatPrice as formatCurrencyPrice } from '@/shared/utils'
import DataTable from '@/shared/components/DataTable.vue'
import ProjectTasksPanel from '../components/ProjectTasksPanel.vue'
import ProjectMilestonesPanel from '../components/ProjectMilestonesPanel.vue'
import ProjectIssuesPanel from '../components/ProjectIssuesPanel.vue'
import ProjectDocumentsPanel from '../components/ProjectDocumentsPanel.vue'
import ProjectSchedulePanel from '../components/ProjectSchedulePanel.vue'
import ProjectBudgetPanel from '../components/ProjectBudgetPanel.vue'
import ProjectChangeOrdersPanel from '../components/ProjectChangeOrdersPanel.vue'
import ProjectDailyLogPanel from '../components/ProjectDailyLogPanel.vue'
import { projectWorkApi } from '../api/construction.api'
import { tr } from '@/i18n/autoText'
import { membershipReadOnly } from '@/features/workspace/pendingMembership'
import { formatDate } from '@/features/construction/components/projectWork'

// Waiting for the company admin's approval: shown, nothing can be changed.
const readOnly = membershipReadOnly

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const authStore = useAuthStore()

const loading = ref(false)
const submitting = ref(false)
const error = ref('')
const project = ref(null)
const phases = ref([])
const showPhaseModal = ref(false)
const showCompletionModal = ref(false)
const phaseError = ref('')
const completionError = ref('')
watch(showPhaseModal, (open) => { if (open) phaseError.value = '' })
watch(showCompletionModal, (open) => { if (open) completionError.value = '' })
const editingPhase = ref(null)
const selectedPhaseForCompletion = ref(null)
const completionPercentage = ref(0)

const phaseForm = ref({
  name: '',
  description: '',
  type: '',
  sequence: 1,
  budget: null,
  plannedEndDate: '',
  notes: ''
})

// Computed, so the names follow the reader's language when it is switched on the page.
const tabs = computed(() => [
  { key: 'overview', label: tr('Overview') },
  { key: 'tasks', label: tr('Tasks and team') },
  { key: 'schedule', label: tr('Schedule') },
  { key: 'budget', label: tr('Budget and changes') },
  { key: 'log', label: tr('Site log') },
  { key: 'milestones', label: tr('Milestones') },
  { key: 'issues', label: tr('Issues and risks') },
  { key: 'documents', label: tr('Documents') }
])
const tab = computed(() => (tabs.value.some((t) => t.key === route.query.tab) ? String(route.query.tab) : 'overview'))
const openTab = (key) => router.replace({ query: { ...route.query, tab: key === 'overview' ? undefined : key } })
const budgetPanel = ref(null)

// The statuses, types and roles the project's forms offer, from the server.
const choices = ref(null)
const choicesError = ref('')
async function loadChoices() {
  choicesError.value = ''
  try {
    choices.value = await projectWorkApi.choices(route.params.id)
  } catch {
    // The panels still show what the project holds; their lists are empty, and the reader is told.
    choices.value = {}
    choicesError.value = tr('The lists of statuses and types could not be loaded, so the forms have nothing to choose. Reload the page to try again.')
  }
}

/** `quiet`: read the phases again without the spinner, so the panel below keeps its place. */
const loadProject = async ({ quiet = false } = {}) => {
  if (!quiet) loading.value = true
  error.value = ''
  try {
    const response = await api.get(`/construction-projects/${route.params.id}`)
    project.value = response.data
    phases.value = response.data.phases || []
    // A new phase goes after the ones there are now: the blank form was numbered before this read.
    if (!showPhaseModal.value) phaseForm.value.sequence = phases.value.length + 1
  } catch (err) {
    console.error('Failed to load project:', err)
    error.value = err.response?.data?.message || t('construction.failedToLoadProject')
  } finally {
    loading.value = false
  }
}

const savePhase = async () => {
  submitting.value = true
  phaseError.value = ''
  try {
    if (editingPhase.value) {
      await api.put(`/construction-projects/${route.params.id}/phases/${editingPhase.value.id}`, phaseForm.value)
    } else {
      await api.post(`/construction-projects/${route.params.id}/phases`, phaseForm.value)
    }
    closePhaseModal()
    // The project's total cost is the sum of its phases' actual costs: have the server add
    // them up again, so the figure at the top follows the phase that was just saved. If that
    // fails the phase is still saved; the total simply stays as it was until the next save.
    await api.post(`/construction-projects/${route.params.id}/calculate-costs`).catch(() => {})
    loadProject()
  } catch (err) {
    phaseError.value = err?.response?.data?.message || t('construction.failedToSavePhase')
  } finally {
    submitting.value = false
  }
}

const editPhase = (phase) => {
  editingPhase.value = phase
  phaseForm.value = {
    name: phase.name,
    description: phase.description || '',
    type: phase.type,
    sequence: phase.sequence,
    budget: phase.budget,
    plannedEndDate: phase.plannedEndDate || '',
    notes: phase.notes || ''
  }
  showPhaseModal.value = true
}

const updatePhaseCompletion = (phase) => {
  selectedPhaseForCompletion.value = phase
  completionPercentage.value = phase.completionPercentage || 0
  showCompletionModal.value = true
}

const saveCompletion = async () => {
  submitting.value = true
  completionError.value = ''
  try {
    await api.put(
      `/construction-projects/${route.params.id}/phases/${selectedPhaseForCompletion.value.id}/completion`,
      null,
      { params: { completionPercentage: completionPercentage.value } }
    )
    showCompletionModal.value = false
    loadProject()
  } catch (err) {
    completionError.value = err?.response?.data?.message || t('construction.failedToUpdateCompletion')
  } finally {
    submitting.value = false
  }
}

const updateProjectStatus = async () => {
  const statuses = ['PLANNING', 'IN_PROGRESS', 'ON_HOLD', 'COMPLETED', 'CANCELLED']
  const currentIndex = statuses.indexOf(project.value.status)
  const nextStatus = statuses[(currentIndex + 1) % statuses.length]
  
  if (await confirmDialog(t('construction.confirmStatusChange', { status: getStatusLabel(nextStatus) }))) {
    try {
      await api.put(`/construction-projects/${route.params.id}/status`, null, {
        params: { status: nextStatus }
      })
      loadProject()
    } catch (err) {
      error.value = err.response?.data?.message || t('construction.failedToUpdateStatus')
    }
  }
}

const closePhaseModal = () => {
  showPhaseModal.value = false
  editingPhase.value = null
  phaseForm.value = {
    name: '',
    description: '',
    type: '',
    sequence: phases.value.length + 1,
    budget: null,
    plannedEndDate: '',
    notes: ''
  }
}

const formatPrice = (price, currency = 'ETB') => {
  return formatCurrencyPrice(price, currency || 'ETB')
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

const getPhaseStatusColor = (status) => {
  const colors = {
    NOT_STARTED: 'bg-gray-100 text-gray-800',
    IN_PROGRESS: 'bg-blue-100 text-blue-800',
    COMPLETED: 'bg-green-100 text-green-800',
    ON_HOLD: 'bg-amber-100 text-amber-800',
    CANCELLED: 'bg-red-100 text-red-800'
  }
  return colors[status] || 'bg-gray-100 text-gray-800'
}

const getPhaseStatusLabel = (status) => {
  const labels = {
    NOT_STARTED: t('construction.notStarted'),
    IN_PROGRESS: t('construction.inProgress'),
    COMPLETED: t('construction.completed'),
    ON_HOLD: t('construction.onHold'),
    CANCELLED: t('construction.cancelled')
  }
  return labels[status] || status
}

const getPhaseTypeLabel = (type) => {
  const labels = {
    SITE_PREPARATION: t('construction.sitePreparation'),
    EXCAVATION: t('construction.excavation'),
    FOUNDATION: t('construction.foundation'),
    FRAMING: t('construction.framing'),
    ROOFING: t('construction.roofing'),
    ELECTRICAL: t('construction.electrical'),
    PLUMBING: t('construction.plumbing'),
    HVAC: t('construction.hvac'),
    INSULATION: t('construction.insulation'),
    DRYWALL: t('construction.drywall'),
    PAINTING: t('construction.painting'),
    FLOORING: t('construction.flooring'),
    FINISHING: t('construction.finishing'),
    LANDSCAPING: t('construction.landscaping'),
    INSPECTION: t('construction.inspection'),
    OTHER: t('construction.other')
  }
  return labels[type] || type
}

// `value` is what a column is searched and sorted by when that is not the field itself. Only a
// realtor edits a phase, so only a realtor has the column of buttons.
const phaseColumns = computed(() => [
  { key: 'sequence', label: '#', sortable: true, choosable: false, width: '3rem', value: (p) => Number(p.sequence ?? 0) },
  { key: 'name', label: t('construction.phaseName') },
  { key: 'type', label: t('construction.type'), value: (p) => getPhaseTypeLabel(p.type) },
  { key: 'status', label: tr('Status'), value: (p) => getPhaseStatusLabel(p.status) },
  { key: 'completion', label: t('construction.completion'), value: (p) => Number(p.completionPercentage || 0) },
  { key: 'budget', label: t('construction.budget'), align: 'right', nowrap: true, value: (p) => Number(p.budget ?? 0) },
  { key: 'actualCost', label: t('construction.actualCost'), align: 'right', nowrap: true, value: (p) => Number(p.actualCost ?? 0) },
  { key: 'startDate', label: t('construction.startDate'), nowrap: true, value: (p) => p.startDate || '' },
  { key: 'plannedEndDate', label: t('construction.plannedEnd'), nowrap: true, value: (p) => p.plannedEndDate || '' },
  ...(authStore.hasRole('REALTOR') ? [{ key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }] : [])
])

// The page is reused when only the project in the address changes (a notification for another
// project): everything read from the address is read again.
watch(
  () => route.params.id,
  () => {
    choices.value = null
    loadProject()
    loadChoices()
  },
  { immediate: true }
)
</script>
