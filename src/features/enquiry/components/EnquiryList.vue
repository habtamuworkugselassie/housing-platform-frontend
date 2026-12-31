<template>
  <!-- Enquiries in the shared table: the ones a company received (it answers and marks them), or
       the ones a signed-in person sent. The text is plain English; it is translated automatically. -->
  <section class="space-y-4" :data-testid="`enquiries-${mode}`">
    <p v-if="error" class="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert" data-testid="enquiries-error">{{ error }}</p>

    <!-- The server pages the list and applies the status; the whole question is in the opened row. -->
    <DataTable
      tone="plain"
      :columns="columns"
      :rows="rows"
      :loading="loading"
      :empty-text="emptyText"
      :row-test-id="(e) => `enquiry-${e.id}`"
      :page="page"
      :total-pages="totalPages"
      :total="total"
      :storage-key="`enquiries-${mode}`"
      min-width="820px"
      @page="goTo"
    >
      <template v-if="mode === 'received'" #toolbar>
        <button v-for="f in filters" :key="f.value" type="button" class="rounded-full border px-3 py-1.5 text-xs font-semibold" :class="status === f.value ? 'border-primary-600 bg-primary-600 text-white' : 'border-gray-300 text-gray-700 hover:border-primary-400'" :data-testid="`enquiries-filter-${f.value || 'all'}`" @click="setStatus(f.value)">{{ f.label }}</button>
      </template>
      <template #cell-about="{ row: e }">
        <p class="break-words font-semibold text-gray-900" data-no-translate>{{ e.subjectTitle || e.organizationName || '—' }}</p>
        <p v-if="mode === 'mine' && e.organizationName && e.organizationName !== e.subjectTitle" class="text-xs text-gray-500" data-no-translate>{{ e.organizationName }}</p>
      </template>
      <template #cell-from="{ row: e }">
        <p class="font-medium text-gray-900" data-no-translate>{{ e.name }}</p>
        <a :href="`mailto:${e.email}`" class="block break-all font-semibold text-primary-700 hover:underline" data-no-translate>{{ e.email }}</a>
        <a v-if="e.phoneNumber" :href="`tel:${e.phoneNumber}`" class="block font-semibold text-primary-700 hover:underline" data-no-translate>{{ e.phoneNumber }}</a>
      </template>
      <template #cell-message="{ row: e }">
        <p class="line-clamp-2 max-w-md break-words text-gray-800" data-no-translate>{{ e.message }}</p>
      </template>
      <template #cell-createdAt="{ row: e }"><span data-no-translate>{{ formatDate(e.createdAt) }}</span></template>
      <template #cell-status="{ row: e }">
        <span class="inline-block rounded-full px-2 py-0.5 text-xs font-semibold" :class="statusCls(e.status)" :data-testid="`enquiry-status-${e.id}`">{{ statusLabel(e.status) }}</span>
      </template>
      <template #cell-actions="{ row: e }">
        <div class="flex flex-wrap items-center justify-end gap-2">
          <button v-if="e.status === 'NEW'" type="button" class="rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-700 disabled:opacity-60" :disabled="busy === e.id" :data-testid="`enquiry-contacted-${e.id}`" @click="mark(e, 'CONTACTED')">Mark as answered</button>
          <button v-if="e.status !== 'CLOSED'" type="button" class="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60" :disabled="busy === e.id" :data-testid="`enquiry-close-${e.id}`" @click="mark(e, 'CLOSED')">Close</button>
          <button v-else type="button" class="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60" :disabled="busy === e.id" :data-testid="`enquiry-reopen-${e.id}`" @click="mark(e, 'NEW')">Reopen</button>
        </div>
      </template>
      <template #expanded="{ row: e }">
        <p class="whitespace-pre-line break-words text-sm text-gray-800" data-no-translate>{{ e.message }}</p>
        <p v-if="mode === 'mine'" class="mt-3 border-t border-gray-200 pt-3 text-xs text-gray-500">
          <span v-if="e.status === 'NEW'">The company has not marked it as answered yet. It replies to your email or phone.</span>
          <span v-else>The company marked it as answered. Check your email or phone for its reply.</span>
        </p>
      </template>
    </DataTable>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { tr } from '@/i18n/autoText'
