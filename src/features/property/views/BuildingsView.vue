<template>
  <WorkspaceLayout active="buildings">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-gray-900">
      <div class="mb-8 flex items-center justify-between">
        <div>
          <h1 class="text-3xl font-bold text-gray-900">{{ $t('building.buildings') }}</h1>
          <p class="mt-2 text-sm text-gray-500">{{ isManagementMode ? $t('building.manageBuildings') : $t('building.browseBuildings') }}</p>
        </div>
        <button
          v-if="isManagementMode && organization && !readOnly"
          @click="showCreateModal = true"
          class="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-medium transition-colors"
        >
          + {{ $t('building.addBuilding') }}
        </button>
      </div>

      <!-- Error State -->
      <div v-if="error" class="bg-red-900/40 border border-red-200 rounded-lg p-4 mb-6">
        <p class="text-sm text-red-700">{{ error }}</p>
      </div>

      <!-- No building yet: the company is invited to add its first. -->
      <div v-if="!loading && isManagementMode && buildings.length === 0" class="text-center py-12 bg-white border border-gray-200 rounded-lg">
        <p class="text-sm text-gray-500">{{ $t('building.noBuildings') }}</p>
        <button
          v-if="organization && !readOnly"
          @click="showCreateModal = true"
          class="mt-4 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
        >
          {{ $t('building.createFirstBuilding') }}
        </button>
      </div>

      <!-- The shared table; a row opens the building. Outside management the server filters by city
           and type (the toolbar), so the table's own search box is off there. -->
      <DataTable
        v-else
        tone="plain"
        :columns="columns"
        :rows="buildings"
        :loading="loading"
        :empty-text="$t('building.noBuildings')"
        :row-test-id="(b) => `building-${b.id}`"
        :searchable="isManagementMode"
        storage-key="workspace-buildings"
        clickable
        min-width="1040px"
        @row-click="(b) => viewBuilding(b.id)"
      >
        <template v-if="!isManagementMode" #toolbar>
          <label for="cityFilter" class="flex items-center gap-1.5 text-xs text-gray-500">
            <span>{{ $t('property.city') }}</span>
            <input
              id="cityFilter"
              v-model="filters.city"
              type="text"
              :placeholder="$t('property.filterByCity')"
              class="w-36 rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-900 placeholder-gray-400"
              @input="loadBuildings"
            />
          </label>
          <label for="buildingTypeFilter" class="flex items-center gap-1.5 text-xs text-gray-500">
            <span>{{ $t('building.buildingTypeLabel') }}</span>
            <select
              id="buildingTypeFilter"
              v-model="filters.buildingType"
              class="rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-900"
              @change="loadBuildings"
            >
              <option value="">{{ $t('filters.all') }}</option>
              <option v-for="o in buildingTypes" :key="o.value" :value="o.value">{{ o.label }}</option>
            </select>
          </label>
          <button type="button" class="rounded-lg px-2 py-1.5 text-xs font-semibold text-primary-700" @click="clearFilters">{{ $t('filters.clearFilters') }}</button>
        </template>
        <template #cell-name="{ row: building }">
          <div class="flex items-center gap-3">
            <div class="h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-gray-100">
              <img v-if="coverOf(building)" :src="thumbUrl(coverOf(building), 640)" :alt="building.name" class="h-full w-full object-cover" loading="lazy" />
            </div>
            <div class="min-w-0">
              <p class="flex flex-wrap items-center gap-2 font-semibold text-gray-900">
                {{ building.name }}
                <VerifiedBadge :level="getVerificationLevel(building)" size="sm" />
              </p>
              <!-- Sponsored Badge -->
              <span
                v-if="building.isSponsored"
                :class="{
                  'bg-white/40 text-gray-900': isPremierListingTier(building.sponsorshipType),
                  'bg-blue-500/40 text-blue-800': isGoldListingTier(building.sponsorshipType)
                }"
                class="mt-1 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold"
              >
                <span class="material-icons !text-[14px] leading-none mr-1" aria-hidden="true">star</span>
                {{ isPremierListingTier(building.sponsorshipType) ? $t('property.premier') : (isGoldListingTier(building.sponsorshipType) ? 'GOLD' : $t('property.sponsored')) }}
              </span>
            </div>
          </div>
        </template>
        <template #cell-company="{ row: building }">
          <span v-if="building.realEstateCompanyName" class="text-xs font-semibold text-gray-900">{{ building.realEstateCompanyName }}</span>
          <span v-else>—</span>
        </template>
        <template #cell-availableUnits="{ row: building }"><span class="font-semibold text-green-400">{{ building.availableUnits || 0 }}</span></template>
        <template #cell-status="{ row: building }">
          <span :class="['inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium', getStatusColor(building.status)]">{{ building.status }}</span>
        </template>
        <template #cell-actions="{ row: building }">
          <!-- Management Actions (only in management mode) -->
          <div v-if="isManagementMode" class="flex flex-wrap items-center justify-end gap-2">
            <button
              v-if="!readOnly"
              type="button"
              @click="editBuilding(building)"
              class="px-3 py-1 text-sm bg-white text-gray-900 border border-gray-300 rounded hover:bg-primary-50 hover:border-primary-500 transition-colors"
              :data-testid="`edit-building-${building.id}`"
            >
              {{ $t('common.edit') }}
            </button>
            <button
              v-if="!readOnly"
              type="button"
              @click="deleteBuilding(building)"
              class="px-3 py-1 text-sm bg-red-500/10 text-red-400 border border-red-500/20 rounded hover:bg-red-500/20 hover:border-red-500 transition-colors"
              :data-testid="`delete-building-${building.id}`"
            >
              {{ $t('common.delete') }}
            </button>
            <button
              type="button"
              @click="viewBuilding(building.id)"
              class="px-3 py-1 text-sm bg-primary-600 text-white rounded hover:bg-primary-700 transition-colors"
            >
              {{ $t('building.viewUnits') }}
            </button>
          </div>
          <!-- Public View Action -->
          <div v-else class="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              @click="viewBuilding(building.id)"
              class="px-3 py-1 text-sm bg-primary-600 text-white rounded hover:bg-primary-700 transition-colors"
            >
              {{ $t('building.viewDetails') }}
            </button>
          </div>
        </template>
      </DataTable>

      <!-- Create/Edit Building Modal -->
      <div
        v-if="showCreateModal || showEditModal"
        class="fixed inset-0 bg-black/40 overflow-y-auto h-full w-full z-50 flex items-start justify-center pt-20 pb-8"
        @click.self="closeModal"
      >
        <div class="relative mx-auto p-5 border border-gray-200 w-full max-w-2xl shadow-lg rounded-md bg-white text-gray-900">
          <div class="mt-3">
            <h3 class="text-lg font-medium text-gray-900 mb-4">
              {{ showEditModal ? $t('building.editBuilding') : $t('building.createBuilding') }}
            </h3>
          
            <form @submit.prevent="submitBuilding" class="space-y-4">
              <div>
                <label class="block text-sm font-medium text-gray-600">{{ $t('building.buildingName') }} *</label>
                <input
                  v-model="buildingForm.name"
                  type="text"
                  required
                  class="mt-1 block w-full border border-gray-300 bg-white text-gray-900 rounded-md px-3 py-2 focus:ring-primary-500 focus:border-primary-400"
                />
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-600">{{ $t('property.description') }}</label>
                <textarea
                  v-model="buildingForm.description"
                  rows="3"
                  class="mt-1 block w-full border border-gray-300 bg-white text-gray-900 rounded-md px-3 py-2 focus:ring-primary-500 focus:border-primary-400"
                />
              </div>

              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-sm font-medium text-gray-600">{{ $t('property.address') }} *</label>
                  <input
                    v-model="buildingForm.address"
                    type="text"
                    required
                    class="mt-1 block w-full border border-gray-300 bg-white text-gray-900 rounded-md px-3 py-2 focus:ring-primary-500 focus:border-primary-400"
                  />
                </div>
                <div>
                  <label class="block text-sm font-medium text-gray-600">{{ $t('property.city') }} *</label>
                  <input
                    v-model="buildingForm.city"
                    type="text"
                    required
                    class="mt-1 block w-full border border-gray-300 bg-white text-gray-900 rounded-md px-3 py-2 focus:ring-primary-500 focus:border-primary-400"
                  />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-sm font-medium text-gray-600">{{ $t('property.state') }}</label>
                  <input
                    v-model="buildingForm.state"
                    type="text"
                    class="mt-1 block w-full border border-gray-300 bg-white text-gray-900 rounded-md px-3 py-2 focus:ring-primary-500 focus:border-primary-400"
                  />
                </div>
                <div>
                  <label class="block text-sm font-medium text-gray-600">{{ $t('property.country') }} *</label>
                  <input
                    v-model="buildingForm.country"
                    type="text"
                    required
                    class="mt-1 block w-full border border-gray-300 bg-white text-gray-900 rounded-md px-3 py-2 focus:ring-primary-500 focus:border-primary-400"
                  />
                </div>
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-600">{{ $t('property.zipCode') }}</label>
                <input
                  v-model="buildingForm.zipCode"
                  type="text"
                  class="mt-1 block w-full border border-gray-300 bg-white text-gray-900 rounded-md px-3 py-2 focus:ring-primary-500 focus:border-primary-400"
                />
              </div>

              <div class="col-span-2">
                <label class="block text-sm font-medium text-gray-600 mb-1">{{ $t('property.locationMap') }} / {{ $t('admin.pickLocation') }}</label>
                <OsmMapPicker
                  :model-value="(buildingForm.latitude != null && buildingForm.longitude != null) ? { lat: buildingForm.latitude, lng: buildingForm.longitude } : null"
                  @update:latitude="(v) => (buildingForm.latitude = v)"
                  @update:longitude="(v) => (buildingForm.longitude = v)"
                  height="220px"
                />
              </div>

              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-sm font-medium text-gray-600">{{ $t('building.totalFloors') }} *</label>
                  <input
                    v-model.number="buildingForm.totalFloors"
                    type="number"
                    min="1"
                    required
                    class="mt-1 block w-full border border-gray-300 bg-white text-gray-900 rounded-md px-3 py-2 focus:ring-primary-500 focus:border-primary-400"
                  />
                </div>
                <div>
                  <label class="block text-sm font-medium text-gray-600">{{ $t('building.totalUnits') }} *</label>
                  <input
                    v-model.number="buildingForm.totalUnits"
                    type="number"
                    min="1"
                    required
                    class="mt-1 block w-full border border-gray-300 bg-white text-gray-900 rounded-md px-3 py-2 focus:ring-primary-500 focus:border-primary-400"
                  />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-4">
                <div>
                <label class="block text-sm font-medium text-gray-600">{{ $t('building.buildingType') }} *</label>
                <select
                  v-model="buildingForm.buildingType"
                  required
                  class="mt-1 block w-full border border-gray-300 bg-white text-gray-900 rounded-md px-3 py-2 focus:ring-primary-500 focus:border-primary-400"
                >
                  <option value="">{{ $t('propertyTypes.selectType') }}</option>
                  <option v-for="o in buildingTypes" :key="o.value" :value="o.value">{{ o.label }}</option>
                </select>
                </div>
                <div>
                <label class="block text-sm font-medium text-gray-600">{{ $t('property.category') }} *</label>
                <select
                  v-model="buildingForm.category"
                  required
                  class="mt-1 block w-full border border-gray-300 bg-white text-gray-900 rounded-md px-3 py-2 focus:ring-primary-500 focus:border-primary-400"
                >
                  <option value="">{{ $t('submitProperty.selectCategory') }}</option>
                  <option value="FOR_SALE">{{ $t('property.forSale') }}</option>
                  <option value="FOR_RENTAL">{{ $t('property.forRental') }}</option>
                </select>
                </div>
              </div>

              <div class="grid grid-cols-2 gap-4">
                <div>
                <label class="block text-sm font-medium text-gray-600">{{ $t('property.status') }}</label>
                <select
                  v-model="buildingForm.status"
                  class="mt-1 block w-full border border-gray-300 bg-white text-gray-900 rounded-md px-3 py-2 focus:ring-primary-500 focus:border-primary-400"
                >
                  <option value="PLANNED">{{ $t('building.planned') }}</option>
                  <option value="UNDER_CONSTRUCTION">{{ $t('building.underConstruction') }}</option>
                  <option value="COMPLETED">{{ $t('building.completed') }}</option>
                  <option value="RENOVATION">{{ $t('building.renovation') }}</option>
                </select>
                </div>
                <div>
                  <label class="block text-sm font-medium text-gray-600">{{ $t('property.constructionPercentage') }} (%)</label>
                  <input
                    v-model.number="buildingForm.constructionPercentage"
                    type="number"
                    min="0"
                    max="100"
                    placeholder="0-100"
                    class="mt-1 block w-full border border-gray-300 bg-white text-gray-900 rounded-md px-3 py-2 focus:ring-primary-500 focus:border-primary-400"
                  />
                </div>
              </div>

              <div class="flex items-center">
                <input
                  id="isFullyFurnished"
                  v-model="buildingForm.isFullyFurnished"
                  type="checkbox"
                  class="h-4 w-4 text-gray-900 focus:ring-primary-500 border-gray-300 rounded"
                />
                <label for="isFullyFurnished" class="ml-2 block text-sm text-gray-600">
                  {{ $t('property.isFullyFurnished') }}
                </label>
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-600">{{ $t('building.yearBuilt') }}</label>
                <input
                  v-model.number="buildingForm.yearBuilt"
                  type="number"
                  min="1800"
                  :max="new Date().getFullYear()"
                  class="mt-1 block w-full border border-gray-300 bg-white text-gray-900 rounded-md px-3 py-2 focus:ring-primary-500 focus:border-primary-400"
                />
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-600">{{ $t('building.amenities') }}</label>
                <textarea
                  v-model="buildingForm.amenities"
                  rows="2"
                  :placeholder="$t('building.amenitiesPlaceholder')"
                  class="mt-1 block w-full border border-gray-300 bg-white text-gray-900 rounded-md px-3 py-2 focus:ring-primary-500 focus:border-primary-400"
                />
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-600">{{ $t('building.facilities') }}</label>
                <textarea
                  v-model="buildingForm.facilities"
                  rows="2"
                  :placeholder="$t('building.facilitiesPlaceholder')"
                  class="mt-1 block w-full border border-gray-300 bg-white text-gray-900 rounded-md px-3 py-2 focus:ring-primary-500 focus:border-primary-400"
                />
              </div>

              <p v-if="buildingFormError" class="text-sm text-red-600" role="alert" data-testid="building-save-error">{{ buildingFormError }}</p>
              <BuildingMediaEditor
                v-if="showEditModal && editingBuilding"
                v-model="editingBuilding.images"
                :building-id="editingBuilding.id"
                class="border-t border-gray-200 pt-4"
              />
              <p v-else class="text-xs text-gray-500">Save the building, then add its photos and videos here.</p>
              <div v-if="showEditModal && editingBuilding" class="border-t pt-4" :class="'border-gray-200'">
                <PropertyTourEditor :property-id="editingBuilding.id" kind="buildings" variant="workspace" />
              </div>
              <div class="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  @click="closeModal"
                  class="px-4 py-2 border border-gray-300 rounded-md text-gray-900 hover:bg-primary-50 hover:border-primary-500 transition-colors"
                >
                  {{ $t('common.cancel') }}
                </button>
                <button
                  type="submit"
                  :disabled="submitting"
                  class="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50 transition-colors"
                >
                  {{ submitting ? $t('common.loading') : (showEditModal ? $t('common.update') : $t('common.create')) }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  </WorkspaceLayout>
</template>

<script setup>
import { confirmDialog } from '@/shared/dialogs'
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import api, { thumbUrl } from '@/shared/api/client'
import { useAuthStore } from '@/features/auth'
import { getVerificationLevel, isVideoUrl } from '@/shared/utils'
import { VerifiedBadge, OsmMapPicker } from '@/shared/components'
import DataTable from '@/shared/components/DataTable.vue'
import { tr, trf } from '@/i18n/autoText'
import { pendingJoinRequest } from '@/features/workspace/pendingMembership'
import BuildingMediaEditor from '@/features/property/components/BuildingMediaEditor.vue'
import PropertyTourEditor from '@/features/property/components/PropertyTourEditor.vue'
import { isPremierListingTier, isGoldListingTier } from '@/shared/utils/sponsorshipTier'

const router = useRouter()
const { t } = useI18n()
const authStore = useAuthStore()

const loading = ref(false)
const submitting = ref(false)
const error = ref('')
const buildings = ref([])
const organization = ref(null)
const showCreateModal = ref(false)
const showEditModal = ref(false)
const buildingFormError = ref('')
watch(() => showCreateModal.value || showEditModal.value, (open) => { if (open) buildingFormError.value = '' })
const editingBuilding = ref(null)
const filters = ref({
  city: '',
  buildingType: ''
})

// Waiting for the company admin's approval: shown, nothing can be changed.
const readOnly = computed(() => !!pendingJoinRequest.value)

// Determine if we're in management mode (authenticated realtor with organization)
const isManagementMode = computed(() => {
  return authStore.isAuthenticated && authStore.hasRole('REALTOR') && organization.value !== null
})

const buildingTypes = computed(() => [
  { value: 'APARTMENT_COMPLEX', label: t('building.apartmentComplex') },
  { value: 'CONDOMINIUM', label: t('building.condominium') },
  { value: 'RESIDENTIAL_COMPLEX', label: t('building.residentialComplex') },
  { value: 'MIXED_USE', label: t('building.mixedUse') },
  { value: 'COMMERCIAL_RESIDENTIAL', label: t('building.commercialResidential') }
])
// `value` is what a column is searched and sorted by when that is not the field itself.
const columns = computed(() => [
  { key: 'name', label: t('building.buildingName') },
  { key: 'address', label: t('property.address'), value: (b) => [b.address, b.city].filter(Boolean).join(', ') },
  { key: 'company', label: tr('Company'), value: (b) => b.realEstateCompanyName },
  { key: 'totalUnits', label: t('building.totalUnitsLabel'), align: 'right', searchable: false },
  { key: 'totalFloors', label: t('building.floorsLabel'), align: 'right', searchable: false },
  { key: 'availableUnits', label: t('building.availableLabel'), align: 'right', value: (b) => Number(b.availableUnits || 0), searchable: false },
  { key: 'occupiedUnits', label: t('building.occupiedLabel'), align: 'right', value: (b) => Number(b.occupiedUnits || 0), searchable: false },
  { key: 'status', label: t('property.status'), filter: 'select' },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])

const buildingForm = ref({
  name: '',
  description: '',
  address: '',
  city: '',
  state: '',
  country: '',
  zipCode: '',
  latitude: null,
  longitude: null,
  totalFloors: 1,
  totalUnits: 1,
  buildingType: '',
  category: '',
  status: 'PLANNED',
  constructionPercentage: null,
  isFullyFurnished: false,
  yearBuilt: null,
  amenities: '',
  facilities: ''
})

const loadOrganization = async () => {
  try {
    const agentResponse = await api.get('/real-estate-agents/me')
    if (agentResponse.data?.organizationId) {
      const orgResponse = await api.get(`/organizations/${agentResponse.data.organizationId}`)
      organization.value = orgResponse.data
    } else if (agentResponse.data?.organization) {
      organization.value = agentResponse.data.organization
    }
  } catch (err) {
    if (err.response?.status === 404) {
      try {
        const orgResponse = await api.get('/organizations/my-company')
        organization.value = orgResponse.data
      } catch (orgErr) {
        console.error('Failed to load organization:', orgErr)
      }
    }
  }
}

const loadBuildings = async () => {
  loading.value = true
  error.value = ''
  
  try {
    // If in management mode, load organization buildings
    if (isManagementMode.value) {
      if (!organization.value) {
        await loadOrganization()
      }
      
      if (!organization.value) {
        error.value = 'No organization found. Please register as an agent or create a company.'
        return
      }
      
      const response = await api.get(`/buildings/companies/${organization.value.id}`)
      buildings.value = response.data || []
    } else {
      // Public mode: load all buildings with optional filters
      const params = {}
      if (filters.value.city) {
        params.city = filters.value.city
      }
      if (filters.value.buildingType) {
        params.buildingType = filters.value.buildingType
      }
      
      const response = await api.get('/buildings', { params })
      buildings.value = Array.isArray(response.data) ? response.data : []
    }
  } catch (err) {
    console.error('Failed to load buildings:', err)
    error.value = err.response?.data?.message || 'Failed to load buildings'
    buildings.value = []
  } finally {
    loading.value = false
  }
}

const clearFilters = () => {
  filters.value = { city: '', buildingType: '' }
  loadBuildings()
}

const submitBuilding = async () => {
  buildingFormError.value = ''
  if (!organization.value) {
    buildingFormError.value = 'No organization found'
    return
  }

  submitting.value = true
  try {
    if (showEditModal.value && editingBuilding.value) {
      await api.put(`/buildings/${editingBuilding.value.id}/companies/${organization.value.id}`, buildingForm.value)
      closeModal()
    } else {
      const { data } = await api.post(`/buildings/companies/${organization.value.id}`, buildingForm.value)
      // Stay in the pop-up, now editing the new building, so its photos can be added at once.
      editingBuilding.value = { ...data, images: data?.images || [] }
      showCreateModal.value = false
      showEditModal.value = true
    }
    loadBuildings()
  } catch (err) {
    buildingFormError.value = err?.response?.data?.message || 'Failed to save building'
  } finally {
    submitting.value = false
  }
}

const editBuilding = (building) => {
  if (!building.images) building.images = []
  editingBuilding.value = building
  buildingForm.value = {
    name: building.name,
    description: building.description || '',
    address: building.address,
    city: building.city,
    state: building.state || '',
    country: building.country,
    zipCode: building.zipCode || '',
    latitude: building.latitude ?? null,
    longitude: building.longitude ?? null,
    totalFloors: building.totalFloors,
    totalUnits: building.totalUnits,
    buildingType: building.buildingType,
    category: building.category,
    status: building.status,
    constructionPercentage: building.constructionPercentage,
    isFullyFurnished: building.isFullyFurnished || false,
    yearBuilt: building.yearBuilt,
    amenities: building.amenities || '',
    facilities: building.facilities || ''
  }
  showEditModal.value = true
}

// A building just created is edited in the pop-up before its row is in the list, so photos added
// there go to the pop-up's copy: give them to the row too, or the list shows it without a picture.
watch(
  () => editingBuilding.value?.images,
  (images) => {
    const row = buildings.value.find((b) => b.id === editingBuilding.value?.id)
    if (row && row !== editingBuilding.value && images) row.images = images
  }
)
/** The building's first photo (not a video), for its row. */
const coverOf = (building) => (building.images || []).find((m) => m?.imageUrl && !isVideoUrl(m.imageUrl))?.imageUrl || ''

const viewBuilding = (buildingId) => {
  router.push(`/workspace/buildings/${buildingId}`)
}

const getStatusColor = (status) => {
  const colors = {
    PLANNED: 'bg-gray-100 text-gray-700',
    UNDER_CONSTRUCTION: 'bg-primary-100 text-primary-800',
    COMPLETED: 'bg-green-100 text-green-800',
    RENOVATION: 'bg-blue-100 text-blue-800'
  }
  return colors[status] || 'bg-gray-100 text-gray-700'
}

const deleteBuilding = async (building) => {
  if (!organization.value) return
  if (await confirmDialog(trf('Delete the building "{{name}}"? All its properties are deleted with it.', { name: building.name }))) {
    error.value = ''
    try {
      await api.delete(`/buildings/${building.id}/companies/${organization.value.id}`)
      loadBuildings()
    } catch (err) {
      error.value = err?.response?.data?.message || 'Failed to delete building'
    }
  }
}

const closeModal = () => {
  showCreateModal.value = false
  showEditModal.value = false
  editingBuilding.value = null
  buildingForm.value = {
    name: '',
    description: '',
    address: '',
    city: '',
    state: '',
    country: '',
    zipCode: '',
    latitude: null,
    longitude: null,
    totalFloors: 1,
    totalUnits: 1,
    buildingType: '',
    category: '',
    status: 'PLANNED',
    constructionPercentage: null,
    isFullyFurnished: false,
    yearBuilt: null,
    amenities: '',
    facilities: ''
  }
}

onMounted(async () => {
  // Try to load organization if user is authenticated realtor
  if (authStore.isAuthenticated && authStore.hasRole('REALTOR')) {
    await loadOrganization()
  }
  // Load buildings (will determine mode based on organization)
  await loadBuildings()
})
</script>