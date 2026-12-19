<template>
  <!-- Enquiries as a list of cards: the ones a company received (it answers and marks them), or
       the ones a signed-in person sent. The text is plain English; it is translated automatically. -->
  <section class="space-y-4" :data-testid="`enquiries-${mode}`">
    <div v-if="mode === 'received'" class="flex flex-wrap items-center gap-2">
      <button v-for="f in filters" :key="f.value" type="button" class="rounded-full border px-3 py-1.5 text-xs font-semibold" :class="status === f.value ? 'border-primary-600 bg-primary-600 text-white' : 'border-gray-300 text-gray-700 hover:border-primary-400'" :data-testid="`enquiries-filter-${f.value || 'all'}`" @click="setStatus(f.value)">{{ f.label }}</button>
    </div>

    <p v-if="error" class="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert" data-testid="enquiries-error">{{ error }}</p>
    <p v-if="loading" class="py-6 text-center text-sm text-gray-500">Loading...</p>
    <div v-else-if="!rows.length && !error" class="rounded-xl border border-dashed border-gray-300 bg-white px-4 py-10 text-center text-sm text-gray-500" data-testid="enquiries-empty">
      <span v-if="mode === 'received'">No enquiries yet. When someone asks about your company, a property or a product, it appears here and is emailed to you.</span>
      <span v-else>You have not sent an enquiry while signed in yet.</span>
    </div>

    <ul v-else class="space-y-3">
      <li v-for="e in rows" :key="e.id" class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm" :data-testid="`enquiry-${e.id}`">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div class="min-w-0">
            <p class="text-xs font-semibold uppercase tracking-wide text-gray-500">About</p>
            <p class="break-words font-semibold text-gray-900" data-no-translate>{{ e.subjectTitle || e.organizationName || '—' }}</p>
            <p v-if="mode === 'mine' && e.organizationName && e.organizationName !== e.subjectTitle" class="text-xs text-gray-500" data-no-translate>{{ e.organizationName }}</p>
          </div>
          <div class="text-right">
            <span class="inline-block rounded-full px-2 py-0.5 text-xs font-semibold" :class="statusCls(e.status)" :data-testid="`enquiry-status-${e.id}`">{{ statusLabel(e.status) }}</span>
            <p class="mt-1 text-xs text-gray-500" data-no-translate>{{ formatDate(e.createdAt) }}</p>
          </div>
        </div>

        <p class="mt-3 whitespace-pre-line break-words text-sm text-gray-800" data-no-translate>{{ e.message }}</p>

        <div v-if="mode === 'received'" class="mt-3 border-t border-gray-100 pt-3">
          <p class="text-sm font-medium text-gray-900" data-no-translate>{{ e.name }}</p>
          <div class="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <a :href="`mailto:${e.email}`" class="break-all font-semibold text-primary-700 hover:underline" data-no-translate>{{ e.email }}</a>
            <a v-if="e.phoneNumber" :href="`tel:${e.phoneNumber}`" class="font-semibold text-primary-700 hover:underline" data-no-translate>{{ e.phoneNumber }}</a>
          </div>
          <div class="mt-3 flex flex-wrap gap-2">
            <button v-if="e.status === 'NEW'" type="button" class="rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-700 disabled:opacity-60" :disabled="busy === e.id" :data-testid="`enquiry-contacted-${e.id}`" @click="mark(e, 'CONTACTED')">Mark as answered</button>
            <button v-if="e.status !== 'CLOSED'" type="button" class="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60" :disabled="busy === e.id" :data-testid="`enquiry-close-${e.id}`" @click="mark(e, 'CLOSED')">Close</button>
            <button v-else type="button" class="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60" :disabled="busy === e.id" :data-testid="`enquiry-reopen-${e.id}`" @click="mark(e, 'NEW')">Reopen</button>
          </div>
        </div>
        <p v-else class="mt-3 border-t border-gray-100 pt-3 text-xs text-gray-500">
          <span v-if="e.status === 'NEW'">The company has not marked it as answered yet. It replies to your email or phone.</span>
          <span v-else>The company marked it as answered. Check your email or phone for its reply.</span>
        </p>
      </li>
    </ul>

    <div v-if="totalPages > 1" class="flex items-center justify-between text-sm text-gray-600">
      <button type="button" class="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-semibold disabled:opacity-40" :disabled="page === 0" data-testid="enquiries-prev" @click="goTo(page - 1)">←</button>
      <span data-no-translate>{{ page + 1 }} / {{ totalPages }}</span>
      <button type="button" class="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-semibold disabled:opacity-40" :disabled="page + 1 >= totalPages" data-testid="enquiries-next" @click="goTo(page + 1)">→</button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { tr } from '@/i18n/autoText'
import { enquiryApi, type ListingEnquiry, type ListingEnquiryStatus } from '../api/enquiry.api'

const props = defineProps<{ mode: 'received' | 'mine' }>()
const emit = defineEmits<{ (e: 'changed'): void }>()

const rows = ref<ListingEnquiry[]>([])
const loading = ref(true)
const error = ref('')
const status = ref<ListingEnquiryStatus | ''>('')
const page = ref(0)
const totalPages = ref(0)
const busy = ref<string | null>(null)

const filters = computed(() => [
  { value: '' as const, label: tr('All') },
  { value: 'NEW' as const, label: tr('New') },
  { value: 'CONTACTED' as const, label: tr('Answered') },
  { value: 'CLOSED' as const, label: tr('Closed') }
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
  } catch (err: any) {
    error.value = err?.response?.data?.message || tr('Could not update the enquiry.')
  } finally {
    busy.value = null
  }
}

onMounted(load)
defineExpose({ load })
</script>
