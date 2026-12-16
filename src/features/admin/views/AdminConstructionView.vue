<template>
  <AdminLayout>
    <div class="space-y-6">
      <div>
        <h1 class="text-2xl sm:text-3xl font-bold text-admin-fg">Construction Management</h1>
        <p class="mt-2 text-sm text-admin-subtle">{{ $t('admin.manageConstruction') }}</p>
      </div>

      <div class="bg-admin-surface border border-admin-line/10 rounded-lg overflow-hidden">
        <div v-if="loading" class="text-center py-12">
          <div class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-admin-line/15"></div>
        </div>
        <p v-else-if="loadError" class="px-6 py-10 text-center text-sm text-admin-danger" role="alert" data-testid="construction-load-error">{{ loadError }}</p>
        <p v-else-if="!projects.length" class="px-6 py-10 text-center text-sm text-admin-subtle" data-testid="construction-empty">No construction projects yet. Companies add theirs in their workspace.</p>
        <div v-else class="overflow-x-auto">
          <table class="w-full min-w-[56rem] divide-y divide-admin-line/10 rtable">
            <thead class="bg-admin-raised">
              <tr>
                <th class="px-6 py-3 text-left text-xs font-medium text-admin-subtle uppercase">Project</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-admin-subtle uppercase">Company</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-admin-subtle uppercase">Status</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-admin-subtle uppercase">Progress</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-admin-subtle uppercase">Budget</th>
                <th class="px-6 py-3 text-right text-xs font-medium text-admin-subtle uppercase">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-admin-line/10">
              <tr v-for="project in projects" :key="project.id" class="hover:bg-admin-nav/10 transition-colors" :data-testid="`construction-row-${project.id}`">
                <td class="px-6 py-4">
                  <div class="text-sm font-medium text-admin-fg">{{ project.name }}</div>
                  <div class="text-sm text-admin-subtle">{{ project.description }}</div>
                </td>
                <td class="px-6 py-4 text-sm text-admin-fg">{{ project.realEstateCompanyName || '—' }}</td>
                <td class="px-6 py-4">
                  <span :class="['px-2 py-1 text-xs font-medium rounded', getStatusClass(project.status)]">{{ statusLabel(project.status) }}</span>
                </td>
                <td class="px-6 py-4">
                  <div class="w-full bg-admin-field/20 rounded-full h-2">
                    <div :class="['h-2 rounded-full', getProgressColor(progressOf(project))]" :style="{ width: `${progressOf(project)}%` }"></div>
                  </div>
                  <span class="text-xs text-admin-subtle mt-1">{{ progressOf(project) }}%</span>
                </td>
                <td class="px-6 py-4 text-sm text-admin-fg">{{ budgetOf(project) }}</td>
                <td class="px-6 py-4 text-right text-sm font-medium">
                  <div class="flex items-center justify-end gap-3">
                    <button type="button" class="text-admin-fg hover:text-primary-400 transition-colors" @click="viewing = project">View</button>
                    <button type="button" class="text-blue-300 hover:text-primary-400 transition-colors" :data-testid="`construction-edit-${project.id}`" @click="openEdit(project)">Edit</button>
                    <button type="button" class="text-admin-danger hover:text-primary-400 transition-colors" :data-testid="`construction-delete-${project.id}`" @click="remove(project)">Delete</button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- View -->
    <PopUp v-if="viewing" tone="admin" size="lg" title="Construction project" testid="construction-view" @close="viewing = null">
      <dl class="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
        <div><dt class="text-admin-subtle">Name</dt><dd class="mt-1 text-admin-fg">{{ viewing.name }}</dd></div>
        <div><dt class="text-admin-subtle">Company</dt><dd class="mt-1 text-admin-fg">{{ viewing.realEstateCompanyName || '—' }}</dd></div>
        <div><dt class="text-admin-subtle">Status</dt><dd class="mt-1"><span :class="['px-2 py-1 text-xs font-medium rounded', getStatusClass(viewing.status)]">{{ statusLabel(viewing.status) }}</span></dd></div>
        <div><dt class="text-admin-subtle">Type</dt><dd class="mt-1 text-admin-fg">{{ typeLabel(viewing.type) }}</dd></div>
        <div><dt class="text-admin-subtle">Progress</dt><dd class="mt-1 text-admin-fg">{{ progressOf(viewing) }}%</dd></div>
        <div><dt class="text-admin-subtle">Budget</dt><dd class="mt-1 text-admin-fg">{{ budgetOf(viewing) }}</dd></div>
        <div><dt class="text-admin-subtle">Start</dt><dd class="mt-1 text-admin-fg">{{ viewing.startDate || '—' }}</dd></div>
        <div><dt class="text-admin-subtle">Planned end</dt><dd class="mt-1 text-admin-fg">{{ viewing.plannedEndDate || '—' }}</dd></div>
        <div class="sm:col-span-2"><dt class="text-admin-subtle">Location</dt><dd class="mt-1 text-admin-fg">{{ [viewing.locationAddress, viewing.locationCity].filter(Boolean).join(', ') || '—' }}</dd></div>
        <div class="sm:col-span-2"><dt class="text-admin-subtle">Description</dt><dd class="mt-1 whitespace-pre-line text-admin-fg">{{ viewing.description || '—' }}</dd></div>
      </dl>
      <div class="mt-6 flex justify-end gap-2">
        <button type="button" class="px-4 py-2 border border-admin-line/20 rounded-md text-admin-fg hover:bg-admin-nav/20" @click="openEdit(viewing); viewing = null">Edit</button>
        <button type="button" class="px-4 py-2 bg-admin-accent text-admin-accent-fg rounded-md hover:bg-admin-accent-hover" @click="viewing = null">Close</button>
      </div>
    </PopUp>

    <!-- Edit -->
    <PopUp v-if="editing" tone="admin" size="lg" title="Edit construction project" :closeable="!saving" testid="construction-edit" @close="editing = null">
      <form class="space-y-4" @submit.prevent="save">
        <div>
          <label for="cp-name" class="block text-sm font-medium text-admin-subtle">Name *</label>
          <input id="cp-name" v-model.trim="form.name" required class="mt-1 block w-full rounded-md border border-admin-line/20 bg-admin-field/5 px-3 py-2 text-admin-fg" />
        </div>
        <div>
          <label for="cp-description" class="block text-sm font-medium text-admin-subtle">Description</label>
          <textarea id="cp-description" v-model="form.description" rows="3" class="mt-1 block w-full rounded-md border border-admin-line/20 bg-admin-field/5 px-3 py-2 text-admin-fg"></textarea>
        </div>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label for="cp-status" class="block text-sm font-medium text-admin-subtle">Status</label>
            <select id="cp-status" v-model="form.status" class="mt-1 block w-full rounded-md border border-admin-line/20 bg-admin-field/5 px-3 py-2 text-admin-fg">
              <option v-for="(label, value) in STATUS" :key="value" :value="value">{{ label }}</option>
            </select>
          </div>
          <div>
            <label for="cp-type" class="block text-sm font-medium text-admin-subtle">Type *</label>
            <select id="cp-type" v-model="form.type" required class="mt-1 block w-full rounded-md border border-admin-line/20 bg-admin-field/5 px-3 py-2 text-admin-fg">
              <option v-for="(label, value) in TYPE" :key="value" :value="value">{{ label }}</option>
            </select>
          </div>
          <div>
            <label for="cp-budget" class="block text-sm font-medium text-admin-subtle">Budget</label>
            <input id="cp-budget" v-model.number="form.budget" type="number" min="0" step="any" class="mt-1 block w-full rounded-md border border-admin-line/20 bg-admin-field/5 px-3 py-2 text-admin-fg" />
          </div>
          <div>
            <label for="cp-currency" class="block text-sm font-medium text-admin-subtle">Currency *</label>
            <select id="cp-currency" v-model="form.currency" required class="mt-1 block w-full rounded-md border border-admin-line/20 bg-admin-field/5 px-3 py-2 text-admin-fg">
              <option value="ETB">ETB</option>
              <option value="USD">USD</option>
            </select>
          </div>
          <div>
            <label for="cp-start" class="block text-sm font-medium text-admin-subtle">Start</label>
            <input id="cp-start" v-model="form.startDate" type="date" class="mt-1 block w-full rounded-md border border-admin-line/20 bg-admin-field/5 px-3 py-2 text-admin-fg" />
          </div>
          <div>
            <label for="cp-end" class="block text-sm font-medium text-admin-subtle">Planned end</label>
            <input id="cp-end" v-model="form.plannedEndDate" type="date" class="mt-1 block w-full rounded-md border border-admin-line/20 bg-admin-field/5 px-3 py-2 text-admin-fg" />
          </div>
          <div>
            <label for="cp-address" class="block text-sm font-medium text-admin-subtle">Address</label>
            <input id="cp-address" v-model.trim="form.locationAddress" class="mt-1 block w-full rounded-md border border-admin-line/20 bg-admin-field/5 px-3 py-2 text-admin-fg" />
          </div>
          <div>
            <label for="cp-city" class="block text-sm font-medium text-admin-subtle">City</label>
            <input id="cp-city" v-model.trim="form.locationCity" class="mt-1 block w-full rounded-md border border-admin-line/20 bg-admin-field/5 px-3 py-2 text-admin-fg" />
          </div>
        </div>
        <p v-if="saveError" class="text-sm text-admin-danger" role="alert" data-testid="construction-save-error">{{ saveError }}</p>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" class="px-4 py-2 border border-admin-line/20 rounded-md text-admin-fg hover:bg-admin-nav/20" :disabled="saving" @click="editing = null">Cancel</button>
          <button type="submit" class="px-4 py-2 bg-admin-accent text-admin-accent-fg rounded-md hover:bg-admin-accent-hover disabled:opacity-50" :disabled="saving" data-testid="construction-save">
            <span v-if="saving">Saving…</span>
            <span v-else>Save</span>
          </button>
        </div>
      </form>
    </PopUp>
  </AdminLayout>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import AdminLayout from '../components/AdminLayout.vue'
