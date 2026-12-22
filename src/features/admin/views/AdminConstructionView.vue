<template>
  <AdminLayout>
    <div class="space-y-6">
      <div>
        <h1 class="text-2xl sm:text-3xl font-bold text-admin-fg">Construction Management</h1>
        <p class="mt-2 text-sm text-admin-subtle">{{ $t('admin.manageConstruction') }}</p>
      </div>

      <!-- The shared table (shared/components/DataTable.vue): search, sort and the status filter
           are its own, on the page that is loaded; the server pages the list. -->
      <DataTable
        :columns="columns"
        :rows="projects"
        :loading="loading"
        :error="loadError"
        :empty-text="tr('No construction projects yet. Companies add theirs in their workspace.')"
        :page="page"
        :total-pages="totalPages"
        :total="total"
        :row-test-id="(row) => `construction-row-${row.id}`"
        min-width="56rem"
        @page="loadProjects"
      >
        <template #cell-name="{ row }">
          <div class="text-sm font-medium text-admin-fg">{{ row.name }}</div>
          <div class="text-sm text-admin-subtle">{{ row.description }}</div>
        </template>
        <template #cell-realEstateCompanyName="{ row }"><span class="text-admin-fg">{{ row.realEstateCompanyName || '—' }}</span></template>
        <template #cell-status="{ row }">
          <span :class="['px-2 py-1 text-xs font-medium rounded', getStatusClass(row.status)]">{{ statusLabel(row.status) }}</span>
        </template>
        <template #cell-progress="{ row }">
          <div class="w-full bg-admin-field/20 rounded-full h-2">
            <div :class="['h-2 rounded-full', getProgressColor(progressOf(row))]" :style="{ width: `${progressOf(row)}%` }"></div>
          </div>
          <span class="text-xs text-admin-subtle mt-1">{{ progressOf(row) }}%</span>
        </template>
        <template #cell-budget="{ row }"><span class="text-admin-fg">{{ budgetOf(row) }}</span></template>
        <template #cell-actions="{ row }">
          <div class="flex items-center justify-end gap-3 font-medium">
            <button type="button" class="text-admin-fg hover:text-primary-400 transition-colors" @click="viewing = row">View</button>
            <button type="button" class="text-blue-300 hover:text-primary-400 transition-colors" :data-testid="`construction-edit-${row.id}`" @click="openEdit(row)">Edit</button>
            <button type="button" class="text-admin-danger hover:text-primary-400 transition-colors" :data-testid="`construction-delete-${row.id}`" @click="remove(row)">Delete</button>
          </div>
        </template>
      </DataTable>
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
import { computed, onMounted, ref } from 'vue'
import DataTable from '@/shared/components/DataTable.vue'
import { tr, trf } from '@/i18n/autoText'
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

// `value` is what a column is searched, sorted and filtered by when that is not the field itself.
const columns = computed(() => [
  { key: 'name', label: tr('Project'), value: (r) => `${r.name || ''} ${r.description || ''}`.trim() },
  { key: 'realEstateCompanyName', label: tr('Company') },
  { key: 'status', label: tr('Status'), value: (r) => statusLabel(r.status), filter: 'select' },
  { key: 'progress', label: tr('Progress'), value: progressOf, searchable: false },
  { key: 'budget', label: tr('Budget'), value: (r) => (r.budget != null ? Number(r.budget) : null), searchable: false },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])

const page = ref(0)
const totalPages = ref(0)
const total = ref(null)

// The server pages this list; the table asks for a page and this loads it.
async function loadProjects(toPage = page.value) {
  loading.value = true
  loadError.value = ''
  try {
    const data = await adminApi.getConstructionProjects({}, { page: typeof toPage === 'number' ? toPage : 0, size: 100 })
    const paged = data && 'content' in data
    // The last project of the last page was deleted: show the page before it.
    if (paged && !data.content.length && (data.number ?? 0) > 0) return await loadProjects(data.number - 1)
    projects.value = paged ? data.content : data || []
    page.value = paged ? data.number ?? 0 : 0
    totalPages.value = paged ? data.totalPages ?? 0 : 0
    total.value = paged ? data.totalElements ?? null : null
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
  if (!(await confirmDialog(trf('Delete the construction project "{{name}}"? Its phases are deleted with it.', { name: p.name })))) return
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

onMounted(() => loadProjects(0))
</script>
