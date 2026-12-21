<template>
  <!-- A signed-in form: inside the workspace, or in the portal pop-up (modal) without its menu. -->
  <component :is="modal ? 'div' : WorkspaceLayout" v-bind="modal ? {} : { active: 'companyProfile' }">
  <div class="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
    <div class="w-full rounded-3xl border border-gray-200 bg-white p-8 shadow-[0_24px_60px_-30px_rgba(46,16,101,0.35)] sm:p-10">
      <p class="mb-3 inline-flex items-center gap-2 rounded-full border border-primary-100 bg-primary-50 px-3 py-1 text-[12px] font-bold uppercase tracking-[0.12em] text-primary-700"><span class="h-1.5 w-1.5 rounded-full bg-gold-500" aria-hidden="true" />{{ $t('auth.registerEyebrow') }}</p><h2 class="mb-2 text-3xl font-extrabold tracking-tight text-gray-900">Register your company</h2>
      <p class="mb-6 text-sm text-gray-600">Banks, developers, contractors, suppliers and every other company in construction and real estate register here.</p>
      
      <form @submit.prevent="handleSubmit">
        <div class="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div class="sm:col-span-2">
            <label for="type" class="block text-sm font-medium text-gray-700">Company type *</label>
            <select id="type" v-model="form.type" required class="input" data-testid="company-type">
              <option value="" disabled>Choose what your company does</option>
              <option v-for="c in companyTypes" :key="c.type" :value="c.type">{{ $t(c.labelKey) }}</option>
            </select>
            <p v-if="!companyTypes.length" class="mt-2 text-sm text-red-700" data-testid="no-company-account">
              <span>This is a buyer account, so it cannot register a company. A company is registered from a company account.</span>
            </p>
          </div>

          <div class="sm:col-span-2">
            <label for="name" class="block text-sm font-medium text-gray-700">Company Name *</label>
            <input
              id="name"
              v-model="form.name"
              type="text"
              required
              class="input"
            />
          </div>

          <div>
            <label for="registrationNumber" class="block text-sm font-medium text-gray-700">Legal Registration Number</label>
            <input
              id="registrationNumber"
              v-model="form.registrationNumber"
              type="text"
              class="input"
            />
          </div>

          <div>
            <label for="email" class="block text-sm font-medium text-gray-700">Email *</label>
            <input
              id="email"
              v-model="form.email"
              type="email"
              required
              class="input"
            />
          </div>

          <div class="sm:col-span-2">
            <label class="block text-sm font-medium text-gray-700 mb-1">{{ $t('auth.phoneNumber') }} *</label>
            <div class="space-y-2">
              <div
                v-for="(phone, idx) in form.phoneNumbers"
                :key="idx"
                class="flex items-center gap-2"
              >
                <CountryCodePhoneInput
                  :country-code="phone.countryCode"
                  :number="phone.number"
                  :placeholder="$t('admin.orgPhonePlaceholder')"
                  class="flex-1 min-w-0"
                  @update:country-code="phone.countryCode = $event"
                  @update:number="phone.number = $event"
                />
                <button
                  v-if="form.phoneNumbers.length > 1"
                  type="button"
                  class="flex-shrink-0 p-2 text-gray-500 hover:text-red-600 rounded border border-gray-300 hover:border-red-400 transition-colors"
                  :aria-label="$t('admin.removePhone')"
                  @click="form.phoneNumbers.splice(idx, 1)"
                >
                  ×
                </button>
              </div>
              <button
                type="button"
                class="text-sm font-semibold text-primary-700 hover:text-primary-900 transition-colors"
                @click="form.phoneNumbers.push({ countryCode: DEFAULT_COUNTRY_CODE, number: '' })"
              >
                + {{ $t('admin.addPhone') }}
              </button>
            </div>
          </div>

          <div>
            <label for="address" class="block text-sm font-medium text-gray-700">Street Address</label>
            <input
              id="address"
              v-model="form.address"
              type="text"
              class="input"
            />
          </div>

          <div>
            <label for="city" class="block text-sm font-medium text-gray-700">City *</label>
            <input
              id="city"
              v-model="form.city"
              type="text"
              required
              class="input"
            />
          </div>

          <div>
            <label for="country" class="block text-sm font-medium text-gray-700">Country *</label>
            <input
              id="country"
              v-model="form.country"
              type="text"
              required
              class="input"
            />
          </div>

          <div class="sm:col-span-2">
            <label for="website" class="block text-sm font-medium text-gray-700">Website</label>
            <input
              id="website"
              v-model="form.website"
              type="url"
              class="input"
            />
          </div>

          <div class="sm:col-span-2 border-t border-gray-200 pt-4">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label for="fb" class="block text-xs font-medium text-gray-600">{{ $t('organization.facebook') }}</label>
                <input id="fb" v-model="form.facebookUrl" type="url" class="input" />
              </div>
              <div>
                <label for="ig" class="block text-xs font-medium text-gray-600">{{ $t('organization.instagram') }}</label>
                <input id="ig" v-model="form.instagramUrl" type="url" class="input" />
              </div>
              <div>
                <label for="li" class="block text-xs font-medium text-gray-600">{{ $t('organization.linkedin') }}</label>
                <input id="li" v-model="form.linkedinUrl" type="url" class="input" />
              </div>
              <div>
                <label for="tw" class="block text-xs font-medium text-gray-600">{{ $t('organization.twitter') }}</label>
                <input id="tw" v-model="form.twitterUrl" type="url" class="input" />
              </div>
              <div class="sm:col-span-2">
                <label for="yt" class="block text-xs font-medium text-gray-600">{{ $t('organization.youtube') }}</label>
                <input id="yt" v-model="form.youtubeUrl" type="url" class="input" />
              </div>
            </div>
          </div>

          <div class="sm:col-span-2">
            <label for="description" class="block text-sm font-medium text-gray-700">Description</label>
            <textarea
              id="description"
              v-model="form.description"
              rows="4"
              class="input"
            />
          </div>
        </div>

        <div v-if="error" class="mt-4 rounded-md border border-red-200 bg-red-50 p-4" role="alert">
          <div class="text-sm text-red-700">{{ error }}</div>
        </div>

        <div v-if="success" class="mt-4 rounded-md border border-green-200 bg-green-50 p-4" role="status">
          <div class="text-sm text-green-800">{{ success }}</div>
        </div>

        <div class="mt-6">
          <button
            type="submit"
            :disabled="loading || !companyTypes.length"
            class="btn btn-primary w-full justify-center disabled:opacity-50"
          >
            <span v-if="loading">Submitting...</span>
            <span v-else>Register Company</span>
          </button>
        </div>

        <p class="mt-4 text-sm text-gray-500">
          * Required fields. Your company is reviewed and approved by an administrator before it appears in the directory and can sell, bid or list properties.
        </p>
      </form>
    </div>
  </div>
  </component>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { DIRECTORY_CATEGORIES } from '@/features/directory/directoryCategories'
