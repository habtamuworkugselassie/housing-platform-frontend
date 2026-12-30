<template>
  <!-- A signed-in, chrome-less page: a brand-new Google/Apple user chooses their workspace role. -->
  <div class="min-h-screen bg-gradient-to-b from-violet-50 to-white px-4 py-12">
    <div class="mx-auto max-w-2xl">
      <div class="rounded-3xl border border-gray-200 bg-white p-8 shadow-[0_24px_60px_-30px_rgba(46,16,101,0.35)] sm:p-10">
        <p class="mb-3 inline-flex items-center gap-2 rounded-full border border-primary-100 bg-primary-50 px-3 py-1 text-[12px] font-bold uppercase tracking-[0.12em] text-primary-700"><span class="h-1.5 w-1.5 rounded-full bg-gold-500" aria-hidden="true" />{{ $t('auth.registerEyebrow') }}</p>
        <h1 class="mb-2 text-3xl font-extrabold tracking-tight text-gray-900">How will you use Ethio Build Connect?</h1>
        <p class="mb-6 text-sm text-gray-600">Choose your role so we can set up the right workspace. Our team can change this for you later.</p>

        <div class="space-y-3" data-testid="role-options">
          <button
            v-for="r in roles"
            :key="r.value"
            type="button"
            :class="['flex w-full items-start gap-3 rounded-2xl border p-4 text-left transition', role === r.value ? 'border-primary-500 bg-violet-50 ring-1 ring-primary-300' : 'border-gray-200 hover:border-primary-300 hover:bg-violet-50/50']"
            :data-testid="`role-${r.value}`"
            @click="selectRole(r.value)"
          >
            <span :class="['mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', role === r.value ? 'bg-primary-600 text-white' : 'bg-violet-100 text-primary-700']">
              <component :is="r.icon" class="h-5 w-5" />
            </span>
            <span class="min-w-0 flex-1">
              <span class="block font-bold text-gray-900">{{ $t(r.labelKey) }}</span>
              <span class="block text-sm text-gray-600">{{ $trv(r.desc) }}</span>
            </span>
            <CheckCircleIcon v-if="role === r.value" class="h-5 w-5 shrink-0 text-primary-600" />
          </button>
        </div>

        <!-- A company role: join a company already on the platform, or register a new one next. -->
        <div v-if="isCompanyRole" class="mt-5 rounded-2xl border border-gray-200 bg-violet-50 p-4 space-y-4" data-testid="org-choice">
          <p class="text-sm font-semibold text-gray-900">Your company</p>
          <div class="flex flex-col gap-2">
            <label class="inline-flex items-center gap-2 cursor-pointer text-sm text-gray-800">
              <input v-model="orgMode" type="radio" value="existing" class="text-primary-600 focus:ring-primary-400" />
              <span>Join a company that is already on Ethio Build Connect</span>
            </label>
            <label class="inline-flex items-center gap-2 cursor-pointer text-sm text-gray-800">
              <input v-model="orgMode" type="radio" value="new" class="text-primary-600 focus:ring-primary-400" />
              <span>Register a new company</span>
            </label>
          </div>

          <div v-if="orgMode === 'existing'" class="space-y-2">
            <label for="organizationId" class="block text-xs font-medium text-gray-700">Company</label>
            <div v-if="loadingOrgs" class="text-sm text-gray-600">Loading companies…</div>
            <select
              v-else
              id="organizationId"
              v-model="organizationId"
              class="block w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-900 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400"
              data-testid="org-select"
            >
              <option disabled value="">Choose one…</option>
              <option v-for="o in orgs" :key="o.id" :value="o.id">{{ o.name }}</option>
            </select>
            <p v-if="!loadingOrgs && orgs.length === 0" class="text-xs text-gray-700">
              No company of this kind is on the platform yet. Choose "Register a new company".
            </p>
            <p v-else-if="!loadingOrgs" class="text-xs text-gray-700" data-testid="org-existing-note">
              The company's admin approves your request. Until then you can look around the workspace but not make changes.
            </p>
          </div>
          <p v-else class="text-xs text-gray-700" data-testid="org-new-note">
            Next you register your company in your workspace. An administrator approves it before it appears in the directory.
          </p>
        </div>

        <div v-if="error" class="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" data-testid="onboarding-error">{{ error }}</div>

        <button
          type="button"
          class="mt-6 flex w-full items-center justify-center rounded-xl bg-primary-600 px-4 py-3 font-bold text-white transition hover:bg-primary-700 disabled:opacity-60"
          :disabled="loading"
          data-testid="onboarding-continue"
          @click="submit"
        >
          <span v-if="loading">Setting up…</span>
          <span v-else>Continue</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ShoppingBagIcon, HomeModernIcon, BuildingLibraryIcon, TruckIcon, CheckCircleIcon } from '@heroicons/vue/24/outline'
