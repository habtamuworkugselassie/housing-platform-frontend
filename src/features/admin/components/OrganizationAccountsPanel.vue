<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <p class="text-sm font-medium text-admin-fg">
        {{ $t('admin.accountsHeading') }}
        <span v-if="!loading" class="ml-1 text-admin-faint">({{ accounts.length }})</span>
      </p>
      <!-- Issue a new login: the form opens in a pop-up above the organization's own
           (docs/BOUNDARIES.md, rules 4 and 5). -->
      <PopUpForm
        v-if="canManage"
        :label="$t('admin.accountsIssueLogin')"
        :title="$t('admin.accountsIssueLogin')"
        testid="account-create"
        button-class="rounded-md border border-admin-line/20 bg-admin-field/5 px-3 py-1.5 text-xs font-medium text-admin-fg transition hover:bg-admin-field/10 focus:outline-none focus:ring-2 focus:ring-primary-400"
        size="md"
        tone="admin"
        top
        :closeable="!busy"
        @open="openCreate"
      >
        <template #default="{ close }">
          <form class="space-y-3" data-testid="account-create-form" @submit.prevent="submitCreate(close)">
            <p
              v-if="createError"
              class="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-admin-danger"
              role="alert"
              data-testid="account-create-error"
            >
              {{ createError }}
            </p>
            <div class="grid gap-3 sm:grid-cols-2">
              <div>
                <label class="mb-1 block text-xs font-medium text-admin-subtle" for="acc-first">
                  {{ $t('admin.accountsFirstName') }}
                </label>
                <input
                  id="acc-first"
                  v-model.trim="createForm.firstName"
                  type="text"
                  required
                  class="block w-full rounded-md border border-admin-line/20 bg-admin-field/5 px-3 py-2 text-sm text-admin-fg focus:border-primary-400 focus:ring-2 focus:ring-primary-400"
                />
              </div>
              <div>
                <label class="mb-1 block text-xs font-medium text-admin-subtle" for="acc-last">
                  {{ $t('admin.accountsLastName') }}
                </label>
                <input
                  id="acc-last"
                  v-model.trim="createForm.lastName"
                  type="text"
                  required
                  class="block w-full rounded-md border border-admin-line/20 bg-admin-field/5 px-3 py-2 text-sm text-admin-fg focus:border-primary-400 focus:ring-2 focus:ring-primary-400"
                />
              </div>
            </div>

            <div>
              <label class="mb-1 block text-xs font-medium text-admin-subtle" for="acc-email">
                {{ $t('admin.accountsEmail') }}
              </label>
              <input
                id="acc-email"
                v-model.trim="createForm.email"
                type="email"
                required
                class="block w-full rounded-md border border-admin-line/20 bg-admin-field/5 px-3 py-2 text-sm text-admin-fg focus:border-primary-400 focus:ring-2 focus:ring-primary-400"
              />
            </div>

            <div>
              <label class="mb-1 block text-xs font-medium text-admin-subtle">
                {{ $t('admin.accountsPhone') }}
              </label>
              <CountryCodePhoneInput
                v-model:country-code="createForm.countryCode"
                v-model:number="createForm.phoneNumber"
              />
            </div>

            <div>
              <label class="mb-1 block text-xs font-medium text-admin-subtle" for="acc-pass">
                {{ $t('admin.accountsPassword') }}
              </label>
              <input
                id="acc-pass"
                v-model="createForm.password"
                type="password"
                required
                autocomplete="new-password"
                class="block w-full rounded-md border border-admin-line/20 bg-admin-field/5 px-3 py-2 text-sm text-admin-fg focus:border-primary-400 focus:ring-2 focus:ring-primary-400"
              />
              <p class="mt-1 text-xs text-admin-faint">{{ $t('admin.accountsPasswordRule') }}</p>
            </div>

            <label class="flex items-center gap-2 text-xs text-admin-muted">
              <input
                v-model="createForm.makePrimaryContact"
                type="checkbox"
                class="rounded border-admin-line/20 bg-admin-field/5"
              />
              {{ $t('admin.accountsMakePrimaryOnCreate') }}
            </label>

            <div class="flex gap-2 pt-1">
              <button
                type="submit"
                :disabled="busy"
                class="rounded-md bg-admin-accent px-3 py-1.5 text-xs font-medium text-admin-accent-fg ring-1 ring-admin-line/20 transition hover:bg-admin-accent-hover disabled:opacity-50"
              >
                {{ busy ? $t('common.saving') : $t('admin.accountsCreateSubmit') }}
              </button>
              <button
                type="button"
                class="rounded-md border border-admin-line/20 px-3 py-1.5 text-xs text-admin-muted hover:bg-admin-field/5"
                :disabled="busy"
                @click="close"
              >
                {{ $t('common.cancel') }}
              </button>
            </div>
          </form>
        </template>
      </PopUpForm>
    </div>

    <p class="text-xs text-admin-faint">{{ $t('admin.accountsHint') }}</p>

    <!-- A plain admin can read this list but not change it; say so rather than
         showing controls that would come back 403. -->
    <p
      v-if="!canManage"
      class="rounded-md border border-admin-line/10 bg-admin-field/5 px-3 py-2 text-xs text-admin-subtle"
    >
      {{ $t('admin.accountsReadOnlyNotice') }}
    </p>

    <p
      v-if="error"
      class="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-admin-danger"
      role="alert"
    >
      {{ error }}
    </p>

    <!-- Accounts: the shared table. Search, sort and paging are its own. -->
    <DataTable
      :columns="columns"
      :rows="accounts"
      :loading="loading"
      :empty-text="$t('admin.accountsEmpty')"
      :row-test-id="(r) => `account-${r.id}`"
      data-testid="accounts-table"
    >
      <template #cell-name="{ row: account }">
        <span class="flex flex-wrap items-center gap-2 font-medium text-admin-fg">
          <span>{{ account.firstName }} {{ account.lastName }}</span>
          <span
            v-if="account.primaryContact"
            class="rounded border border-emerald-400/40 px-1.5 py-0.5 text-[0.62rem] uppercase tracking-wide text-emerald-300"
          >
            {{ $t('admin.accountsPrimaryBadge') }}
          </span>
        </span>
      </template>
      <template #cell-status="{ row: account }">
        <span
          class="rounded border px-1.5 py-0.5 text-[0.62rem] uppercase tracking-wide"
          :class="statusClass(account.status)"
        >
          {{ $t('admin.accountsStatus_' + account.status) }}
        </span>
      </template>
      <template #cell-actions="{ row: account }">
        <!-- Confirm unlink, in the row it belongs to. -->
        <div v-if="confirmingUnlink === account.id" class="space-y-2" :data-testid="`account-unlink-confirm-${account.id}`">
          <p class="text-xs text-admin-danger">{{ $t('admin.accountsUnlinkConfirm') }}</p>
          <div class="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              :disabled="busy"
              class="rounded-md bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
              :data-testid="`account-unlink-yes-${account.id}`"
              @click="unlink(account)"
            >
              {{ busy ? $t('common.saving') : $t('admin.accountsUnlinkConfirmYes') }}
            </button>
            <button
              type="button"
              class="rounded-md border border-admin-line/20 px-3 py-1.5 text-xs text-admin-muted hover:bg-admin-field/5"
              @click="confirmingUnlink = null"
            >
              {{ $t('common.cancel') }}
            </button>
          </div>
        </div>
        <div v-else class="flex flex-wrap justify-end gap-1.5">
          <!-- Set password: opens in a pop-up above the organization's own. -->
          <PopUpForm
            :label="$t('admin.accountsSetPassword')"
            :title="`${$t('admin.accountsSetPassword')} · ${account.email}`"
            :testid="`account-password-${account.id}`"
            button-class="rounded border border-admin-line/20 px-2 py-1 text-[0.68rem] text-admin-muted hover:bg-admin-field/10"
            size="sm"
            tone="admin"
            top
            :closeable="!busy"
            @open="openPassword"
          >
            <template #default="{ close }">
              <form class="space-y-2 text-left" data-testid="account-password-form" @submit.prevent="submitPassword(account, close)">
                <p
                  v-if="passwordError"
                  class="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-admin-danger"
                  role="alert"
                  data-testid="account-password-error"
                >
                  {{ passwordError }}
                </p>
                <label class="block text-xs font-medium text-admin-subtle" :for="'pw-' + account.id">
                  {{ $t('admin.accountsNewPassword') }}
                </label>
                <input
                  :id="'pw-' + account.id"
                  v-model="newPassword"
                  type="password"
                  required
                  autocomplete="new-password"
                  class="block w-full max-w-md rounded-md border border-admin-line/20 bg-admin-field/5 px-3 py-2 text-sm text-admin-fg focus:border-primary-400 focus:ring-2 focus:ring-primary-400"
                />
                <p class="text-xs text-admin-faint">{{ $t('admin.accountsPasswordRule') }}</p>
                <div class="flex gap-2">
                  <button
                    type="submit"
                    :disabled="busy"
                    class="rounded-md bg-admin-accent px-3 py-1.5 text-xs font-medium text-admin-accent-fg ring-1 ring-admin-line/20 hover:bg-admin-accent-hover disabled:opacity-50"
                  >
                    {{ busy ? $t('common.saving') : $t('common.save') }}
                  </button>
                  <button
                    type="button"
                    class="rounded-md border border-admin-line/20 px-3 py-1.5 text-xs text-admin-muted hover:bg-admin-field/5"
                    :disabled="busy"
                    @click="close"
                  >
                    {{ $t('common.cancel') }}
                  </button>
                </div>
              </form>
            </template>
          </PopUpForm>
          <button
            type="button"
            class="rounded border border-admin-line/20 px-2 py-1 text-[0.68rem] text-admin-muted hover:bg-admin-field/10"
            :disabled="busy"
            @click="toggleStatus(account)"
          >
            {{
              account.status === 'ACTIVE'
                ? $t('admin.accountsSuspend')
                : $t('admin.accountsActivate')
            }}
          </button>
          <button
            v-if="!account.primaryContact"
            type="button"
            class="rounded border border-admin-line/20 px-2 py-1 text-[0.68rem] text-admin-muted hover:bg-admin-field/10"
            :disabled="busy"
            @click="makePrimary(account)"
          >
            {{ $t('admin.accountsMakePrimary') }}
          </button>
          <button
            type="button"
            class="rounded border border-red-400/40 px-2 py-1 text-[0.68rem] text-admin-danger hover:bg-red-500/10"
            :disabled="busy"
            :data-testid="`account-unlink-${account.id}`"
            @click="confirmingUnlink = account.id"
          >
            {{ $t('admin.accountsUnlink') }}
          </button>
        </div>
      </template>
    </DataTable>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/features/auth'