import DataTable from '@/shared/components/DataTable.vue'
import { enquiryApi, type ListingEnquiry, type ListingEnquiryStatus } from '../api/enquiry.api'
import { pendingJoinRequest } from '@/features/workspace/pendingMembership'

const props = defineProps<{ mode: 'received' | 'mine' }>()
const emit = defineEmits<{ (e: 'changed'): void }>()

const rows = ref<ListingEnquiry[]>([])
const loading = ref(true)
const error = ref('')
const status = ref<ListingEnquiryStatus | ''>('')
const page = ref(0)
const totalPages = ref(0)
const total = ref<number | null>(null)
const busy = ref<string | null>(null)
// Waiting for the company admin's approval: shown, nothing can be changed (no column of buttons).
const readOnly = computed(() => !!pendingJoinRequest.value)

const filters = computed(() => [
  { value: '' as const, label: tr('All') },
  { value: 'NEW' as const, label: tr('New') },
  { value: 'CONTACTED' as const, label: tr('Answered') },
  { value: 'CLOSED' as const, label: tr('Closed') }
])

const emptyText = computed(() =>
  error.value
    ? '—'
    : props.mode === 'received'
      ? tr('No enquiries yet. When someone asks about your company, a property or a product, it appears here and is emailed to you.')
      : tr('You have not sent an enquiry while signed in yet.')
)
// `value` is what a column is searched and sorted by when that is not the field itself. The
// sender's own list has no column of buttons: there is nothing a sender does to an enquiry.
const columns = computed(() => [
  { key: 'about', label: tr('About'), value: (e: ListingEnquiry) => [e.subjectTitle, e.organizationName].filter(Boolean).join(' ') },
  ...(props.mode === 'received' ? [{ key: 'from', label: tr('From'), value: (e: ListingEnquiry) => [e.name, e.email, e.phoneNumber].filter(Boolean).join(' ') }] : []),
  { key: 'message', label: tr('Message'), sortable: false },
  { key: 'createdAt', label: tr('Date'), nowrap: true, searchable: false },
  { key: 'status', label: tr('Status'), value: (e: ListingEnquiry) => statusLabel(e.status) },
  ...(props.mode === 'received' && !readOnly.value ? [{ key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }] : [])
])

function statusLabel(s: ListingEnquiryStatus) {
  return s === 'NEW' ? tr('New') : s === 'CONTACTED' ? tr('Answered') : tr('Closed')
}
function statusCls(s: ListingEnquiryStatus) {
  return s === 'NEW' ? 'bg-amber-100 text-amber-800' : s === 'CONTACTED' ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-600'
}
function formatDate(value: string) {
  return value ? new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : ''
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const result = props.mode === 'received' ? await enquiryApi.received({ status: status.value, page: page.value }) : await enquiryApi.mine({ page: page.value })
    rows.value = result.content
    totalPages.value = result.totalPages
    total.value = result.totalElements ?? null
  } catch (e: any) {
    error.value = e?.response?.data?.message || tr('Could not load the enquiries.')
  } finally {
    loading.value = false
  }
}

function setStatus(value: ListingEnquiryStatus | '') {
  status.value = value
  page.value = 0
  load()
}
function goTo(next: number) {
  page.value = next
  load()
}

async function mark(e: ListingEnquiry, next: ListingEnquiryStatus) {
  if (!e.id) return
  busy.value = e.id
  error.value = ''
  try {
    const saved = await enquiryApi.setReceivedStatus(e.id, next)
    rows.value = rows.value.map((r) => (r.id === saved.id ? saved : r))
    emit('changed')
    // Under a status filter the enquiry no longer belongs in this list: read the page again, or it
    // stays among "New" as answered while the total and the pages still count it.
    if (status.value && saved.status !== status.value) {
      if (rows.value.length === 1 && page.value > 0) page.value--
      await load()
    }
  } catch (err: any) {
    error.value = err?.response?.data?.message || tr('Could not update the enquiry.')
  } finally {
    busy.value = null
  }
}

onMounted(load)
defineExpose({ load })
</script>
