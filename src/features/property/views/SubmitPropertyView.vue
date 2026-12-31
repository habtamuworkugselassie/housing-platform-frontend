<template>
  <component :is="modal ? 'div' : WorkspaceLayout" v-bind="modal ? {} : { active: 'submitProperty' }">
    <div class="max-w-4xl mx-auto px-3 sm:px-4 lg:px-8 py-6 sm:py-8 lg:py-12 text-gray-900">
      <div class="bg-white border border-gray-200 shadow rounded-lg p-4 sm:p-6 lg:p-8 text-gray-900">
        <h2 class="text-xl sm:text-2xl font-bold text-gray-900 mb-4 sm:mb-6">{{ $t('submitProperty.title') }}</h2>
      
        <div v-if="!agent" class="mb-6 rounded-md bg-white p-4">
          <div class="text-sm text-gray-900">
            {{ $t('submitProperty.needAgent') }}
          </div>
          <router-link v-if="!readOnly" to="/workspace/register-agent" class="mt-2 inline-block text-sm font-medium text-gray-900 hover:text-primary-700">
            {{ $t('submitProperty.registerAsAgent') }} →
          </router-link>
        </div>

        <div v-else-if="createdId" class="space-y-5" data-testid="submit-property-done">
          <!-- Submitted: the next step on the same screen is the 360° tour, then back to the workspace. -->
          <div class="rounded-md bg-green-50 p-4 text-sm text-green-800">{{ success }}</div>
          <div class="rounded-lg border border-gray-200 p-4">
            <p class="text-base font-semibold text-gray-900">Add a 360° virtual tour (optional)</p>
            <p class="mt-1 text-sm text-gray-600">Buyers can look around every room before they visit. You can also add it later from the property's edit window.</p>
            <PropertyTourEditor class="mt-4" :property-id="createdId" />
          </div>
          <div class="flex justify-end">
            <button type="button" class="rounded-md bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700" data-testid="submit-property-finish" @click="finish">Done</button>
          </div>
        </div>
        <form @submit.prevent="handleSubmit" v-else>
          <div class="space-y-6">
            <div class="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div class="sm:col-span-2">
                <label for="title" class="block text-sm font-medium text-gray-700">{{ $t('property.propertyTitle') }} *</label>
                <input
                  id="title"
                  v-model="form.title"
                  type="text"
                  required
                  class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                />
              </div>

              <div>
                <label for="type" class="block text-sm font-medium text-gray-700">{{ $t('property.propertyType') }} *</label>
                <select
                  id="type"
                  v-model="form.type"
                  required
                  class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                >
                  <option value="">{{ $t('propertyTypes.selectType') }}</option>
                  <option value="APARTMENT">{{ $t('propertyTypes.apartment') }}</option>
                  <option value="HOUSE">{{ $t('propertyTypes.house') }}</option>
                  <option value="VILLA">{{ $t('propertyTypes.villa') }}</option>
                  <option value="CONDOMINIUM">{{ $t('propertyTypes.condominium') }}</option>
                  <option value="TOWNHOUSE">{{ $t('propertyTypes.townhouse') }}</option>
                  <option value="LAND">{{ $t('propertyTypes.land') }}</option>
                  <option value="SHOP">Shop</option>
                </select>
              </div>

              <div>
                <label for="category" class="block text-sm font-medium text-gray-700">{{ $t('property.category') }} *</label>
                <select
                  id="category"
                  v-model="form.category"
                  required
                  class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                >
                  <option value="">{{ $t('submitProperty.selectCategory') }}</option>
                  <option value="FOR_SALE">{{ $t('property.forSale') }}</option>
                  <option value="FOR_RENTAL">{{ $t('property.forRental') }}</option>
                </select>
              </div>

              <div>
                <label for="constructionStatus" class="block text-sm font-medium text-gray-700">{{ $t('property.constructionStatus') }} *</label>
                <select
                  id="constructionStatus"
                  v-model="form.constructionStatus"
                  required
                  class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                >
                  <option value="">{{ $t('submitProperty.selectStatus') }}</option>
                  <option value="READY_TO_MOVE">{{ $t('property.readyToMove') }}</option>
                  <option value="UNDER_CONSTRUCTION">{{ $t('property.underConstruction') }}</option>
                  <option value="PLANNED">{{ $t('property.planned') }}</option>
                  <option value="COMPLETED">{{ $t('property.completed') || 'Completed' }}</option>
                </select>
              </div>

              <div>
                <label for="constructionPercentage" class="block text-sm font-medium text-gray-700">{{ $t('property.constructionPercentage') }} (%)</label>
                <input
                  id="constructionPercentage"
                  v-model.number="form.constructionPercentage"
                  type="number"
                  min="0"
                  max="100"
                  placeholder="0-100"
                  class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                />
              </div>

              <div v-if="hasRooms(form.type)" class="flex items-center">
                <input
                  id="isFullyFurnished"
                  v-model="form.isFullyFurnished"
                  type="checkbox"
                  class="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                />
                <label for="isFullyFurnished" class="ml-2 block text-sm text-gray-700">
                  {{ $t('property.isFullyFurnished') }}
                </label>
              </div>

              <div class="sm:col-span-2">
                <label class="block text-sm font-medium text-gray-700 mb-2">{{ $t('property.price') }}</label>
                <p class="text-xs text-gray-500 mb-3">{{ $t('property.dualPricingNote') }}</p>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label for="priceETB" class="block text-xs font-medium text-gray-600 mb-1">{{ $t('currency.etb') }} ({{ $t('currency.birr') }})</label>
                    <input
                      id="priceETB"
                      v-model.number="form.priceETB"
                      type="number"
                      step="0.01"
                      min="0"
                      :placeholder="$t('property.priceOptional')"
                      class="block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                    />
                    <p v-if="etbPreview" class="mt-1 text-xs text-gray-500">{{ etbPreview }}</p>
                    <p v-if="lowEtb" class="mt-1 text-xs font-medium text-amber-600">This price looks unusually low. Please double-check it before publishing.</p>
                  </div>
                  <div>
                    <label for="priceUSD" class="block text-xs font-medium text-gray-600 mb-1">{{ $t('currency.usd') }} ({{ $t('currency.dollar') }})</label>
                    <input
                      id="priceUSD"
                      v-model.number="form.priceUSD"
                      type="number"
                      step="0.01"
                      min="0"
                      :placeholder="$t('property.priceOptional')"
                      class="block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                    />
                    <p v-if="usdPreview" class="mt-1 text-xs text-gray-500">{{ usdPreview }}</p>
                    <p v-if="lowUsd" class="mt-1 text-xs font-medium text-amber-600">This price looks unusually low. Please double-check it before publishing.</p>
                  </div>
                </div>
              </div>

              <div class="sm:col-span-2 border border-gray-200 rounded-lg p-4 space-y-3">
                <div class="flex items-center justify-between gap-3">
                  <div>
                    <h3 class="text-sm font-semibold text-gray-100">Property Credit Offers (optional)</h3>
                    <p class="text-xs text-gray-500">Add one or more banks and the percentage covered by each loan offer.</p>
                  </div>
                  <button
                    type="button"
                    @click="addCreditOfferRow"
                    :disabled="!approvedBanks.length"
                    class="px-3 py-1.5 rounded-md border border-gray-300 text-xs text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Add Offer
                  </button>
                </div>
                <p v-if="!approvedBanks.length" class="text-xs text-gray-900">
                  No approved banks are currently available. You can submit the property and add offers later.
                </p>
                <div
                  v-for="(offer, index) in creditOffers"
                  :key="`offer-${index}`"
                  class="grid grid-cols-1 sm:grid-cols-[1fr_180px_auto] gap-3 items-end"
                >
                  <div>
                    <label class="block text-xs font-medium text-gray-500 mb-1">Bank</label>
                    <select
                      v-model="offer.bankId"
                      class="block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 bg-white text-gray-900 focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                    >
                      <option value="">Select bank</option>
                      <option v-for="bank in approvedBanks" :key="bank.id" :value="bank.id">
                        {{ bank.name }}
                      </option>
                    </select>
                  </div>
                  <div>
                    <label class="block text-xs font-medium text-gray-500 mb-1">Coverage (%)</label>
                    <input
                      v-model.number="offer.coveragePercentage"
                      type="number"
                      min="0.01"
                      max="100"
                      step="0.01"
                      class="block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 bg-white text-gray-900 focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                    />
                  </div>
                  <button
                    type="button"
                    @click="removeCreditOfferRow(index)"
                    class="px-3 py-2 rounded-md border border-red-300 text-xs text-red-700 hover:bg-red-500/10"
                  >
                    Remove
                  </button>
                </div>
              </div>

              <div>
                <label for="area" class="block text-sm font-medium text-gray-700">{{ $t('property.area') }} ({{ $t('property.areaUnit') }}) *</label>
                <input
                  id="area"
                  v-model.number="form.area"
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                />
              </div>

              <div v-if="hasRooms(form.type)">
                <label for="bedrooms" class="block text-sm font-medium text-gray-700">{{ $t('property.bedrooms') }}</label>
                <input
                  id="bedrooms"
                  v-model.number="form.bedrooms"
                  type="number"
                  min="0"
                  class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                />
              </div>

              <div v-if="hasRooms(form.type)">
                <label for="bathrooms" class="block text-sm font-medium text-gray-700">{{ $t('property.bathrooms') }}</label>
                <input
                  id="bathrooms"
                  v-model.number="form.bathrooms"
                  type="number"
                  min="0"
                  class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                />
              </div>

              <div>
                <label for="floorNumber" class="block text-sm font-medium text-gray-700">{{ $t('property.floorNumber') }}</label>
                <input
                  id="floorNumber"
                  v-model.number="form.floorNumber"
                  type="number"
                  min="0"
                  class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                />
              </div>

              <div>
                <label for="totalFloors" class="block text-sm font-medium text-gray-700">{{ $t('property.totalFloors') }}</label>
                <input
                  id="totalFloors"
                  v-model.number="form.totalFloors"
                  type="number"
                  min="0"
                  class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                />
              </div>
            </div>

            <div class="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <label for="buildingId" class="block text-sm font-medium text-gray-700">{{ $t('submitProperty.buildingOptional') }}</label>
                <select
                  id="buildingId"
                  v-model="form.buildingId"
                  @change="onBuildingChange"
                  class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                >
                  <option value="">{{ $t('submitProperty.noneStandalone') }}</option>
                  <option
                    v-for="building in buildings"
                    :key="building.id"
                    :value="building.id"
                  >
                    {{ building.name }} - {{ building.city }}
                  </option>
                </select>
              </div>

              <div v-if="form.buildingId">
                <label for="unitNumber" class="block text-sm font-medium text-gray-700">{{ $t('building.unitNumber') }}</label>
                <input
                  id="unitNumber"
                  v-model="form.unitNumber"
                  type="text"
                  :placeholder="$t('submitProperty.unitNumberPlaceholder')"
                  class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                />
              </div>
            </div>

            <div>
              <label for="address" class="block text-sm font-medium text-gray-700">{{ $t('property.address') }} *</label>
              <input
                id="address"
                v-model="form.address"
                type="text"
                required
                class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500"
              />
            </div>

            <div class="grid grid-cols-1 gap-6 sm:grid-cols-3">
              <div>
                <label for="city" class="block text-sm font-medium text-gray-700">{{ $t('property.city') }} *</label>
                <input
                  id="city"
                  v-model="form.city"
                  type="text"
                  required
                  class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                />
              </div>

              <div>
                <label for="state" class="block text-sm font-medium text-gray-700">{{ $t('property.state') }}</label>
                <input
                  id="state"
                  v-model="form.state"
                  type="text"
                  class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                />
              </div>

              <div>
                <label for="country" class="block text-sm font-medium text-gray-700">{{ $t('property.country') }} *</label>
                <input
                  id="country"
                  v-model="form.country"
                  type="text"
                  required
                  class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                />
              </div>
            </div>

            <div>
              <label for="zipCode" class="block text-sm font-medium text-gray-700">{{ $t('property.zipCode') }}</label>
              <input
                id="zipCode"
                v-model="form.zipCode"
                type="text"
                class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500"
              />
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">{{ $t('property.locationMap') }} / {{ $t('admin.pickLocation') }}</label>
              <OsmMapPicker
                :model-value="(form.latitude != null && form.longitude != null) ? { lat: form.latitude, lng: form.longitude } : null"
                @update:latitude="(v) => (form.latitude = v)"
                @update:longitude="(v) => (form.longitude = v)"
                height="240px"
                class="rounded-lg border border-gray-300 overflow-hidden"
              />
            </div>

            <div>
              <label for="description" class="block text-sm font-medium text-gray-700">{{ $t('property.description') }}</label>
              <textarea
                id="description"
                v-model="form.description"
                rows="4"
                class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500"
              />
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">{{ $t('submitProperty.propertyImages') }}</label>
            
              <!-- File Upload -->
              <div class="border-2 border-dashed border-gray-300 rounded-lg p-4 mb-4">
                <input
                  type="file"
                  ref="fileInput"
                  @change="handleFileSelect"
                  multiple
                  accept="image/*,video/*"
                  class="hidden"
                  id="property-file-upload"
                />
                <label for="property-file-upload" class="cursor-pointer flex flex-col items-center justify-center">
                  <svg class="w-12 h-12 text-gray-500 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"/>
                  </svg>
                  <span class="text-sm text-gray-600 mb-1">Click to upload photos or videos</span>
                  <span class="text-xs text-gray-500">Supports: JPG, PNG, GIF, MP4, MOV (Max 10MB each)</span>
                </label>
              </div>
            
              <!-- Selected Files Preview -->
              <div v-if="selectedFiles.length > 0" class="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <div v-for="(fileObj, index) in selectedFiles" :key="index" class="relative">
                  <div v-if="fileObj.type.startsWith('image/')" class="relative">
                    <img :src="fileObj.preview" :alt="fileObj.name" class="w-full h-24 object-cover rounded border border-gray-300" />
                    <button
                      type="button"
                      @click="removeSelectedFile(index)"
                      class="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 w-6 h-6 flex items-center justify-center"
                    >
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
                      </svg>
                    </button>
                  </div>
                  <div v-else class="relative bg-gray-100 rounded border border-gray-300 h-24 flex items-center justify-center">
                    <svg class="w-8 h-8 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"/>
                    </svg>
                    <button
                      type="button"
                      @click="removeSelectedFile(index)"
                      class="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 w-6 h-6 flex items-center justify-center"
                    >
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
                      </svg>
                    </button>
                  </div>
                  <p class="text-xs text-gray-600 mt-1 truncate">{{ fileObj.name }}</p>
                </div>
              </div>
            </div>
          </div>

          <div v-if="error" class="mt-4 rounded-md bg-red-50 p-4">
            <div class="text-sm text-red-800">{{ error }}</div>
          </div>

          <div v-if="success" class="mt-4 rounded-md bg-green-50 p-4">
            <div class="text-sm text-green-800">{{ success }}</div>
          </div>

          <div class="mt-6">
            <button
              type="submit"
              :disabled="readOnly || loading"
              class="w-full flex justify-center py-2 px-4 border border-transparent rounded-md text-sm font-medium bg-primary-600 text-white hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50"
            >
              <span v-if="loading">{{ $t('submitProperty.submitting') }}</span>
              <span v-else>{{ $t('submitProperty.submitProperty') }}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  </component>
