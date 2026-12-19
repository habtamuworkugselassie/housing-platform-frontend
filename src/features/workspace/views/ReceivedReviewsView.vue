<template>
  <WorkspaceLayout active="reviews">
    <div class="mx-auto max-w-3xl text-gray-900">
      <h1 class="text-2xl font-semibold">Reviews</h1>
      <p class="mt-1 text-sm text-gray-500">What customers wrote about your company and your properties. Everyone can read them on your public pages.</p>

      <p v-if="!loading && reviews.length" class="mt-4 text-sm text-gray-700" data-testid="reviews-summary">
        <span class="text-lg font-bold" data-no-translate>{{ average }}</span> <span class="text-amber-500" aria-hidden="true">★</span>
        <span class="ml-1 text-gray-500">average of</span> <span class="font-semibold" data-no-translate>{{ reviews.length }}</span> <span class="text-gray-500">reviews</span>
      </p>

      <p v-if="error" class="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert" data-testid="reviews-error">{{ error }}</p>
      <p v-if="loading" class="py-6 text-center text-sm text-gray-500">Loading...</p>
      <div v-else-if="!reviews.length && !error" class="mt-6 rounded-xl border border-dashed border-gray-300 bg-white px-4 py-10 text-center text-sm text-gray-500" data-testid="reviews-empty">No reviews yet. Signed-in customers can write one on your company page or on a property.</div>

      <ul v-else class="mt-4 space-y-3">
        <li v-for="r in reviews" :key="r.id" class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm" :data-testid="`review-${r.id}`">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div class="min-w-0">
              <p class="font-semibold text-gray-900" data-no-translate>{{ r.userName }}</p>
              <p class="text-xs text-gray-500">
                <span v-if="r.propertyTitle">About the property</span><span v-else>About your company</span>
                <span v-if="r.propertyTitle" class="font-medium text-gray-700" data-no-translate> {{ r.propertyTitle }}</span>
              </p>
            </div>
            <div class="text-right">
              <p class="text-amber-500" :aria-label="`${r.rating} / 5`" data-no-translate>{{ '★'.repeat(r.rating) }}<span class="text-gray-300">{{ '★'.repeat(5 - r.rating) }}</span></p>
              <p class="text-xs text-gray-500" data-no-translate>{{ formatDate(r.createdAt) }}</p>
            </div>
          </div>
          <p v-if="r.comment" class="mt-3 whitespace-pre-line break-words text-sm text-gray-800" data-no-translate>{{ r.comment }}</p>
          <div class="mt-3 flex justify-end border-t border-gray-100 pt-2">
            <ReportButton target-type="REVIEW" :target-id="r.id" :title="r.comment || r.userName" />
          </div>
        </li>
      </ul>
    </div>
  </WorkspaceLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import ReportButton from '@/shared/components/ReportButton.vue'
import api from '@/shared/api/client'
import { tr } from '@/i18n/autoText'

interface ReceivedReview {
  id: string
  propertyId: string | null
  propertyTitle: string | null
  userName: string
  rating: number
  comment: string | null
  createdAt: string
}

const reviews = ref<ReceivedReview[]>([])
const loading = ref(true)
const error = ref('')

const average = computed(() => (reviews.value.length ? (reviews.value.reduce((sum, r) => sum + (r.rating || 0), 0) / reviews.value.length).toFixed(1) : ''))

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