import PopUp from '@/shared/components/PopUp.vue'
import api from '@/shared/api/client'
import { adminApi } from '../api/admin.api'
import { formatPrice } from '@/shared/utils'
import { confirmDialog, notify } from '@/shared/dialogs'

/**
 * Every company's construction projects, for platform admins and super admins: view, edit (the
 * details and the status) and delete, each in a pop-up. A failure shows inside the pop-up it
 * happened in, or on the page when the list cannot be read.
 */
const STATUS = { PLANNING: 'Planning', IN_PROGRESS: 'In progress', ON_HOLD: 'On hold', COMPLETED: 'Completed', CANCELLED: 'Cancelled' }
const TYPE = { NEW_CONSTRUCTION: 'New construction', RENOVATION: 'Renovation', EXPANSION: 'Expansion', REPAIR: 'Repair', MAINTENANCE: 'Maintenance' }

const loading = ref(false)
const loadError = ref('')
const projects = ref([])
const viewing = ref(null)
const editing = ref(null)
const form = ref({})
const saving = ref(false)
const saveError = ref('')

const statusLabel = (s) => STATUS[s] || s || '—'
const typeLabel = (t) => TYPE[t] || t || '—'
const progressOf = (p) => Number(p?.overallCompletionPercentage) || 0
const budgetOf = (p) => (p?.budget != null ? formatPrice(p.budget, p.currency || 'ETB') : '—')