</template>

<script setup>
import { trf } from '@/i18n/autoText'
import { notify } from '@/shared/dialogs'
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import api from '@/shared/api/client'
import { formatPrice } from '@/shared/utils'
import { OsmMapPicker } from '@/shared/components'
import PropertyTourEditor from '@/features/property/components/PropertyTourEditor.vue'
import { hasRooms, dropRoomFields } from '@/features/property/propertyTypes'
import { pendingJoinRequest } from '@/features/workspace/pendingMembership'

/** modal: shown in the portal pop-up, without the portal's own menu around it. */
defineProps({ modal: Boolean, embedded: Boolean })
const router = useRouter()
const route = useRoute()
// Waiting for the company admin's approval: shown, nothing can be changed.
const readOnly = computed(() => !!pendingJoinRequest.value)
const { t } = useI18n()

const agent = ref(null)
const buildings = ref([])
const form = ref({
  title: '',
  type: '',
  category: '',
  constructionStatus: '',
  constructionPercentage: null,
  isFullyFurnished: false,
  priceETB: null,
  priceUSD: null,
  area: null,
  bedrooms: null,
  bathrooms: null,
  floorNumber: null,
  totalFloors: null,
  address: '',
  city: '',
  state: '',
  country: '',
  zipCode: '',
  latitude: null,
  longitude: null,
  description: '',
  realEstateCompanyId: '',
  buildingId: '',
  unitNumber: ''
})

