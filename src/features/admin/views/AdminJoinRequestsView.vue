<template>
  <AdminLayout>
    <div class="space-y-6">
      <div>
        <h1 class="text-2xl sm:text-3xl font-bold text-admin-fg">{{ tr('Company join requests') }}</h1>
        <p class="mt-2 text-sm text-admin-subtle">{{ tr("A company's own admin approves the people who ask to join it. Here we decide for a company that has no admin account yet, and super admins review the requests companies declined.") }}</p>
      </div>

      <p v-if="error" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert" data-testid="join-requests-error">{{ error }}</p>

      <DataTable :columns="columns" :rows="rows" :loading="loading" :empty-text="tab === 'PENDING' ? tr('No one is waiting to join a company.') : tr('No company has declined a request.')" :row-test-id="(r) => `join-${r.id}`" storage-key="admin-join-requests" min-width="60rem">
        <template #toolbar>
          <div class="flex flex-wrap gap-2" role="tablist">
            <button
              v-for="t in tabs"
              :key="t.key"
              type="button"
              role="tab"
              :aria-selected="tab === t.key"
              class="rounded-full px-3 py-1 text-xs font-semibold"
              :class="tab === t.key ? 'bg-admin-accent text-admin-accent-fg' : 'border border-admin-line/20 bg-admin-surface text-admin-muted hover:text-admin-fg'"
              :data-testid="`tab-${t.key}`"
              @click="setTab(t.key)"
            >
              {{ t.label }}
            </button>
          </div>
        </template>
        <template #cell-applicantName="{ row: r }"><span class="font-semibold" data-no-translate>{{ r.applicantName }}</span></template>
        <template #cell-applicantEmail="{ row: r }"><span data-no-translate>{{ r.applicantEmail }}</span></template>
        <template #cell-organizationName="{ row: r }"><span data-no-translate>{{ r.organizationName }}</span></template>
        <template #cell-actions="{ row: r }">
          <div v-if="tab === 'PENDING'" class="flex flex-wrap items-center justify-end gap-2">
            <RowActionForm :label="tr('Approve')" look="primary" :hint="trf('{{name}} gets full access to the company workspace right away.', { name: r.applicantName || r.applicantEmail || '' })" :submit-label="tr('Approve')" :testid="`join-approve-${r.id}`" tone="admin" :fields="[]" :action="() => decide(r, 'approve')" />
            <RowActionForm :label="tr('Decline')" look="danger" :hint="tr('The person is removed from the company. You can add a short reason.')" :submit-label="tr('Decline')" :testid="`join-reject-${r.id}`" tone="admin" :fields="[{ key: 'note', label: tr('Reason (optional)'), type: 'textarea', maxlength: 2000 }]" :action="(typed) => decide(r, 'reject', String(typed.note || ''))" />
          </div>
        </template>
      </DataTable>
    </div>
  </AdminLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import AdminLayout from '../components/AdminLayout.vue'
import DataTable from '@/shared/components/DataTable.vue'
import RowActionForm from '@/shared/components/RowActionForm.vue'
import { useAuthStore } from '@/features/auth'
import { joinRequestsApi, type JoinRequest } from '@/features/workspace/api/joinRequests.api'
import { tr, trf } from '@/i18n/autoText'

/** Every company's pending join requests, and (super admins only) the ones companies declined. */
type Tab = 'PENDING' | 'REJECTED'
const auth = useAuthStore()
const tab = ref<Tab>('PENDING')
const rows = ref<JoinRequest[]>([])
const loading = ref(true)
const error = ref('')

// The server refuses the declined list to anyone but a super admin; the tab follows the same rule.
const tabs = computed(() => [
  { key: 'PENDING' as Tab, label: tr('Waiting') },
  ...(auth.hasRole('SUPER_ADMIN') ? [{ key: 'REJECTED' as Tab, label: tr('Declined') }] : [])
])

const when = (iso?: string) => (iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '')
const roleLabel = (role?: string) => (role === 'REALTOR' ? tr('Real estate agent') : role === 'BANKER' ? tr('Banker') : role === 'SUPPLIER' ? tr('Supplier') : role || '')

const columns = computed(() => [
  { key: 'applicantName', label: tr('Name') },
  { key: 'applicantEmail', label: tr('Email') },
  { key: 'organizationName', label: tr('Company') },
  { key: 'requestedRole', label: tr('Role'), value: (r: JoinRequest) => roleLabel(r.requestedRole) },
  { key: 'createdAt', label: tr('Requested'), nowrap: true, value: (r: JoinRequest) => when(r.createdAt), exportValue: (r: JoinRequest) => r.createdAt || '' },
  ...(tab.value === 'REJECTED'
    ? [
        { key: 'decidedAt', label: tr('Declined on'), nowrap: true, value: (r: JoinRequest) => when(r.decidedAt), exportValue: (r: JoinRequest) => r.decidedAt || '' },
        { key: 'decisionNote', label: tr('Reason') }
      ]
    : [{ key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }])
])

async function load() {
  loading.value = true
  error.value = ''
  try {
    rows.value = tab.value === 'PENDING' ? await joinRequestsApi.adminPending() : await joinRequestsApi.adminDeclined()
  } catch (e: any) {
    rows.value = []
    error.value = e?.response?.data?.message || tr('Could not load the join requests.')
  } finally {
    loading.value = false
  }
}

function setTab(t: Tab) {
  tab.value = t
  load()
}

async function decide(r: JoinRequest, action: 'approve' | 'reject', note?: string) {
  if (action === 'approve') await joinRequestsApi.approve(r.organizationId, r.id)
  else await joinRequestsApi.reject(r.organizationId, r.id, note)
  rows.value = rows.value.filter((x) => x.id !== r.id)
}

onMounted(load)
</script>
