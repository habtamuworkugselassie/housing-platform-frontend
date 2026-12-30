<template>
  <WorkspaceLayout active="members">
    <div class="mx-auto max-w-5xl text-gray-900">
      <h1 class="text-2xl font-semibold">Team members</h1>
      <p class="mt-1 text-sm text-gray-500">People who asked to join your company. Approve someone to give them full access; until then they can only read.</p>

      <!-- The viewer is themselves waiting to be approved: they cannot review others yet. -->
      <div v-if="iAmPending" class="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-6 text-sm text-amber-800" data-testid="members-self-pending">
        Your own request to join this company is still waiting for approval, so you cannot review other requests yet.
      </div>

      <template v-else>
        <p v-if="error" class="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert" data-testid="members-error">{{ error }}</p>
        <div v-else-if="forbidden" class="mt-6 rounded-xl border border-dashed border-gray-300 bg-white px-4 py-10 text-center text-sm text-gray-500" data-testid="members-forbidden">
          Only your company's admin can review requests to join.
        </div>
        <p v-else-if="loading" class="py-6 text-center text-sm text-gray-500">Loading...</p>
        <div v-else-if="!requests.length" class="mt-6 rounded-xl border border-dashed border-gray-300 bg-white px-4 py-10 text-center text-sm text-gray-500" data-testid="members-empty">
          No one is waiting to join right now.
        </div>

        <div v-else class="mt-4">
          <DataTable tone="plain" :columns="columns" :rows="requests" :row-test-id="(r) => `join-${r.id}`" :initial-sort="{ key: 'createdAt', dir: 'asc' }" min-width="760px">
            <template #cell-applicantName="{ row: r }"><span class="font-semibold text-gray-900" data-no-translate>{{ r.applicantName }}</span></template>
            <template #cell-applicantEmail="{ row: r }"><span class="text-gray-700" data-no-translate>{{ r.applicantEmail }}</span></template>
            <template #cell-requestedRole="{ row: r }">{{ $trv(roleLabel(r.requestedRole)) }}</template>
            <template #cell-createdAt="{ row: r }"><span data-no-translate>{{ formatDate(r.createdAt) }}</span></template>
            <template #cell-actions="{ row: r }">
              <div class="flex flex-wrap items-center justify-end gap-2">
                <RowActionForm
                  :label="tr('Approve')"
                  look="primary"
                  :hint="approveHint(r)"
                  :submit-label="tr('Approve')"
                  :testid="`join-approve-${r.id}`"
                  tone="plain"
                  :fields="[]"
                  :action="() => approve(r)"
                />
                <RowActionForm
                  :label="tr('Decline')"
                  look="danger"
                  :hint="tr('The person is removed from your company. You can add a short reason.')"
                  :submit-label="tr('Decline')"
                  :testid="`join-reject-${r.id}`"
                  tone="plain"
                  :fields="[{ key: 'note', label: tr('Reason (optional)'), type: 'textarea', maxlength: 2000 }]"
                  :action="(typed) => reject(r, String(typed.note || ''))"
                />
              </div>
            </template>
          </DataTable>
        </div>
      </template>
    </div>
  </WorkspaceLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import DataTable from '@/shared/components/DataTable.vue'
import RowActionForm from '@/shared/components/RowActionForm.vue'
import { useAuthStore } from '@/features/auth'
import { joinRequestsApi, type JoinRequest } from '@/features/workspace/api/joinRequests.api'
import { tr, trf } from '@/i18n/autoText'

const auth = useAuthStore()
const requests = ref<JoinRequest[]>([])
const loading = ref(true)
const error = ref('')
const forbidden = ref(false)
const iAmPending = ref(false)

const organizationId = computed(() => auth.user?.organizationId || '')

const columns = computed(() => [
  { key: 'applicantName', label: tr('Name') },
  { key: 'applicantEmail', label: tr('Email') },
  { key: 'requestedRole', label: tr('Role'), value: (r: JoinRequest) => roleLabel(r.requestedRole) },
  { key: 'createdAt', label: tr('Requested'), nowrap: true, searchable: false },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])

/** A workspace role in words; translated where it is shown. */
function roleLabel(role?: string) {
  switch (role) {
    case 'REALTOR':
      return tr('Real estate agent')
    case 'BANKER':
      return tr('Banker')
    case 'SUPPLIER':
      return tr('Supplier')
    default:
      return role || ''
  }
}

function approveHint(r: JoinRequest) {
  return trf('{{name}} gets full access to your company workspace right away.', { name: r.applicantName || r.applicantEmail || '' })
}

function formatDate(value?: string) {
  return value ? new Date(value).toLocaleDateString([], { dateStyle: 'medium' }) : ''
}

async function approve(r: JoinRequest) {
  await joinRequestsApi.approve(organizationId.value, r.id)
  requests.value = requests.value.filter((x) => x.id !== r.id)
}

async function reject(r: JoinRequest, note: string) {
  await joinRequestsApi.reject(organizationId.value, r.id, note)
  requests.value = requests.value.filter((x) => x.id !== r.id)
}

async function load() {
  loading.value = true
  error.value = ''
  forbidden.value = false
  try {
    // If the viewer is themselves a pending applicant, they cannot review others.
    const mine = await joinRequestsApi.mine()
    if (mine) {
      iAmPending.value = true
      return
    }
    if (!organizationId.value) {
      forbidden.value = true
      return
    }
    requests.value = await joinRequestsApi.listForCompany(organizationId.value, true)
  } catch (e: any) {
    if (e?.response?.status === 403) forbidden.value = true
    else error.value = e?.response?.data?.message || tr('Could not load the join requests.')
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>