import { portalRoleOf } from '@/features/identity/companyTypes'
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import { tr } from '@/i18n/autoText'
import { useAuthStore } from '@/features/auth'
import api from '@/shared/api/client'
import CountryCodePhoneInput from '@/shared/components/CountryCodePhoneInput.vue'
import { DEFAULT_COUNTRY_CODE } from '@/shared/data/countryCodes'

/** modal: shown in the portal pop-up, without the workspace menu around it. */
defineProps({ modal: Boolean, embedded: Boolean })

const router = useRouter()
const route = useRoute()
const auth = useAuthStore()

/**
 * The company types this account can register: the ones whose portal it signs in to (a realtor:
 * real estate; a banker: a bank; a supplier account: suppliers, contractors, consultants, insurers,
 * media and finishing trades, who share that portal). The backend links the person to the company
 * by the same rule (OrganizationRoles).
 */
const companyTypes = DIRECTORY_CATEGORIES.filter((c) => auth.hasRole(portalRoleOf(c.type)))
/** ?type=BANK picks it in advance; with only one type to choose, it is chosen. */
const presetType = companyTypes.some((c) => c.type === route.query.type)
  ? route.query.type
  : companyTypes.length === 1 ? companyTypes[0].type : ''

const form = ref({
  name: '',
  registrationNumber: '',
  email: '',
  phoneNumbers: [{ countryCode: DEFAULT_COUNTRY_CODE, number: '' }],
  address: '',
  city: '',
  country: '',
  website: '',
  facebookUrl: '',
  instagramUrl: '',
  linkedinUrl: '',
  twitterUrl: '',
  youtubeUrl: '',
  description: '',
  type: presetType
})

const loading = ref(false)
const error = ref('')
const success = ref('')
const hasOrganization = ref(false)

// Check if user already has an organization
const checkExistingOrganization = async () => {
  try {
    const response = await api.get('/organizations/mine')
    if (response.data) {
      hasOrganization.value = true
      // Redirect to dashboard if they already have a company
      router.push('/workspace')
    }
  } catch (err) {
    // User doesn't have an organization yet, allow registration
    hasOrganization.value = false
  }
}

const handleSubmit = async () => {
  loading.value = true
  error.value = ''
  success.value = ''

  try {
    const phoneNumbers = (form.value.phoneNumbers || [])
      .filter((p) => (p.number || '').trim())
      .map((p) => ({ countryCode: p.countryCode || DEFAULT_COUNTRY_CODE, number: (p.number || '').trim() }))
    if (!phoneNumbers.length) {
      error.value = tr('Please add at least one phone number.')
      loading.value = false
      return
    }
    const { phoneNumbers: _pn, ...rest } = form.value
    await api.post('/organizations', { ...rest, phoneNumbers })
    // The account now belongs to the company: read it again, or the workspace opens with the
    // menu of an account that has none until the next sign-in.
    await auth.hydrateUser().catch(() => {})
    success.value = tr('Your company is registered. An administrator reviews it before it appears in the directory.')
    setTimeout(() => {
      router.push('/workspace')
    }, 2000)
  } catch (err) {
    error.value = err.response?.data?.message || tr('The company could not be registered. Please try again.')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  checkExistingOrganization()
})
</script>

<style scoped>
/* The same fields as the company profile form in the workspace (ExhibitorPortalView). */
.input {
  @apply mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500;
}
</style>