import { useAuthStore } from '@/features/auth'
import api from '@/shared/api/client'
import { accountHome } from '@/features/workspace/accountHome'
import { COMPANY_ROLES, companyTypesForRole } from '@/features/identity/companyTypes'
import { tr } from '@/i18n/autoText'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const roles = [
  { value: 'BUYER', labelKey: 'register.buyer', icon: ShoppingBagIcon, desc: 'Browse and buy properties, products and services.' },
  { value: 'REALTOR', labelKey: 'register.realtor', icon: HomeModernIcon, desc: 'List and sell real estate as an agent or a company.' },
  { value: 'BANKER', labelKey: 'register.banker', icon: BuildingLibraryIcon, desc: 'Offer mortgages and financing to home buyers.' },
  { value: 'SUPPLIER', labelKey: 'register.supplier', icon: TruckIcon, desc: 'Sell building materials, services or contracting work.' }
]

const role = ref('')
const orgMode = ref('existing')
const organizationId = ref('')
const orgs = ref([])
const loadingOrgs = ref(false)
const loading = ref(false)
const error = ref('')

const isCompanyRole = computed(() => COMPANY_ROLES.includes(role.value))

function selectRole(value) {
  role.value = value
  organizationId.value = ''
  error.value = ''
  if (!COMPANY_ROLES.includes(value)) {
    orgMode.value = 'existing'
    orgs.value = []
  }
}

/** The approved companies this role can join (every kind its portal covers). */
async function loadOrgs() {
  const types = companyTypesForRole(role.value).map((c) => c.type)
  if (!types.length) {
    orgs.value = []
    return
  }
  loadingOrgs.value = true
  try {
    const lists = await Promise.all(
      types.map((type) =>
        api
          .get('/organizations/marketplace', { params: { type } })
          .then((r) => (Array.isArray(r.data) ? r.data : []))
          .catch(() => [])
      )
    )
    orgs.value = lists.flat().sort((a, b) => (a.name || '').localeCompare(b.name || ''))
  } finally {
    loadingOrgs.value = false
  }
}

watch([role, orgMode], () => {
  if (isCompanyRole.value && orgMode.value === 'existing') loadOrgs()
})

async function submit() {
  error.value = ''
  if (!role.value) {
    error.value = tr('Please choose how you will use Ethio Build Connect.')
    return
  }
  // A buyer is already a buyer after sign-in; no role change needed.
  if (role.value === 'BUYER') {
    router.push(route.query.redirect || '/workspace')
    return
  }
  if (orgMode.value === 'existing' && !organizationId.value) {
    error.value = tr('Please choose your company.')
    return
  }
  loading.value = true
  try {
    const payload = { role: role.value }
    if (orgMode.value === 'existing') payload.organizationId = organizationId.value
    await authStore.chooseRole(payload)
    // "Register a new company" takes the one form for that; a joined company lands in the workspace.
    router.push(orgMode.value === 'new' ? '/workspace/register-company' : accountHome(authStore))
  } catch (e) {
    error.value = e?.response?.data?.message || e?.message || tr('Something went wrong. Please try again.')
  } finally {
    loading.value = false
  }
}
</script>