// A price the seller can see grouped as they type, and a soft warning for a figure so low
// it is almost certainly a typo (the ETB 1 "price on request" sentinel the server uses is set
// from a BLANK price, never typed here). Floors are deliberately generous so real rents pass.
const etbPreview = computed(() =>
  Number(form.value.priceETB) > 0 ? formatPrice(form.value.priceETB, 'ETB') : ''
)
const usdPreview = computed(() =>
  Number(form.value.priceUSD) > 0 ? formatPrice(form.value.priceUSD, 'USD') : ''
)
const lowEtb = computed(() => {
  const v = Number(form.value.priceETB)
  return v > 0 && v < 1000
})
const lowUsd = computed(() => {
  const v = Number(form.value.priceUSD)
  return v > 0 && v < 50
})

const loading = ref(false)
const error = ref('')
const success = ref('')
/** The property just submitted: the screen then offers its 360° tour. */
const createdId = ref('')

/** Back to the company's properties (inside the pop-up this closes it, like any portal form). */
function finish() {
  router.push('/workspace/properties')
}
const selectedFiles = ref([])
const fileInput = ref(null)
const approvedBanks = ref([])
const creditOffers = ref([])

const newCreditOffer = () => ({
  bankId: '',
  coveragePercentage: 80
})

const loadAgent = async () => {
  try {
    const response = await api.get('/real-estate-agents/me')
    agent.value = response.data
    form.value.realEstateCompanyId = agent.value.organizationId
    
    // Load buildings for this organization
    if (agent.value.organizationId) {
      try {
        const buildingsResponse = await api.get(`/buildings/companies/${agent.value.organizationId}`)
        buildings.value = buildingsResponse.data
      } catch (err) {
        console.error('Failed to load buildings:', err)
      }
    }
  } catch (err) {
    console.error('Failed to load agent:', err)
  }
}