import { adminApi } from '@/features/admin/api/admin.api'
import CountryCodePhoneInput from '@/shared/components/CountryCodePhoneInput.vue'
import PopUpForm from '@/shared/components/PopUpForm.vue'
import DataTable from '@/shared/components/DataTable.vue'
import { tr } from '@/i18n/autoText'

const props = defineProps({
  organizationId: { type: String, default: '' }
})

const { t } = useI18n()
const authStore = useAuthStore()

/**
 * Every mutation below is SUPER_ADMIN_SECURED. A plain admin may read the list,
 * so the controls are hidden rather than the whole panel.
 */
const canManage = computed(() => authStore.hasRole('SUPER_ADMIN'))

const accounts = ref([])
/** The buttons column is only there for someone who may use them. */
const columns = computed(() => [
  { key: 'name', label: tr('Name'), value: (a) => `${a.firstName || ''} ${a.lastName || ''}`.trim() },
  { key: 'email', label: t('admin.accountsEmail') },
  { key: 'phoneNumber', label: t('admin.accountsPhone') },
  { key: 'status', label: tr('Status'), value: (a) => t('admin.accountsStatus_' + a.status) },
  ...(canManage.value ? [{ key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }] : [])
])
const loading = ref(false)
const busy = ref(false)
const error = ref('')

