<template>
  <AdminLayout>
    <div class="space-y-6">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 class="text-2xl sm:text-3xl font-bold text-admin-fg">Building Management</h1>
          <p class="mt-2 text-sm text-admin-subtle">{{ $t('admin.manageBuildings') }}</p>
        </div>
        <button
          @click="showCreateModal = true"
          class="px-4 py-2 bg-admin-accent text-admin-accent-fg rounded-md hover:bg-admin-accent-hover font-medium transition-colors"
        >
          + Add Building
        </button>
      </div>

      <!-- The shared table (shared/components/DataTable.vue): the whole list is loaded, so it
           searches, sorts and pages in the browser. -->
      <DataTable
        :columns="columns"
        :rows="buildings"
        :loading="loading"
        :error="loadError"
        :empty-text="tr('No buildings.')"
        min-width="56rem"
      >
        <template #cell-name="{ row }">
          <div class="text-sm font-medium text-admin-fg">{{ row.name }}</div>
        </template>
        <template #cell-address="{ row }"><span class="text-admin-fg">{{ row.address }}</span></template>
        <template #cell-totalUnits="{ row }"><span class="text-admin-fg">{{ row.totalUnits || 0 }}</span></template>
        <template #cell-status>
          <span class="px-2 py-1 text-xs font-medium bg-green-500/30 text-admin-ok rounded">
            Active
          </span>
        </template>
        <template #cell-actions="{ row }">
          <div class="flex items-center justify-end gap-3 font-medium">
            <button
              @click="editBuilding(row)"
              class="text-admin-fg hover:text-primary-400 transition-colors"
            >
              Edit
            </button>
            <button
              @click="confirmDelete(row)"
              class="text-admin-danger hover:text-admin-danger transition-colors"
            >
              Delete
            </button>
          </div>
        </template>
      </DataTable>

      <!-- View Building Modal -->
      <div
        v-if="showViewDialog"
        class="fixed inset-0 bg-admin-nav/70 overflow-y-auto h-full w-full z-50 flex items-start justify-center pt-20 pb-8"
        @click.self="showViewDialog = false"
      >
        <div class="relative mx-auto p-5 border border-admin-line/10 w-full max-w-2xl shadow-lg rounded-md bg-admin-surface text-admin-fg">
          <div class="mt-3">
            <div class="flex items-center justify-between mb-4">
              <h3 class="text-lg font-medium text-admin-fg">Building Details</h3>
              <button
                @click="showViewDialog = false"
                class="text-admin-subtle hover:text-primary-400 transition-colors"
              >
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div v-if="viewingBuilding" class="space-y-4">
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-sm font-medium text-admin-subtle">Name</label>
                  <p class="mt-1 text-sm text-admin-fg">{{ viewingBuilding.name || 'N/A' }}</p>
                </div>
                <div>
                  <label class="block text-sm font-medium text-admin-subtle">Total Units</label>
                  <p class="mt-1 text-sm text-admin-fg">{{ viewingBuilding.totalUnits || 0 }}</p>
                </div>
                <div class="col-span-2">
                  <label class="block text-sm font-medium text-admin-subtle">Address</label>
                  <p class="mt-1 text-sm text-admin-fg">{{ viewingBuilding.address || 'N/A' }}</p>
                </div>
                <div>
                  <label class="block text-sm font-medium text-admin-subtle">City</label>
                  <p class="mt-1 text-sm text-admin-fg">{{ viewingBuilding.city || 'N/A' }}</p>
                </div>
                <div>
                  <label class="block text-sm font-medium text-admin-subtle">Country</label>
                  <p class="mt-1 text-sm text-admin-fg">{{ viewingBuilding.country || 'N/A' }}</p>
                </div>
                <div class="col-span-2">
                  <label class="block text-sm font-medium text-admin-subtle">Description</label>
                  <p class="mt-1 text-sm text-admin-fg">{{ viewingBuilding.description || 'N/A' }}</p>
                </div>
                <div>
                  <label class="block text-sm font-medium text-admin-subtle">Building ID</label>
                  <p class="mt-1 text-sm text-admin-fg">{{ viewingBuilding.id || 'N/A' }}</p>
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
      <!-- Create/Edit Building Modal -->
      <div
        v-if="showCreateModal || showEditModal"
        class="fixed inset-0 bg-admin-nav/70 overflow-y-auto h-full w-full z-50 flex items-start justify-center pt-20 pb-8"
        @click.self="closeModal"
      >
        <div class="relative mx-auto p-5 border border-admin-line/10 w-full max-w-2xl shadow-lg rounded-md bg-admin-surface text-admin-fg">
          <div class="mt-3">
            <h3 class="text-lg font-medium text-admin-fg mb-4">
              {{ showEditModal ? 'Edit Building' : 'Create Building' }}
            </h3>
            
            <form @submit.prevent="submitBuilding" class="space-y-4">
              <!-- Organization Selection -->
              <div>
                <label class="block text-sm font-medium text-admin-muted">Real Estate Company *</label>
                <select
                  v-model="buildingForm.organizationId"
                  required
                  :disabled="showEditModal"
                  class="mt-1 block w-full border border-admin-line/20 bg-admin-field/5 text-admin-fg rounded-md px-3 py-2 focus:ring-primary-400 focus:border-primary-400 disabled:opacity-50"
                >
                  <option value="" disabled>Select a company</option>
                  <option v-for="org in organizations" :key="org.id" :value="org.id">
                    {{ org.name }}
                  </option>
                </select>
                <p v-if="showEditModal" class="mt-1 text-xs text-admin-subtle">Company cannot be changed after creation.</p>
              </div>

              <div>
                <label class="block text-sm font-medium text-admin-muted">Building Name *</label>
                <input
                  v-model="buildingForm.name"
                  type="text"
                  required
                  class="mt-1 block w-full border border-admin-line/20 bg-admin-field/5 text-admin-fg rounded-md px-3 py-2 focus:ring-primary-400 focus:border-primary-400"
                />
              </div>

              <div>
                <label class="block text-sm font-medium text-admin-muted">Description</label>
                <textarea
                  v-model="buildingForm.description"
                  rows="3"
                  class="mt-1 block w-full border border-admin-line/20 bg-admin-field/5 text-admin-fg rounded-md px-3 py-2 focus:ring-primary-400 focus:border-primary-400"
                />
              </div>

              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-sm font-medium text-admin-muted">Address *</label>
                  <input
                    v-model="buildingForm.address"
                    type="text"
                    required
                    class="mt-1 block w-full border border-admin-line/20 bg-admin-field/5 text-admin-fg rounded-md px-3 py-2 focus:ring-primary-400 focus:border-primary-400"
                  />
                </div>
                <div>
                  <label class="block text-sm font-medium text-admin-muted">City *</label>
                  <input
                    v-model="buildingForm.city"
                    type="text"
                    required
                    class="mt-1 block w-full border border-admin-line/20 bg-admin-field/5 text-admin-fg rounded-md px-3 py-2 focus:ring-primary-400 focus:border-primary-400"
                  />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-sm font-medium text-admin-muted">State</label>
                  <input
                    v-model="buildingForm.state"
                    type="text"
                    class="mt-1 block w-full border border-admin-line/20 bg-admin-field/5 text-admin-fg rounded-md px-3 py-2 focus:ring-primary-400 focus:border-primary-400"
                  />
                </div>
                <div>
                  <label class="block text-sm font-medium text-admin-muted">Country *</label>
                  <input
                    v-model="buildingForm.country"
                    type="text"
                    required
                    class="mt-1 block w-full border border-admin-line/20 bg-admin-field/5 text-admin-fg rounded-md px-3 py-2 focus:ring-primary-400 focus:border-primary-400"
                  />
                </div>
              </div>

              <div class="col-span-2">
                <label class="block text-sm font-medium text-admin-muted mb-1">Location (map)</label>
                <OsmMapPicker
                  :model-value="(buildingForm.latitude != null && buildingForm.longitude != null) ? { lat: buildingForm.latitude, lng: buildingForm.longitude } : null"
                  @update:latitude="(v) => (buildingForm.latitude = v)"
                  @update:longitude="(v) => (buildingForm.longitude = v)"
                  height="220px"
                />
              </div>

              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-sm font-medium text-admin-muted">Total Floors *</label>
                  <input
                    v-model.number="buildingForm.totalFloors"
                    type="number"
                    min="1"
                    required
                    class="mt-1 block w-full border border-admin-line/20 bg-admin-field/5 text-admin-fg rounded-md px-3 py-2 focus:ring-primary-400 focus:border-primary-400"
                  />
                </div>
                <div>
                  <label class="block text-sm font-medium text-admin-muted">Total Units *</label>
                  <input
                    v-model.number="buildingForm.totalUnits"
                    type="number"
                    min="1"
                    required
                    class="mt-1 block w-full border border-admin-line/20 bg-admin-field/5 text-admin-fg rounded-md px-3 py-2 focus:ring-primary-400 focus:border-primary-400"
                  />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-sm font-medium text-admin-muted">Building Type *</label>
                  <select
                    v-model="buildingForm.buildingType"
                    required
                    class="mt-1 block w-full border border-admin-line/20 bg-admin-field/5 text-admin-fg rounded-md px-3 py-2 focus:ring-primary-400 focus:border-primary-400"
                  >
                    <option value="">Select Type</option>
                    <option value="APARTMENT_COMPLEX">Apartment Complex</option>
                    <option value="CONDOMINIUM">Condominium</option>
                    <option value="RESIDENTIAL_COMPLEX">Residential Complex</option>
                    <option value="MIXED_USE">Mixed Use</option>
                    <option value="COMMERCIAL_RESIDENTIAL">Commercial Residential</option>
                  </select>
                </div>
                <div>
                  <label class="block text-sm font-medium text-admin-muted">Status</label>
                  <select
                    v-model="buildingForm.status"
                    class="mt-1 block w-full border border-admin-line/20 bg-admin-field/5 text-admin-fg rounded-md px-3 py-2 focus:ring-primary-400 focus:border-primary-400"
                  >
                    <option value="PLANNED">Planned</option>
                    <option value="UNDER_CONSTRUCTION">Under Construction</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="RENOVATION">Renovation</option>
                  </select>
                </div>
              </div>

              <BuildingMediaEditor
                v-if="showEditModal && editingBuilding"
                v-model="editingBuilding.images"
                :building-id="editingBuilding.id"
                dark
                class="border-t border-admin-line/10 pt-4"
              />
              <p v-else class="text-xs text-admin-subtle">Save the building, then add its photos and videos here.</p>
              <div v-if="showEditModal && editingBuilding" class="border-t pt-4" :class="'border-admin-line/10'">
                <PropertyTourEditor :property-id="editingBuilding.id" kind="buildings" variant="admin" />
              </div>
              <p v-if="buildingError" class="text-sm text-admin-danger" role="alert" data-testid="building-error">{{ buildingError }}</p>
              <div class="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  @click="closeModal"
                  class="px-4 py-2 border border-admin-line/20 rounded-md text-admin-fg hover:bg-admin-nav/20 hover:border-primary-400 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  :disabled="submitting"
                  class="px-4 py-2 bg-admin-accent text-admin-accent-fg rounded-md hover:bg-admin-accent-hover disabled:opacity-50 transition-colors"
                >
                  {{ submitting ? 'Saving...' : (showEditModal ? 'Update' : 'Create') }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  </AdminLayout>
</template>

<script setup>
import { confirmDialog, notify } from '@/shared/dialogs'
import { computed, ref, onMounted } from 'vue'
import DataTable from '@/shared/components/DataTable.vue'
import { tr, trf } from '@/i18n/autoText'
import AdminLayout from '../components/AdminLayout.vue'
import { OsmMapPicker } from '@/shared/components'
import BuildingMediaEditor from '@/features/property/components/BuildingMediaEditor.vue'
import PropertyTourEditor from '@/features/property/components/PropertyTourEditor.vue'
import { adminApi } from '../api/admin.api'

const loading = ref(false)
const submitting = ref(false)
const buildings = ref([])
const organizations = ref([])
const loadError = ref('')

// The status cell shows "Active" for every building, so there is nothing to sort or search it by.
const columns = computed(() => [
  { key: 'name', label: tr('Building') },
  { key: 'address', label: tr('Location') },
  { key: 'totalUnits', label: tr('Units'), value: (r) => Number(r.totalUnits) || 0 },
  { key: 'status', label: tr('Status'), sortable: false, searchable: false },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])

const showCreateModal = ref(false)
const showEditModal = ref(false)
const editingBuilding = ref(null)
const buildingError = ref('')

const buildingForm = ref({
  organizationId: '',
  name: '',
  description: '',
  address: '',
  city: '',
  state: '',
  country: '',
  latitude: null,
  longitude: null,
  totalFloors: 1,
  totalUnits: 1,
  buildingType: '',
  status: 'PLANNED'
})

const loadBuildings = async () => {
  loading.value = true
  loadError.value = ''
  try {
    const data = await adminApi.getBuildings({})
    buildings.value = Array.isArray(data) ? data : data?.content || []
  } catch (err) {
    loadError.value = err?.response?.data?.message || tr('Could not load the buildings.')
  } finally {
    loading.value = false
  }
}

const loadOrganizations = async () => {
  try {
    const response = await adminApi.getOrganizations({ type: 'REAL_ESTATE_COMPANY' })
    organizations.value = Array.isArray(response.data) ? response.data : []
  } catch (err) {
    console.error('Failed to load organizations:', err)
  }
}

const submitBuilding = async () => {
  submitting.value = true
  buildingError.value = ''
  try {
    if (showEditModal.value && editingBuilding.value) {
      await adminApi.updateBuilding(buildingForm.value.organizationId, editingBuilding.value.id, buildingForm.value)
      closeModal()
    } else {
      const created = await adminApi.createBuilding(buildingForm.value.organizationId, buildingForm.value)
      // Stay in the pop-up, now editing the new building, so its photos can be added at once.
      editingBuilding.value = { ...created, images: created?.images || [] }
      showCreateModal.value = false
      showEditModal.value = true
    }
    loadBuildings()
  } catch (err) {
    buildingError.value = err?.response?.data?.message || 'Failed to save building'
  } finally {
    submitting.value = false
  }
}

const editBuilding = (building) => {
  if (!building.images) building.images = []
  editingBuilding.value = building
  buildingForm.value = {
    organizationId: building.realEstateCompanyId || '',
    name: building.name,
    description: building.description || '',
    address: building.address,
    city: building.city,
    state: building.state || '',
    country: building.country,
    latitude: building.latitude ?? null,
    longitude: building.longitude ?? null,
    totalFloors: building.totalFloors || 1,
    totalUnits: building.totalUnits || 1,
    buildingType: building.buildingType || '',
    status: building.status || 'PLANNED'
  }
  showEditModal.value = true
}

const confirmDelete = async (building) => {
  if (await confirmDialog(trf('Delete the building "{{name}}"? All its properties are deleted with it.', { name: building.name }))) {
    try {
      await adminApi.deleteBuilding(building.realEstateCompanyId, building.id)
      loadBuildings()
    } catch (err) {
      notify(err?.response?.data?.message || 'Failed to delete building')
    }
  }
}

const closeModal = () => {
  showCreateModal.value = false
  showEditModal.value = false
  editingBuilding.value = null
  buildingError.value = ''
  buildingForm.value = {
    organizationId: '',
    name: '',
    description: '',
    address: '',
    city: '',
    state: '',
    country: '',
    latitude: null,
    longitude: null,
    totalFloors: 1,
    totalUnits: 1,
    buildingType: '',
    status: 'PLANNED'
  }
}

onMounted(() => {
  loadBuildings()
  loadOrganizations()
})
</script>
