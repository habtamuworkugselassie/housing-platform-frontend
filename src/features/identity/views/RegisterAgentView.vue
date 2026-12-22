<template>
  <component :is="modal ? 'div' : WorkspaceLayout" v-bind="modal ? {} : { active: 'propertiesHome' }">
    <div class="text-gray-900">
      <div class="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div class="w-full rounded-3xl border border-gray-200 bg-white p-8 shadow-[0_24px_60px_-30px_rgba(46,16,101,0.35)] sm:p-10">
          <p class="mb-3 inline-flex items-center gap-2 rounded-full border border-primary-100 bg-primary-50 px-3 py-1 text-[12px] font-bold uppercase tracking-[0.12em] text-primary-700"><span class="h-1.5 w-1.5 rounded-full bg-gold-500" aria-hidden="true" />{{ $t('auth.registerEyebrow') }}</p><h2 class="mb-6 text-3xl font-extrabold tracking-tight text-gray-900">{{ $t('register.registerAsRealEstateAgent') }}</h2>
        
          <div v-if="!companies.length && !loadingCompanies" class="mb-6 rounded-md bg-primary-50 border border-gray-200 p-4">
            <div class="text-sm text-gray-900">
              No approved real estate companies found. Please register a company first and wait for approval.
            </div>
            <router-link to="/workspace/register-company" class="mt-2 inline-block text-sm font-medium text-gray-900 hover:text-primary-700">
              Register Company →
            </router-link>
          </div>

          <form @submit.prevent="handleSubmit" v-if="companies.length">
            <div class="space-y-6">
              <div>
                <label for="organizationId" class="block text-sm font-medium text-gray-500">Select Real Estate Company *</label>
                <select
                  id="organizationId"
                  v-model="form.organizationId"
                  required
                  class="mt-1 block w-full border border-gray-300 bg-white text-gray-900 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-500 focus:border-primary-400"
                >
                  <option value="">{{ $t('register.chooseCompany') }}</option>
                  <option v-for="company in companies" :key="company.id" :value="company.id">
                    {{ company.name }} ({{ company.status }})
                  </option>
                </select>
                <p class="mt-1 text-sm text-gray-500">{{ $t('register.onlyApprovedCompany') }}</p>
              </div>

              <div>
                <label for="licenseNumber" class="block text-sm font-medium text-gray-500">License Number</label>
                <input
                  id="licenseNumber"
                  v-model="form.licenseNumber"
                  type="text"
                  class="mt-1 block w-full border border-gray-300 bg-white text-gray-900 placeholder-gray-400 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-500 focus:border-primary-400"
                  :placeholder="$t('register.licenseOptionalPlaceholder')"
                />
              </div>

              <div>
                <label for="notes" class="block text-sm font-medium text-gray-500">Additional Notes</label>
                <textarea
                  id="notes"
                  v-model="form.notes"
                  rows="3"
                  class="mt-1 block w-full border border-gray-300 bg-white text-gray-900 placeholder-gray-400 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-500 focus:border-primary-400"
                  :placeholder="$t('register.additionalInfoPlaceholder')"
                />
              </div>
            </div>

            <div v-if="error" class="mt-4 rounded-md bg-red-50 border border-red-400/50 p-4">
              <div class="text-sm text-red-700">{{ error }}</div>
            </div>

            <div v-if="success" class="mt-4 rounded-md bg-green-100 border border-green-400/50 p-4">
              <div class="text-sm text-green-800">{{ success }}</div>
            </div>

            <div class="mt-6">
              <button
                type="submit"
                :disabled="loading"
                class="w-full flex justify-center py-2 px-4 rounded-md text-sm font-medium text-black bg-white hover:bg-primary-700 focus:ring-2 focus:ring-primary-500 disabled:opacity-50 disabled:bg-white0"
              >
                <span v-if="loading">Registering...</span>
                <span v-else>{{ $t('dashboard.registerAsAgentShort') }}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </component>
</template>

<script setup>
import { useAuthStore } from '@/features/auth'
import { tr } from '@/i18n/autoText'
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import api from '@/shared/api/client'

/** modal: shown in the portal pop-up, without the portal's own menu around it. */
defineProps({ modal: Boolean, embedded: Boolean })
const router = useRouter()

const form = ref({
  organizationId: '',
  licenseNumber: '',
  notes: ''
})

const companies = ref([])
const loadingCompanies = ref(true)
const loading = ref(false)
const error = ref('')
const success = ref('')

const loadCompanies = async () => {
  try {
    const response = await api.get('/organizations', {
      params: { type: 'REAL_ESTATE_COMPANY', status: 'APPROVED' }
    })
    companies.value = response.data
  } catch (err) {
    console.error('Failed to load companies:', err)
  } finally {
    loadingCompanies.value = false
  }
}

const handleSubmit = async () => {
  loading.value = true
  error.value = ''
  success.value = ''

  try {
    await api.post('/real-estate-agents/register', form.value)
    // The account is an agent now: read it again so the workspace shows what an agent has.
    await useAuthStore().hydrateUser().catch(() => {})
    success.value = tr('You are registered as a real estate agent.')
    setTimeout(() => {
      router.push('/workspace')
    }, 2000)
  } catch (err) {
    error.value = err.response?.data?.message || 'Failed to register as agent. Please try again.'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadCompanies()
})
</script>