/** Failures of the two pop-up forms, shown inside the pop-up they happened in. */
const createError = ref('')
const passwordError = ref('')
const newPassword = ref('')
const confirmingUnlink = ref(null)

const emptyCreateForm = () => ({
  firstName: '',
  lastName: '',
  email: '',
  countryCode: '+251',
  phoneNumber: '',
  password: '',
  makePrimaryContact: false
})
const createForm = ref(emptyCreateForm())

watch(
  () => props.organizationId,
  (id) => {
    resetPanel()
    if (id) load()
  },
  { immediate: true }
)

function resetPanel() {
  accounts.value = []
  error.value = ''
  createError.value = ''
  passwordError.value = ''
  newPassword.value = ''
  confirmingUnlink.value = null
  createForm.value = emptyCreateForm()
}

async function load() {
  if (!props.organizationId) return
  loading.value = true
  error.value = ''
  try {
    accounts.value = await adminApi.getOrganizationAccounts(props.organizationId)
  } catch (e) {
    error.value = messageFor(e, t('admin.accountsLoadFailed'))
  } finally {
    loading.value = false
  }
}

/** Surfaces the API's own message where there is one — it explains the refusal. */
function messageFor(e, fallback) {
  return e?.response?.data?.message || e?.message || fallback
}

/** Same rule the API enforces, checked here so a rejection is not a round trip. */
function passwordIsValid(value) {
  return (
    typeof value === 'string' &&
    value.length >= 8 &&
    /[a-z]/.test(value) &&
    /[A-Z]/.test(value) &&
    /[0-9]/.test(value)
  )
}

