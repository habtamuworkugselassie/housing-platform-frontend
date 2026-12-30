<template>
  <WorkspaceLayout active="banking">
    <div class="mb-8">
      <h1 class="text-3xl font-bold text-gray-900">Banking Dashboard</h1>
      <p class="mt-2 text-sm text-gray-500">{{ $t('banking.dashboardSubtitle') }}</p>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="text-center py-12">
      <div class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-200"></div>
      <p class="mt-2 text-sm text-gray-500">Loading...</p>
    </div>

    <!-- Error State -->
    <div v-if="error" class="bg-red-900/40 border border-red-500/30 rounded-lg p-4 mb-6">
      <p class="text-sm text-red-200">{{ error }}</p>
    </div>

    <!-- Bank Info -->
    <div v-if="bank" class="bg-white border border-gray-200 rounded-lg p-6 mb-6 hover:border-primary-400 hover:bg-primary-50 transition-colors">
      <OrgDocumentReviewsSummary :org="bank" class="mb-4" />
      <div class="flex justify-between items-center mb-4">
        <h2 class="text-xl font-semibold text-gray-900">Bank Information</h2>
        <button
          v-if="!readOnly"
          type="button"
          @click="openEditBankModal"
          class="px-4 py-2 border border-gray-300 rounded-md text-gray-900 hover:bg-primary-50 hover:border-primary-400 transition-colors"
        >
          Edit bank
        </button>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label class="text-sm font-medium text-gray-500">Bank Name</label>
          <p class="mt-1 text-sm text-gray-900">{{ bank.name }}</p>
        </div>
        <div>
          <label class="text-sm font-medium text-gray-500">Status</label>
          <p class="mt-1">
            <span :class="[
              'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
              bank.status === 'APPROVED' ? 'bg-green-100 text-green-800' : 'bg-primary-50 text-gray-900'
            ]">
              {{ bank.status }}
            </span>
          </p>
        </div>
        <div>
          <label class="text-sm font-medium text-gray-500">Email</label>
          <p class="mt-1 text-sm text-gray-900">{{ bank.email || 'N/A' }}</p>
        </div>
        <div>
          <label class="text-sm font-medium text-gray-500">Phone</label>
          <p class="mt-1 text-sm text-gray-900">{{ bank.phoneNumber || 'N/A' }}</p>
        </div>
        <div>
          <label class="text-sm font-medium text-gray-500">Business Registration</label>
          <p v-if="bank.businessRegistrationNumber" class="mt-1 text-sm text-gray-900">Number: {{ bank.businessRegistrationNumber }}</p>
          <p class="mt-1 text-sm text-gray-900">
            <a v-if="isDocumentUrl(bank.businessRegistration)" :href="mediaUrl(bank.businessRegistration)" target="_blank" rel="noopener" class="text-gray-900 hover:underline">View document</a>
            <span v-else>{{ bank.businessRegistration || 'N/A' }}</span>
          </p>
        </div>
        <div>
          <label class="text-sm font-medium text-gray-500">License</label>
          <p v-if="bank.licenseNumber" class="mt-1 text-sm text-gray-900">Number: {{ bank.licenseNumber }}</p>
          <p class="mt-1 text-sm text-gray-900">
            <a v-if="isDocumentUrl(bank.license)" :href="mediaUrl(bank.license)" target="_blank" rel="noopener" class="text-gray-900 hover:underline">View document</a>
            <span v-else>{{ bank.license || 'N/A' }}</span>
          </p>
        </div>
        <div>
          <label class="text-sm font-medium text-gray-500">VAT Registration</label>
          <p v-if="bank.vatNumber" class="mt-1 text-sm text-gray-900">Number: {{ bank.vatNumber }}</p>
          <p class="mt-1 text-sm text-gray-900">
            <a v-if="isDocumentUrl(bank.vatRegistration)" :href="mediaUrl(bank.vatRegistration)" target="_blank" rel="noopener" class="text-gray-900 hover:underline">View document</a>
            <span v-else>{{ bank.vatRegistration || 'N/A' }}</span>
          </p>
        </div>
        <div>
          <label class="text-sm font-medium text-gray-500">TIN Registration</label>
          <p v-if="bank.tinNumber" class="mt-1 text-sm text-gray-900">Number: {{ bank.tinNumber }}</p>
          <p class="mt-1 text-sm text-gray-900">
            <a v-if="isDocumentUrl(bank.tinRegistration)" :href="mediaUrl(bank.tinRegistration)" target="_blank" rel="noopener" class="text-gray-900 hover:underline">View document</a>
            <span v-else>{{ bank.tinRegistration || 'N/A' }}</span>
          </p>
        </div>
      </div>
    </div>

    <!-- Edit Bank Modal -->
    <div
      v-if="showEditBankModal"
      class="fixed inset-0 bg-white overflow-y-auto z-50 flex items-start justify-center pt-12 pb-12"
      @click.self="showEditBankModal = false"
    >
      <div class="relative mx-auto p-6 border border-gray-200 w-full max-w-2xl rounded-lg bg-white text-gray-900">
        <div class="flex justify-between items-center mb-6">
          <h3 class="text-lg font-medium text-gray-900">Edit bank</h3>
          <button type="button" @click="showEditBankModal = false" class="text-gray-500 hover:text-primary-700">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <form @submit.prevent="updateBank" class="space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-600">Bank name *</label>
              <input v-model="bankForm.name" type="text" required class="mt-1 block w-full border border-gray-300 bg-gray-50 text-gray-900 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-600">Registration number</label>
              <input v-model="bankForm.registrationNumber" type="text" class="mt-1 block w-full border border-gray-300 bg-gray-50 text-gray-900 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400" />
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-600">Business Registration</label>
              <input v-model="bankForm.businessRegistrationNumber" type="text" placeholder="Registration number" class="mt-1 block w-full border border-gray-300 bg-gray-50 text-gray-900 placeholder-gray-400 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400" />
              <input v-model="bankForm.businessRegistration" type="text" placeholder="Document URL or upload below" class="mt-1 block w-full border border-gray-300 bg-gray-50 text-gray-900 placeholder-gray-400 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400" />
              <div class="mt-1 flex items-center gap-2">
                <input type="file" accept=".pdf,image/*,.doc,.docx" class="hidden" :ref="el => { bankDocInputRefs.businessRegistration = el }" @change="ev => onUploadBankDocument(ev, 'BUSINESS_REGISTRATION', 'businessRegistration')" />
                <button type="button" :disabled="bankDocUploading.businessRegistration" class="text-sm px-2 py-1 border border-gray-300 rounded text-gray-600 hover:border-primary-400 disabled:opacity-50" @click="bankDocInputRefs.businessRegistration?.click()">{{ bankDocUploading.businessRegistration ? 'Uploading…' : 'Upload document' }}</button>
                <a v-if="isDocumentUrl(bankForm.businessRegistration)" :href="mediaUrl(bankForm.businessRegistration)" target="_blank" rel="noopener" class="text-sm text-gray-900 hover:underline">View document</a>
              </div>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-600">License</label>
              <input v-model="bankForm.licenseNumber" type="text" placeholder="License number" class="mt-1 block w-full border border-gray-300 bg-gray-50 text-gray-900 placeholder-gray-400 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400" />
              <input v-model="bankForm.license" type="text" placeholder="Document URL or upload below" class="mt-1 block w-full border border-gray-300 bg-gray-50 text-gray-900 placeholder-gray-400 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400" />
              <div class="mt-1 flex items-center gap-2">
                <input type="file" accept=".pdf,image/*,.doc,.docx" class="hidden" :ref="el => { bankDocInputRefs.license = el }" @change="ev => onUploadBankDocument(ev, 'LICENSE', 'license')" />
                <button type="button" :disabled="bankDocUploading.license" class="text-sm px-2 py-1 border border-gray-300 rounded text-gray-600 hover:border-primary-400 disabled:opacity-50" @click="bankDocInputRefs.license?.click()">{{ bankDocUploading.license ? 'Uploading…' : 'Upload document' }}</button>
                <a v-if="isDocumentUrl(bankForm.license)" :href="mediaUrl(bankForm.license)" target="_blank" rel="noopener" class="text-sm text-gray-900 hover:underline">View document</a>
              </div>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-600">VAT Registration</label>
              <input v-model="bankForm.vatNumber" type="text" placeholder="VAT number" class="mt-1 block w-full border border-gray-300 bg-gray-50 text-gray-900 placeholder-gray-400 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400" />
              <input v-model="bankForm.vatRegistration" type="text" placeholder="Document URL or upload below" class="mt-1 block w-full border border-gray-300 bg-gray-50 text-gray-900 placeholder-gray-400 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400" />
              <div class="mt-1 flex items-center gap-2">
                <input type="file" accept=".pdf,image/*,.doc,.docx" class="hidden" :ref="el => { bankDocInputRefs.vatRegistration = el }" @change="ev => onUploadBankDocument(ev, 'VAT_REGISTRATION', 'vatRegistration')" />
                <button type="button" :disabled="bankDocUploading.vatRegistration" class="text-sm px-2 py-1 border border-gray-300 rounded text-gray-600 hover:border-primary-400 disabled:opacity-50" @click="bankDocInputRefs.vatRegistration?.click()">{{ bankDocUploading.vatRegistration ? 'Uploading…' : 'Upload document' }}</button>
                <a v-if="isDocumentUrl(bankForm.vatRegistration)" :href="mediaUrl(bankForm.vatRegistration)" target="_blank" rel="noopener" class="text-sm text-gray-900 hover:underline">View document</a>
              </div>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-600">TIN Registration</label>
              <input v-model="bankForm.tinNumber" type="text" placeholder="TIN number" class="mt-1 block w-full border border-gray-300 bg-gray-50 text-gray-900 placeholder-gray-400 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400" />
              <input v-model="bankForm.tinRegistration" type="text" placeholder="Document URL or upload below" class="mt-1 block w-full border border-gray-300 bg-gray-50 text-gray-900 placeholder-gray-400 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400" />
              <div class="mt-1 flex items-center gap-2">
                <input type="file" accept=".pdf,image/*,.doc,.docx" class="hidden" :ref="el => { bankDocInputRefs.tinRegistration = el }" @change="ev => onUploadBankDocument(ev, 'TIN_REGISTRATION', 'tinRegistration')" />
                <button type="button" :disabled="bankDocUploading.tinRegistration" class="text-sm px-2 py-1 border border-gray-300 rounded text-gray-600 hover:border-primary-400 disabled:opacity-50" @click="bankDocInputRefs.tinRegistration?.click()">{{ bankDocUploading.tinRegistration ? 'Uploading…' : 'Upload document' }}</button>
                <a v-if="isDocumentUrl(bankForm.tinRegistration)" :href="mediaUrl(bankForm.tinRegistration)" target="_blank" rel="noopener" class="text-sm text-gray-900 hover:underline">View document</a>
              </div>
            </div>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-600">Address</label>
            <input v-model="bankForm.address" type="text" class="mt-1 block w-full border border-gray-300 bg-gray-50 text-gray-900 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400" />
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-600">City</label>
              <input v-model="bankForm.city" type="text" class="mt-1 block w-full border border-gray-300 bg-gray-50 text-gray-900 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-600">Country</label>
              <input v-model="bankForm.country" type="text" class="mt-1 block w-full border border-gray-300 bg-gray-50 text-gray-900 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400" />
            </div>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-600 mb-1">{{ $t('property.locationMap') }} / {{ $t('admin.pickLocation') }}</label>
            <OsmMapPicker
              :model-value="(bankForm.latitude != null && bankForm.longitude != null) ? { lat: bankForm.latitude, lng: bankForm.longitude } : null"
              @update:latitude="(v) => (bankForm.latitude = v)"
              @update:longitude="(v) => (bankForm.longitude = v)"
              height="240px"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-600 mb-1">Phone numbers</label>
            <div v-for="(phone, idx) in bankForm.phoneNumbers" :key="idx" class="flex gap-2 mb-2">
              <CountryCodePhoneInput
                :country-code="phone.countryCode"
                :number="phone.number"
                placeholder="Phone"
                class="flex-1"
                @update:country-code="phone.countryCode = $event"
                @update:number="phone.number = $event"
              />
              <button v-if="bankForm.phoneNumbers.length > 1" type="button" class="p-2 text-gray-400 hover:text-red-600 border border-gray-300 rounded" @click="bankForm.phoneNumbers.splice(idx, 1)">×</button>
            </div>
            <button type="button" class="text-sm text-gray-900 hover:text-primary-700" @click="bankForm.phoneNumbers.push({ countryCode: DEFAULT_COUNTRY_CODE, number: '' })">+ Add phone</button>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-600">Email</label>
            <input v-model="bankForm.email" type="email" class="mt-1 block w-full border border-gray-300 bg-gray-50 text-gray-900 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-600">Website</label>
            <input v-model="bankForm.website" type="url" class="mt-1 block w-full border border-gray-300 bg-gray-50 text-gray-900 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400" />
          </div>
          <div class="sm:col-span-2 border-t border-gray-200 pt-4">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-medium text-gray-500">{{ $t('organization.facebook') }}</label>
                <input v-model="bankForm.facebookUrl" type="url" class="mt-1 block w-full border border-gray-300 bg-gray-50 text-gray-900 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400" />
              </div>
              <div>
                <label class="block text-xs font-medium text-gray-500">{{ $t('organization.instagram') }}</label>
                <input v-model="bankForm.instagramUrl" type="url" class="mt-1 block w-full border border-gray-300 bg-gray-50 text-gray-900 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400" />
              </div>
              <div>
                <label class="block text-xs font-medium text-gray-500">{{ $t('organization.linkedin') }}</label>
                <input v-model="bankForm.linkedinUrl" type="url" class="mt-1 block w-full border border-gray-300 bg-gray-50 text-gray-900 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400" />
              </div>
              <div>
                <label class="block text-xs font-medium text-gray-500">{{ $t('organization.twitter') }}</label>
                <input v-model="bankForm.twitterUrl" type="url" class="mt-1 block w-full border border-gray-300 bg-gray-50 text-gray-900 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400" />
              </div>
              <div class="sm:col-span-2">
                <label class="block text-xs font-medium text-gray-500">{{ $t('organization.youtube') }}</label>
                <input v-model="bankForm.youtubeUrl" type="url" class="mt-1 block w-full border border-gray-300 bg-gray-50 text-gray-900 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400" />
              </div>
            </div>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-600">Description</label>
            <textarea v-model="bankForm.description" rows="3" class="mt-1 block w-full border border-gray-300 bg-gray-50 text-gray-900 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400"></textarea>
          </div>
          <p v-if="bankFormError" class="text-sm text-red-600" role="alert" data-testid="bank-edit-error">{{ bankFormError }}</p>
          <div class="flex justify-end gap-3 pt-4">
            <button type="button" @click="showEditBankModal = false" class="px-4 py-2 border border-gray-300 rounded-md text-gray-900 hover:bg-primary-50">Cancel</button>
            <button type="submit" :disabled="bankFormSaving" class="px-4 py-2 bg-white text-black rounded-md hover:bg-primary-100 disabled:opacity-50">Save</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Stats Cards -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
      <div class="bg-white border border-gray-200 rounded-lg p-6 hover:border-primary-400 hover:bg-primary-50 transition-colors">
        <div class="flex items-center">
          <div class="flex-shrink-0 bg-blue-500/30 rounded-md p-3">
            <svg class="h-6 w-6 text-blue-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
          </div>
          <div class="ml-4">
            <p class="text-sm font-medium text-gray-500">Credit Products</p>
            <p class="text-2xl font-semibold text-gray-900">{{ stats.creditProducts }}</p>
          </div>
        </div>
      </div>

      <div class="bg-white border border-gray-200 rounded-lg p-6 hover:border-primary-400 hover:bg-primary-50 transition-colors">
        <div class="flex items-center">
          <div class="flex-shrink-0 bg-green-500/30 rounded-md p-3">
            <svg class="h-6 w-6 text-green-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
          </div>
          <div class="ml-4">
            <p class="text-sm font-medium text-gray-500">Active Offers</p>
            <p class="text-2xl font-semibold text-gray-900">{{ stats.activeOffers }}</p>
          </div>
        </div>
      </div>

      <div class="bg-white border border-gray-200 rounded-lg p-6 hover:border-primary-400 hover:bg-primary-50 transition-colors">
        <div class="flex items-center">
          <div class="flex-shrink-0 bg-primary-50 rounded-md p-3">
            <svg class="h-6 w-6 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
          </div>
          <div class="ml-4">
            <p class="text-sm font-medium text-gray-500">Pending Offers</p>
            <p class="text-2xl font-semibold text-gray-900">{{ stats.pendingOffers }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Quick Actions -->
    <div class="bg-white border border-gray-200 rounded-lg p-6 mb-8 hover:border-primary-400 hover:bg-primary-50 transition-colors">
      <h2 class="text-xl font-semibold text-gray-900 mb-4">Quick Actions</h2>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <router-link
          :to="bank ? `/workspace/banking/${bank.id}/credit-products` : '#'"
          :class="[
            'flex items-center p-4 border-2 rounded-lg transition-colors text-gray-900',
            bank ? 'border-gray-200 hover:border-primary-400 hover:bg-primary-50' : 'border-gray-200 opacity-50 cursor-not-allowed'
          ]"
        >
          <div class="flex-shrink-0 bg-primary-50 rounded-md p-3">
            <svg class="h-6 w-6 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
          </div>
          <div class="ml-4">
            <h3 class="text-lg font-medium text-gray-900">Manage Credit Products</h3>
            <p class="text-sm text-gray-500">{{ $t('banking.createManageCreditProducts') }}</p>
          </div>
        </router-link>

        <router-link
          :to="bank ? `/workspace/banking/${bank.id}/financing-offers` : '#'"
          :class="[
            'flex items-center p-4 border-2 rounded-lg transition-colors text-gray-900',
            bank ? 'border-gray-200 hover:border-primary-400 hover:bg-primary-50' : 'border-gray-200 opacity-50 cursor-not-allowed'
          ]"
        >
          <div class="flex-shrink-0 bg-green-500/30 rounded-md p-3">
            <svg class="h-6 w-6 text-green-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
          </div>
          <div class="ml-4">
            <h3 class="text-lg font-medium text-gray-900">Manage Financing Offers</h3>
            <p class="text-sm text-gray-500">{{ $t('banking.createManageFinancingOffers') }}</p>
          </div>
        </router-link>

        <router-link
          to="/workspace/banking/loan-applications"
          class="flex items-center p-4 border-2 border-gray-200 rounded-lg hover:border-primary-400 hover:bg-primary-50 transition-colors cursor-pointer text-gray-900"
        >
          <div class="flex-shrink-0 bg-purple-500/30 rounded-md p-3">
            <svg class="h-6 w-6 text-purple-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
          </div>
          <div class="ml-4">
            <h3 class="text-lg font-medium text-gray-900">Review Loan Applications</h3>
            <p class="text-sm text-gray-500">{{ $t('banking.reviewApproveLoans') }}</p>
          </div>
        </router-link>
      </div>
    </div>

    <!-- Recent Activity -->
    <div class="bg-white border border-gray-200 rounded-lg overflow-hidden">
      <div class="px-6 py-4 border-b border-gray-200">
        <h2 class="text-xl font-semibold text-gray-900">Recent Credit Products</h2>
      </div>
      <div class="p-6">
        <div v-if="recentProducts.length === 0" class="text-center py-8">
          <p class="text-sm text-gray-500">{{ $t('banking.noCreditProductsCreateFirst') }}</p>
        </div>
        <div v-else class="space-y-4">
          <div
            v-for="product in recentProducts"
            :key="product.id"
            class="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-primary-400 hover:bg-primary-50 transition-colors"
          >
            <div>
              <h3 class="text-sm font-medium text-gray-900">{{ product.name }}</h3>
              <p class="text-xs text-gray-500 mt-1">{{ product.productType }} • {{ product.interestRate }}% interest</p>
            </div>
            <span :class="[
              'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
              product.status === 'ACTIVE' ? 'bg-green-100 text-green-800' : 'bg-primary-50 text-gray-900'
            ]">
              {{ product.status }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </WorkspaceLayout>
</template>

<script setup>
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import { ref, computed, onMounted } from 'vue'
import { pendingJoinRequest } from '@/features/workspace/pendingMembership'
import api, { mediaUrl } from '@/shared/api/client'
import { useAuthStore } from '@/features/auth'
import CountryCodePhoneInput from '@/shared/components/CountryCodePhoneInput.vue'
import { OsmMapPicker } from '@/shared/components'
import OrgDocumentReviewsSummary from '@/shared/components/OrgDocumentReviewsSummary.vue'
import { DEFAULT_COUNTRY_CODE } from '@/shared/data/countryCodes'

const authStore = useAuthStore()

const loading = ref(false)
const error = ref('')
const bank = ref(null)
// Waiting for the company admin's approval: the bank is shown, not editable.
const readOnly = computed(() => !!pendingJoinRequest.value)
const stats = ref({
  creditProducts: 0,
  activeOffers: 0,
  pendingOffers: 0
})
const recentProducts = ref([])
const showEditBankModal = ref(false)
const bankFormError = ref('')
const bankFormSaving = ref(false)
const bankForm = ref({
  name: '',
  registrationNumber: '',
  businessRegistration: '',
  license: '',
  vatRegistration: '',
  tinRegistration: '',
  businessRegistrationNumber: '',
  licenseNumber: '',
  vatNumber: '',
  tinNumber: '',
  address: '',
  city: '',
  country: '',
  latitude: null,
  longitude: null,
  phoneNumbers: [{ countryCode: DEFAULT_COUNTRY_CODE, number: '' }],
  email: '',
  website: '',
  facebookUrl: '',
  instagramUrl: '',
  linkedinUrl: '',
  twitterUrl: '',
  youtubeUrl: '',
  description: ''
})
const bankDocUploading = ref({ businessRegistration: false, license: false, vatRegistration: false, tinRegistration: false })
const bankDocInputRefs = { businessRegistration: null, license: null, vatRegistration: null, tinRegistration: null }

function isDocumentUrl(value) {
  if (value == null || typeof value !== 'string') return false
  const v = value.trim()
  return v.startsWith('/api/') || v.startsWith('http://') || v.startsWith('https://')
}

function openEditBankModal() {
  if (!bank.value) return
  const b = bank.value
  bankForm.value = {
    name: b.name || '',
    registrationNumber: b.registrationNumber || '',
    businessRegistration: b.businessRegistration || '',
    license: b.license || '',
    vatRegistration: b.vatRegistration || '',
    tinRegistration: b.tinRegistration || '',
    businessRegistrationNumber: b.businessRegistrationNumber || '',
    licenseNumber: b.licenseNumber || '',
    vatNumber: b.vatNumber || '',
    tinNumber: b.tinNumber || '',
    address: b.address || '',
    city: b.city || '',
    country: b.country || '',
    latitude: b.latitude ?? null,
    longitude: b.longitude ?? null,
    phoneNumbers: (b.phoneNumbers && b.phoneNumbers.length > 0)
      ? b.phoneNumbers.map(p => ({ countryCode: p.countryCode || DEFAULT_COUNTRY_CODE, number: p.number || '' }))
      : (b.phoneNumber ? [{ countryCode: DEFAULT_COUNTRY_CODE, number: (b.phoneNumber || '').replace(/^\+\d+\s*/, '') }] : [{ countryCode: DEFAULT_COUNTRY_CODE, number: '' }]),
    email: b.email || '',
    website: b.website || '',
    facebookUrl: b.facebookUrl || '',
    instagramUrl: b.instagramUrl || '',
    linkedinUrl: b.linkedinUrl || '',
    twitterUrl: b.twitterUrl || '',
    youtubeUrl: b.youtubeUrl || '',
    description: b.description || ''
  }
  bankFormError.value = ''
  showEditBankModal.value = true
}

async function updateBank() {
  if (!bank.value?.id) return
  bankFormSaving.value = true
  bankFormError.value = ''
  try {
    const phoneNumbers = (bankForm.value.phoneNumbers || [])
      .filter(p => (p.number || '').trim())
      .map(p => ({ countryCode: p.countryCode || DEFAULT_COUNTRY_CODE, number: (p.number || '').trim() }))
    const { data } = await api.put(`/organizations/${bank.value.id}`, {
      name: bankForm.value.name,
      registrationNumber: bankForm.value.registrationNumber || undefined,
      businessRegistration: bankForm.value.businessRegistration || undefined,
      license: bankForm.value.license || undefined,
      vatRegistration: bankForm.value.vatRegistration || undefined,
      tinRegistration: bankForm.value.tinRegistration || undefined,
      businessRegistrationNumber: bankForm.value.businessRegistrationNumber || undefined,
      licenseNumber: bankForm.value.licenseNumber || undefined,
      vatNumber: bankForm.value.vatNumber || undefined,
      tinNumber: bankForm.value.tinNumber || undefined,
      type: bank.value.type,
      address: bankForm.value.address || undefined,
      city: bankForm.value.city || undefined,
      country: bankForm.value.country || undefined,
      latitude: bankForm.value.latitude ?? undefined,
      longitude: bankForm.value.longitude ?? undefined,
      phoneNumbers: phoneNumbers.length ? phoneNumbers : [{ countryCode: DEFAULT_COUNTRY_CODE, number: '' }],
      email: bankForm.value.email || undefined,
      website: bankForm.value.website || undefined,
      facebookUrl: bankForm.value.facebookUrl || undefined,
      instagramUrl: bankForm.value.instagramUrl || undefined,
      linkedinUrl: bankForm.value.linkedinUrl || undefined,
      twitterUrl: bankForm.value.twitterUrl || undefined,
      youtubeUrl: bankForm.value.youtubeUrl || undefined,
      description: bankForm.value.description || undefined
    })
    bank.value = data
    showEditBankModal.value = false
  } catch (err) {
    bankFormError.value = err?.response?.data?.message || 'Failed to update bank'
  } finally {
    bankFormSaving.value = false
  }
}

async function onUploadBankDocument(ev, documentType, formKey) {
  const file = ev.target?.files?.[0]
  if (!file || !bank.value?.id) {
    ev.target.value = ''
    return
  }
  bankDocUploading.value[formKey] = true
  bankFormError.value = ''
  try {
    const formData = new FormData()
    formData.append('documentType', documentType)
    formData.append('file', file)
    const { data } = await api.post(`/organizations/${bank.value.id}/documents`, formData)
    bank.value = data
    bankForm.value[formKey] = data[formKey] ?? ''
  } catch (err) {
    bankFormError.value = err?.response?.data?.message || 'Failed to upload document'
  } finally {
    bankDocUploading.value[formKey] = false
    ev.target.value = ''
  }
}

const loadDashboardData = async () => {
  if (!authStore.hasRole('BANKER')) {
    error.value = 'You must be a banker to access this page'
    return
  }

  loading.value = true
  error.value = ''

  try {
    // Load bank information
    const bankResponse = await api.get('/organizations/my-bank')
    bank.value = bankResponse.data

    // Load credit products
    const productsResponse = await api.get(`/banks/${bank.value.id}/credit-products`)
    const products = productsResponse.data
    stats.value.creditProducts = products.length
    recentProducts.value = products.slice(0, 5)

    // Load financing offers
    const offersResponse = await api.get(`/banks/${bank.value.id}/financing-offers`)
    const offers = offersResponse.data
    stats.value.activeOffers = offers.filter(o => o.status === 'ACTIVE').length
    stats.value.pendingOffers = offers.filter(o => o.status === 'PENDING_APPROVAL').length
  } catch (err) {
    console.error('Failed to load dashboard data:', err)
    error.value = err.response?.data?.message || 'Failed to load dashboard data'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadDashboardData()
})
</script>