const onBuildingChange = () => {
  if (form.value.buildingId) {
    const selectedBuilding = buildings.value.find(b => b.id === form.value.buildingId)
    if (selectedBuilding) {
      // Pre-fill address fields from building
      form.value.address = selectedBuilding.address
      form.value.city = selectedBuilding.city
      form.value.state = selectedBuilding.state
      form.value.country = selectedBuilding.country
      form.value.zipCode = selectedBuilding.zipCode
      form.value.latitude = selectedBuilding.latitude ?? null
      form.value.longitude = selectedBuilding.longitude ?? null
    }
  }
}

const loadApprovedBanks = async () => {
  try {
    const response = await api.get('/organizations', {
      params: {
        type: 'BANK',
        status: 'APPROVED'
      }
    })
    approvedBanks.value = Array.isArray(response.data) ? response.data : []
  } catch (err) {
    console.error('Failed to load banks:', err)
    approvedBanks.value = []
  }
}

const addCreditOfferRow = () => {
  creditOffers.value.push(newCreditOffer())
}

const removeCreditOfferRow = (index) => {
  creditOffers.value.splice(index, 1)
}

const validateCreditOffers = () => {
  const offers = creditOffers.value.map((offer) => ({
    bankId: (offer.bankId || '').trim(),
    coveragePercentage: Number(offer.coveragePercentage)
  }))

  if (!offers.length) {
    return { validOffers: [], validationError: '' }
  }

  const seenBanks = new Set()
  for (let i = 0; i < offers.length; i += 1) {
    const offer = offers[i]
    if (!offer.bankId) {
      return { validOffers: [], validationError: trf('Credit offer {{n}}: bank is required', { n: i + 1 }) }
    }
    if (!offer.coveragePercentage || offer.coveragePercentage <= 0 || offer.coveragePercentage > 100) {
      return { validOffers: [], validationError: trf('Credit offer {{n}}: coverage must be between 0 and 100', { n: i + 1 }) }
    }
    if (seenBanks.has(offer.bankId)) {
      return { validOffers: [], validationError: trf('Credit offer {{n}}: duplicate bank selected', { n: i + 1 }) }
    }
    seenBanks.add(offer.bankId)
  }

  return { validOffers: offers, validationError: '' }
}