function statusClass(status) {
  if (status === 'ACTIVE') return 'border-emerald-400/40 text-emerald-300'
  if (status === 'SUSPENDED') return 'border-red-400/40 text-admin-danger'
  return 'border-admin-line/20 text-admin-subtle'
}

/** The create pop-up opens empty each time. */
function openCreate() {
  createForm.value = emptyCreateForm()
  createError.value = ''
}

function fullPhone(form) {
  const number = (form.phoneNumber || '').trim()
  if (!number) return undefined
  return `${form.countryCode}${number}`
}

async function submitCreate(close) {
  if (!passwordIsValid(createForm.value.password)) {
    createError.value = t('admin.accountsPasswordRule')
    return
  }
  busy.value = true
  createError.value = ''
  try {
    await adminApi.createOrganizationAccount(props.organizationId, {
      email: createForm.value.email,
      password: createForm.value.password,
      firstName: createForm.value.firstName,
      lastName: createForm.value.lastName,
      phoneNumber: fullPhone(createForm.value),
      makePrimaryContact: createForm.value.makePrimaryContact
    })
    busy.value = false
    close()
    createForm.value = emptyCreateForm()
    await load()
  } catch (e) {
    createError.value = messageFor(e, t('admin.accountsCreateFailed'))
  } finally {
    busy.value = false
  }
}

/** The password pop-up opens empty each time. */
function openPassword() {
  newPassword.value = ''
  passwordError.value = ''
  confirmingUnlink.value = null
}

async function submitPassword(account, close) {
  if (!passwordIsValid(newPassword.value)) {
    passwordError.value = t('admin.accountsPasswordRule')
    return
  }
  busy.value = true
  passwordError.value = ''
  try {
    await adminApi.setOrganizationAccountPassword(
      props.organizationId,
      account.id,
      newPassword.value
    )
    busy.value = false
    close()
    newPassword.value = ''
    await load()
  } catch (e) {
    passwordError.value = messageFor(e, t('admin.accountsPasswordFailed'))
  } finally {
    busy.value = false
  }
}

async function toggleStatus(account) {
  const next = account.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE'
  busy.value = true
  error.value = ''
  try {
    await adminApi.setOrganizationAccountStatus(props.organizationId, account.id, next)
    await load()
  } catch (e) {
    error.value = messageFor(e, t('admin.accountsStatusFailed'))
  } finally {
    busy.value = false
  }
}

async function makePrimary(account) {
  busy.value = true
  error.value = ''
  try {
    await adminApi.makeOrganizationAccountPrimaryContact(props.organizationId, account.id)
    await load()
  } catch (e) {
    error.value = messageFor(e, t('admin.accountsPrimaryFailed'))
  } finally {
    busy.value = false
  }
}

async function unlink(account) {
  busy.value = true
  error.value = ''
  try {
    await adminApi.unlinkOrganizationAccount(props.organizationId, account.id)
    confirmingUnlink.value = null
    await load()
  } catch (e) {
    error.value = messageFor(e, t('admin.accountsUnlinkFailed'))
  } finally {
    busy.value = false
  }
}
</script>