async function loadProjects() {
  loading.value = true
  loadError.value = ''
  try {
    const data = await adminApi.getConstructionProjects({}, { size: 100 })
    projects.value = data && 'content' in data ? data.content : data || []
  } catch (err) {
    projects.value = []
    loadError.value = err?.response?.data?.message || 'Could not load the construction projects. Try again.'
  } finally {
    loading.value = false
  }
}

function openEdit(p) {
  saveError.value = ''
  editing.value = p
  form.value = {
    name: p.name || '',
    description: p.description || '',
    status: p.status || 'PLANNING',
    type: p.type || 'NEW_CONSTRUCTION',
    budget: p.budget ?? null,
    currency: p.currency || 'ETB',
    startDate: p.startDate || '',
    plannedEndDate: p.plannedEndDate || '',
    locationAddress: p.locationAddress || '',
    locationCity: p.locationCity || ''
  }
}

async function save() {
  const p = editing.value
  if (!p) return
  saving.value = true
  saveError.value = ''
  try {
    const f = form.value
    // The project keeps its company, building, property, manager and country.
    await api.put(`/construction-projects/${p.id}`, {
      name: f.name,
      description: f.description || null,
      realEstateCompanyId: p.realEstateCompanyId,
      propertyId: p.propertyId || null,
      buildingId: p.buildingId || null,
      projectManagerId: p.projectManagerId || null,
      type: f.type,
      currency: f.currency,
      budget: f.budget === '' || f.budget == null ? null : f.budget,
      startDate: f.startDate || null,
      plannedEndDate: f.plannedEndDate || null,
      locationAddress: f.locationAddress || null,
      locationCity: f.locationCity || null,
      locationState: p.locationState || null,
      locationCountry: p.locationCountry || null
    })
    if (f.status !== p.status) {
      await api.put(`/construction-projects/${p.id}/status`, null, { params: { status: f.status } })
    }
    editing.value = null
    await loadProjects()
  } catch (err) {
    saveError.value = err?.response?.data?.message || 'The project could not be saved. Try again.'
  } finally {
    saving.value = false
  }
}

async function remove(p) {
  if (!(await confirmDialog(`Delete the construction project "${p.name}"? Its phases are deleted with it.`))) return
  try {
    await api.delete(`/construction-projects/${p.id}`)
    await loadProjects()
  } catch (err) {
    notify(err?.response?.data?.message || 'The project could not be deleted. Try again.')
  }
}

const getStatusClass = (status) => {
  const classes = {
    PLANNING: 'bg-gray-500/30 text-admin-muted',
    IN_PROGRESS: 'bg-blue-500/30 text-blue-200',
    ON_HOLD: 'bg-admin-nav/30 text-admin-fg',
    COMPLETED: 'bg-green-500/30 text-admin-ok',
    CANCELLED: 'bg-red-500/30 text-admin-danger'
  }
  return classes[status] || 'bg-gray-500/30 text-admin-muted'
}

const getProgressColor = (progress) => {
  if (progress < 30) return 'bg-red-500'
  if (progress < 70) return 'bg-violet-950'
  return 'bg-green-500'
}

onMounted(loadProjects)
</script>
