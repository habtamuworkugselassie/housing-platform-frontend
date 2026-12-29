<template>
  <div class="min-h-screen flex items-center justify-center bg-violet-50 py-12 px-4 sm:px-6 lg:px-8 text-gray-900">
    <div class="max-w-lg w-full rounded-3xl border border-gray-200 bg-white p-8 shadow-[0_24px_60px_-30px_rgba(46,16,101,0.35)] sm:p-10 space-y-8">
      <div>
        <div class="text-center"><p class="mb-3 inline-flex items-center gap-2 rounded-full border border-primary-100 bg-primary-50 px-3 py-1 text-[12px] font-bold uppercase tracking-[0.12em] text-primary-700"><span class="h-1.5 w-1.5 rounded-full bg-gold-500" aria-hidden="true" />{{ $t('auth.registerEyebrow') }}</p></div><h2 class="text-center text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl">
          {{ $t('register.title') }}
        </h2>
        <p class="mt-2 text-center text-sm text-gray-600">
          {{ $t('register.subtitle') }}
        </p>
      </div>
      <!-- A Google account registers a buyer in one tap; a company registers with the form below. -->
      <GoogleSignInButton class="mt-8" @signed-in="afterGoogle" />
      <form class="mt-6 space-y-6" @submit.prevent="handleRegister">
        <div class="space-y-3">
          <div>
            <label for="firstName" class="sr-only">First Name</label>
            <input
              id="firstName"
              v-model="form.firstName"
              type="text"
              required
              class="block w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-900 placeholder-gray-400 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/60 sm:text-sm"
              :placeholder="$t('auth.firstName')"
            />
          </div>
          <div>
            <label for="lastName" class="sr-only">Last Name</label>
            <input
              id="lastName"
              v-model="form.lastName"
              type="text"
              required
              class="block w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-900 placeholder-gray-400 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/60 sm:text-sm"
              :placeholder="$t('auth.lastName')"
            />
          </div>
          <div>
            <label for="email" class="sr-only">{{ $t('auth.emailAddress') }}</label>
            <input
              id="email"
              v-model="form.email"
              type="email"
              required
              class="block w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-900 placeholder-gray-400 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/60 sm:text-sm"
              :placeholder="$t('auth.email')"
            />
          </div>
          <div>
            <label for="phoneNumber" class="sr-only">{{ $t('auth.phoneNumber') }}</label>
            <CountryCodePhoneInput
              v-model:country-code="form.phoneCountryCode"
              v-model:number="form.phoneNumber"
              :placeholder="$t('register.phoneOptional')"
            />
          </div>
          <div>
            <label for="password" class="sr-only">Password</label>
            <input
              id="password"
              v-model="form.password"
              type="password"
              required
              class="block w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-900 placeholder-gray-400 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/60 sm:text-sm"
              :placeholder="$t('register.passwordHint')"
            />
          </div>
          <div>
            <label for="role" class="sr-only">Role</label>
            <select
              id="role"
              v-model="form.role"
              required
              class="block w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-900 placeholder-gray-400 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/60 sm:text-sm"
              @change="onRoleChange"
            >
              <option value="">{{ $t('register.selectRole') }}</option>
              <option value="BUYER">{{ $t('register.buyer') }}</option>
              <option value="REALTOR">{{ $t('register.realtor') }}</option>
              <option value="BANKER">{{ $t('register.banker') }}</option>
              <option value="SUPPLIER">{{ $t('register.supplier') }}</option>
            </select>
          </div>
        </div>

        <!-- A company account: join a company that is on the platform, or register a new one in the
             workspace once the account exists (the one form for that: /workspace/register-company). -->
        <div
          v-if="needsOrganizationChoice"
          class="rounded-2xl border border-gray-200 bg-violet-50 p-4 space-y-4"
          data-testid="org-choice"
        >
          <p class="text-sm font-semibold text-gray-900">Your company</p>
          <div class="flex flex-col gap-2">
            <label class="inline-flex items-center gap-2 cursor-pointer text-sm text-gray-800">
              <input v-model="form.orgMode" type="radio" value="existing" class="text-primary-600 focus:ring-primary-400" />
              <span>Join a company that is already on Ethio Build Connect</span>
            </label>
            <label class="inline-flex items-center gap-2 cursor-pointer text-sm text-gray-800">
              <input v-model="form.orgMode" type="radio" value="new" class="text-primary-600 focus:ring-primary-400" />
              <span>Register a new company</span>
            </label>
          </div>

          <div v-if="form.orgMode === 'existing'" class="space-y-2">
            <label for="organizationId" class="block text-xs font-medium text-gray-700">Company</label>
            <div v-if="loadingMarketplaceOrgs" class="text-sm text-gray-600">Loading companies…</div>
            <select
              v-else
              id="organizationId"
              v-model="form.organizationId"
              required
              class="block w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-900 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400"
            >
              <option disabled value="">Choose one…</option>
              <option v-for="o in marketplaceOrgs" :key="o.id" :value="o.id">{{ o.name }}</option>
            </select>
            <p v-if="!loadingMarketplaceOrgs && marketplaceOrgs.length === 0" class="text-xs text-gray-700">
              No company of this kind is on the platform yet. Choose "Register a new company".
            </p>
          </div>
          <p v-else class="text-xs text-gray-700" data-testid="org-new-note">
            Once your account is created, you register the company in your workspace. An administrator approves it before it appears in the directory.
          </p>
        </div>
        <div v-if="error" class="rounded-xl border border-red-200 bg-red-50 p-4">
          <div class="text-sm text-red-700">{{ error }}</div>
        </div>

        <div v-if="fieldErrors && fieldErrors.length > 0" class="rounded-xl border border-red-200 bg-red-50 p-4">
          <div class="text-sm font-medium text-red-700 mb-2">{{ $t('register.fixErrors') }}</div>
          <ul class="list-disc list-inside text-sm text-red-700 space-y-1">
            <li v-for="fieldError in fieldErrors" :key="fieldError.field">
              <strong>{{ fieldError.field }}:</strong> {{ fieldError.message }}
            </li>
          </ul>
        </div>

        <div>
          <button
            type="submit"
            :disabled="loading"
            class="flex w-full items-center justify-center rounded-full bg-primary-600 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-primary-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 focus-visible:ring-offset-2 disabled:opacity-50"
          >
            <span v-if="loading">{{ $t('register.registering') }}</span>
            <span v-else>{{ $t('auth.register') }}</span>
          </button>
        </div>

        <div class="text-center">
          <router-link to="/login" class="text-sm font-medium text-primary-700 hover:text-primary-900">
            {{ $t('register.alreadyHaveAccount') }}
          </router-link>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/features/auth'
