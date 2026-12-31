<template>
  <WorkspaceLayout active="reviews">
    <div class="mx-auto max-w-5xl text-gray-900">
      <h1 class="text-2xl font-semibold">Reviews</h1>
      <p class="mt-1 text-sm text-gray-500">What customers wrote about your company and your properties. Everyone can read them on your public pages.</p>

      <p v-if="!loading && reviews.length" class="mt-4 text-sm text-gray-700" data-testid="reviews-summary">
        <span class="text-lg font-bold" data-no-translate>{{ average }}</span> <span class="text-amber-500" aria-hidden="true">★</span>
        <span class="ml-1 text-gray-500">average of</span> <span class="font-semibold" data-no-translate>{{ reviews.length }}</span> <span class="text-gray-500">reviews</span>
      </p>

      <p v-if="error" class="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert" data-testid="reviews-error">{{ error }}</p>
      <p v-if="loading" class="py-6 text-center text-sm text-gray-500">Loading...</p>
      <div v-else-if="!reviews.length && !error" class="mt-6 rounded-xl border border-dashed border-gray-300 bg-white px-4 py-10 text-center text-sm text-gray-500" data-testid="reviews-empty">No reviews yet. Signed-in customers can write one on your company page or on a property.</div>

      <!-- The shared table; the whole review is in the opened row. -->
      <div v-else class="mt-4">
        <DataTable tone="plain" :columns="columns" :rows="reviews" :row-test-id="(r) => `review-${r.id}`" :initial-sort="{ key: 'createdAt', dir: 'desc' }" min-width="760px">
          <template #cell-userName="{ row: r }"><span class="font-semibold text-gray-900" data-no-translate>{{ r.userName }}</span></template>
          <template #cell-about="{ row: r }">
            <span v-if="r.propertyTitle">About the property</span><span v-else>About your company</span>
            <span v-if="r.propertyTitle" class="font-medium text-gray-900" data-no-translate> {{ r.propertyTitle }}</span>
          </template>
          <template #cell-rating="{ row: r }">
            <span class="whitespace-nowrap text-amber-500" :aria-label="`${r.rating} / 5`" data-no-translate>{{ '★'.repeat(r.rating) }}<span class="text-gray-300">{{ '★'.repeat(5 - r.rating) }}</span></span>
          </template>
          <template #cell-comment="{ row: r }">
            <p v-if="r.comment" class="line-clamp-2 max-w-md break-words text-gray-800" data-no-translate>{{ r.comment }}</p>
            <span v-else>—</span>
          </template>
          <template #cell-createdAt="{ row: r }"><span data-no-translate>{{ formatDate(r.createdAt) }}</span></template>
          <template #cell-actions="{ row: r }">
            <div class="flex flex-wrap items-center justify-end gap-2">
              <ReportButton target-type="REVIEW" :target-id="r.id" :title="r.comment || r.userName" />
            </div>
          </template>
          <template #expanded="{ row: r }">
            <p v-if="r.comment" class="whitespace-pre-line break-words text-sm text-gray-800" data-no-translate>{{ r.comment }}</p>
            <p v-else class="text-sm text-gray-500">—</p>
          </template>
        </DataTable>
      </div>
    </div>
  </WorkspaceLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import ReportButton from '@/shared/components/ReportButton.vue'
import DataTable from '@/shared/components/DataTable.vue'
import api from '@/shared/api/client'
import { tr } from '@/i18n/autoText'
import { pendingJoinRequest } from '@/features/workspace/pendingMembership'

interface ReceivedReview {
  id: string
  propertyId: string | null
  propertyTitle: string | null
  userName: string
  rating: number
  comment: string | null
  createdAt: string
}

// Waiting for the company admin's approval: shown, nothing can be changed (reporting a review is a write).
const readOnly = computed(() => !!pendingJoinRequest.value)
const reviews = ref<ReceivedReview[]>([])
const loading = ref(true)
const error = ref('')

const average = computed(() => (reviews.value.length ? (reviews.value.reduce((sum, r) => sum + (r.rating || 0), 0) / reviews.value.length).toFixed(1) : ''))

// `value` is what a column is searched and sorted by when that is not the field itself.
const columns = computed(() => [
  { key: 'userName', label: tr('Name') },
  { key: 'about', label: tr('About'), value: (r: ReceivedReview) => r.propertyTitle || tr('About your company') },
  { key: 'rating', label: tr('Rating'), nowrap: true, value: (r: ReceivedReview) => Number(r.rating ?? 0), searchable: false, filter: 'select' },
  { key: 'comment', label: tr('Comment'), sortable: false },
  { key: 'createdAt', label: tr('Date'), nowrap: true, searchable: false },
  ...(readOnly.value ? [] : [{ key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }])
])

function formatDate(value: string) {
  return value ? new Date(value).toLocaleDateString([], { dateStyle: 'medium' }) : ''
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const response = await api.get<ReceivedReview[]>('/reviews/mine')
    reviews.value = response.data
  } catch (e: any) {
    reviews.value = []
    error.value = e?.response?.data?.message || tr('Could not load the reviews.')
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>