// Check if buildingId is in route params
onMounted(() => {
  loadAgent()
  loadApprovedBanks()
  if (route.query.buildingId) {
    form.value.buildingId = route.query.buildingId
  }
})

// Cleanup preview URLs on unmount
onUnmounted(() => {
  selectedFiles.value.forEach(fileObj => {
    if (fileObj.preview) {
      URL.revokeObjectURL(fileObj.preview)
    }
  })
})

const handleFileSelect = (event) => {
  const files = Array.from(event.target.files || [])
  files.forEach(file => {
    if (file.size > 10 * 1024 * 1024) {
      notify(`File ${file.name} exceeds 10MB limit`)
      return
    }
    
    const fileObj = {
      file: file,
      name: file.name,
      type: file.type,
      preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : null
    }
    selectedFiles.value.push(fileObj)
  })
  
  // Reset input to allow selecting the same file again
  if (fileInput.value) {
    fileInput.value.value = ''
  }
}

const removeSelectedFile = (index) => {
  if (selectedFiles.value[index].preview) {
    URL.revokeObjectURL(selectedFiles.value[index].preview)
  }
  selectedFiles.value.splice(index, 1)
}

const handleSubmit = async () => {
  loading.value = true
  error.value = ''
  success.value = ''

  try {
    const { validOffers, validationError } = validateCreditOffers()
    if (validationError) {
      error.value = validationError
      return
    }

    // Create property first (without images)
    const propertyData = {
      ...form.value
    }
    // A shop or land has no bedrooms, bathrooms or furnishing.
    dropRoomFields(propertyData)

    // Remove images from propertyData as we'll upload them separately
    delete propertyData.images

    const response = await api.post('/properties', propertyData)
    const createdProperty = response.data
    
    // Upload images if any were selected
    if (selectedFiles.value.length > 0) {
      const formData = new FormData()
      selectedFiles.value.forEach(fileObj => {
        formData.append('files', fileObj.file)
      })
      
      // Do not set Content-Type: let the browser set multipart/form-data with boundary
      await api.post(`/properties/${createdProperty.id}/images`, formData)
    }

    let failedOffersCount = 0
    if (validOffers.length > 0) {
      const offerResults = await Promise.allSettled(
        validOffers.map((offer) =>
          api.post(
            `/properties/${createdProperty.id}/financing-offers`,
            { coveragePercentage: offer.coveragePercentage },
            { params: { bankId: offer.bankId } }
          )
        )
      )
      failedOffersCount = offerResults.filter((result) => result.status === 'rejected').length
    }
    
    success.value = failedOffersCount > 0
      ? `${t('submitProperty.propertySubmitted')} (${trf('{{n}} credit offer(s) failed to save.', { n: failedOffersCount })})`
      : t('submitProperty.propertySubmitted')
    // Stay here for the optional 360° tour; "Done" goes back to the workspace's properties.
    createdId.value = createdProperty.id
  } catch (err) {
    error.value = err.response?.data?.message || t('submitProperty.submitFailed')
  } finally {
    loading.value = false
  }
}
</script>