import CountryCodePhoneInput from '@/shared/components/CountryCodePhoneInput.vue'
import { DEFAULT_COUNTRY_CODE } from '@/shared/data/countryCodes'
import api from '@/shared/api/client'
import { accountHome } from '@/features/workspace/accountHome'
import { COMPANY_ROLES, companyTypesForRole } from '@/features/identity/companyTypes'
import { tr } from '@/i18n/autoText'
import GoogleSignInButton from '../components/GoogleSignInButton.vue'

const router = useRouter()
const authStore = useAuthStore()

const form = ref({
  firstName: '',
  lastName: '',
  email: '',
  phoneCountryCode: DEFAULT_COUNTRY_CODE,
  phoneNumber: '',
  password: '',
  role: '',
  orgMode: 'existing',
  organizationId: ''
})

const marketplaceOrgs = ref([])
const loadingMarketplaceOrgs = ref(false)
const loading = ref(false)
const error = ref('')
const fieldErrors = ref([])

const needsOrganizationChoice = computed(() => COMPANY_ROLES.includes(form.value.role))

/** The companies on the platform this account can join: every kind its portal covers. */
async function loadMarketplaceOrgs() {
  const types = companyTypesForRole(form.value.role).map((c) => c.type)
  if (!types.length) {
    marketplaceOrgs.value = []
    return
  }
  loadingMarketplaceOrgs.value = true
  try {
    const lists = await Promise.all(
      types.map((type) =>
        api
          .get('/organizations/marketplace', { params: { type } })
          .then((r) => (Array.isArray(r.data) ? r.data : []))
          .catch(() => [])
      )
    )
    marketplaceOrgs.value = lists.flat().sort((a, b) => (a.name || '').localeCompare(b.name || ''))
  } finally {
    loadingMarketplaceOrgs.value = false
  }
}

function onRoleChange() {
  form.value.organizationId = ''
  if (!needsOrganizationChoice.value) {
    form.value.orgMode = 'existing'
    marketplaceOrgs.value = []
  }
}

watch(
  () => [form.value.role, form.value.orgMode],
  () => {
    if (needsOrganizationChoice.value && form.value.orgMode === 'existing') loadMarketplaceOrgs()
  }
)

function afterGoogle(payload) {
  // A brand-new Google account chooses its workspace role before landing anywhere.
  if (payload?.newUser) {
    router.push('/workspace/onboarding')
    return
  }
  router.push(accountHome(authStore))
}

const handleRegister = async () => {
  loading.value = true
  error.value = ''
  fieldErrors.value = []

  if (needsOrganizationChoice.value && form.value.orgMode === 'existing' && !form.value.organizationId) {
    error.value = tr('Please choose your company.')
    loading.value = false
    return
  }

  try {
    const { phoneCountryCode, phoneNumber, orgMode, organizationId, ...rest } = form.value
    const combinedPhone = (phoneNumber || '').trim()
      ? (phoneCountryCode || DEFAULT_COUNTRY_CODE) + (phoneNumber || '').trim()
      : undefined
    const payload = { ...rest, phoneNumber: combinedPhone }
    if (needsOrganizationChoice.value && orgMode === 'existing') payload.organizationId = organizationId
    await authStore.register(payload)
    // A new company is registered in the workspace, with the one form for it.
    router.push(needsOrganizationChoice.value && orgMode === 'new' ? '/workspace/register-company' : '/dashboard')
  } catch (err) {
    if (err.fieldErrors && Array.isArray(err.fieldErrors)) {
      fieldErrors.value = err.fieldErrors
      error.value = err.message || 'Please fix the validation errors above.'
    } else if (err.response?.data?.fieldErrors && Array.isArray(err.response.data.fieldErrors)) {
      fieldErrors.value = err.response.data.fieldErrors
      error.value = err.response.data.message || 'Please fix the validation errors above.'
    } else {
      error.value = err.message || err.response?.data?.message || 'Registration failed. Please try again.'
    }
  } finally {
    loading.value = false
  }
}
</script>
