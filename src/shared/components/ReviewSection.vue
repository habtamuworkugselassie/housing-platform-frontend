<template>
  <div class="bg-white border border-gray-200 rounded-2xl p-6 sm:p-8 mt-6">
    <div class="flex items-center justify-between mb-6">
      <h2 class="text-2xl font-bold text-gray-900">{{ $t('common.reviews') || 'Reviews' }} (<span data-testid="review-count">{{ shownCount || 0 }}</span>)</h2>
      <div v-if="shownAverage" class="flex items-center gap-2">
        <div class="flex text-gray-900">
          <svg v-for="i in 5" :key="i" class="w-5 h-5" :class="i <= Math.round(shownAverage) ? 'fill-current text-gray-900' : 'text-gray-600'" viewBox="0 0 20 20">
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
        </div>
        <span class="text-gray-900 font-bold" data-testid="review-average">{{ Number(shownAverage).toFixed(1) }}</span>
      </div>
    </div>

    <!-- Review List -->
    <div v-if="loading" class="flex justify-center py-8">
      <div class="inline-block h-8 w-8 animate-spin rounded-full border-b-2 border-gray-200"></div>
    </div>
    <div v-else-if="loadFailed" class="text-center py-8 text-red-600 border border-gray-200 rounded-xl bg-white mb-8" role="alert" data-testid="reviews-load-error">
      Could not load reviews.
    </div>
    <div v-else-if="reviews.length" class="space-y-4 mb-8">
      <div
        v-for="review in reviews"
        :key="review.id"
        :class="[
          'rounded-xl p-4 border transition-colors',
          isOwnReview(review)
            ? 'bg-violet-950/10 border-white/15 ring-1 ring-inset ring-white/15'
            : 'bg-white border-gray-200 hover:border-primary-400/30'
        ]"
      >
        <!-- Edit mode: a pop-up over the review -->
        <PopUp v-if="editingId === review.id" title="Editing your review" :closeable="!savingEdit" testid="review-edit-popup" @close="cancelEdit">
          <div class="mb-3">
            <label class="block text-sm font-medium text-gray-600 mb-2">Rating</label>
            <div class="flex gap-1" @mouseleave="editHoverRating = 0">
              <button v-for="i in 5" :key="i" type="button" @mouseenter="editHoverRating = i" @click="editDraft.rating = i" class="focus:outline-none transition-transform hover:scale-110">
                <svg class="w-8 h-8" :class="(editHoverRating || editDraft.rating) >= i ? 'fill-current text-gray-900' : 'text-gray-600'" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              </button>
            </div>
          </div>
          <div class="mb-4">
            <label class="block text-sm font-medium text-gray-600 mb-2">Comment</label>
            <textarea
              v-model="editDraft.comment"
              rows="4"
              class="w-full border border-gray-300 bg-white rounded-lg p-3 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
              placeholder="Share your experience..."
            />
          </div>
          <div v-if="editError" class="text-red-600 text-sm mb-3">{{ editError }}</div>
          <div class="flex flex-wrap gap-2">
            <button
              type="button"
              :disabled="savingEdit || editDraft.rating === 0"
              class="px-4 py-2 rounded-lg font-semibold bg-primary-600 text-white hover:bg-primary-100 disabled:opacity-50 disabled:bg-primary-300 transition-colors"
              @click="saveEdit(review.id)"
            >
              <span v-if="savingEdit">Saving…</span><span v-else>Save</span>
            </button>
            <button
              type="button"
              class="px-4 py-2 rounded-lg font-semibold border border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors"
              :disabled="savingEdit"
              @click="cancelEdit"
            >
              Cancel
            </button>
          </div>
        </PopUp>

        <!-- Read mode -->
        <div>
          <div class="flex items-start justify-between gap-3 mb-2">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-10 h-10 rounded-full bg-gray-100 overflow-hidden shrink-0 border border-gray-300">
                <img
                  v-if="review.userImageUrl"
                  :src="mediaUrl(review.userImageUrl)"
                  :alt="review.userName ? `${review.userName} profile photo` : 'Reviewer profile photo'"
                  class="w-full h-full object-cover"
                />
                <div v-else class="w-full h-full flex items-center justify-center bg-gray-200 text-gray-600 font-bold">
                  {{ review.userName ? review.userName.charAt(0).toUpperCase() : 'U' }}
                </div>
              </div>
              <div>
                <div class="flex items-center gap-2 flex-wrap">
                  <p class="font-semibold text-gray-900 text-sm">{{ review.userName || $tr('Anonymous User') }}</p>
                  <span
                    v-if="isOwnReview(review)"
                    class="text-[10px] uppercase tracking-wide px-2 py-0.5 rounded bg-violet-950/30 text-white font-medium shrink-0"
                  >
                    Your review
                  </span>
                </div>
                <p class="text-xs text-gray-500">{{ formatDate(review.createdAt) }}</p>
                <ReportButton target-type="REVIEW" :target-id="review.id" :title="(review.comment || '').slice(0, 120)" class="-ms-2.5 mt-1" />
              </div>
            </div>
            <div class="flex items-start gap-3 shrink-0">
              <div class="flex">
                <svg v-for="i in 5" :key="i" class="w-4 h-4" :class="i <= review.rating ? 'fill-current text-gray-900' : 'text-gray-600'" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              </div>
              <div v-if="isOwnReview(review)" class="flex gap-1">
                <button
                  type="button"
                  class="text-xs px-2 py-1 rounded-md bg-primary-600 text-white hover:bg-primary-100 font-medium transition-colors"
                  @click="startEdit(review)"
                >
                  Edit
                </button>
                <button
                  type="button"
                  class="text-xs px-2 py-1 rounded-md border border-gray-300 text-gray-600 hover:border-red-400/80 hover:text-red-600 hover:bg-red-500/10 transition-colors"
                  :disabled="deletingId === review.id"
                  @click="confirmDelete(review.id)"
                >
                  {{ deletingId === review.id ? '…' : 'Delete' }}
                </button>
              </div>
            </div>
          </div>
          <p class="text-gray-600 text-sm whitespace-pre-line mt-3">{{ review.comment }}</p>
        </div>
      </div>
    </div>
    <div v-else class="text-center py-8 text-gray-500 border border-gray-200 rounded-xl bg-white mb-8">
      No reviews yet. Be the first to leave one!
    </div>

    <!-- Review Form -->
    <div v-if="!(isAuthenticated && hasMyReview)" class="border-t border-gray-200 pt-6">
      <h3 class="text-lg font-bold text-gray-900 mb-4">Write a Review</h3>
      <div v-if="submitting" class="text-gray-500 mb-4 text-sm">Submitting...</div>
      <div v-if="submitError" class="text-red-600 mb-4 text-sm">{{ submitError }}</div>

      <div class="mb-4">
        <label class="block text-sm font-medium text-gray-600 mb-2">Rating</label>
        <div class="flex gap-1" @mouseleave="hoverRating = 0">
          <button v-for="i in 5" :key="i" type="button" @mouseenter="hoverRating = i" @click="newReview.rating = i" class="focus:outline-none transition-transform hover:scale-110">
            <svg class="w-8 h-8" :class="(hoverRating || newReview.rating) >= i ? 'fill-current text-gray-900' : 'text-gray-600'" viewBox="0 0 20 20">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
          </button>
        </div>
      </div>
      <div class="mb-4">
        <label class="block text-sm font-medium text-gray-600 mb-2">Comment</label>
        <textarea
          v-model="newReview.comment"
          rows="4"
          class="w-full border border-gray-300 bg-white rounded-lg p-3 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
          placeholder="Share your experience..."
        />
      </div>
      <button
        type="button"
        @click="submitReview"
        :disabled="submitting || newReview.rating === 0"
        class="px-6 py-2 rounded-lg font-semibold bg-primary-600 text-white hover:bg-primary-100 disabled:opacity-50 disabled:bg-primary-300 transition-colors"
      >
        Submit Review
      </button>
    </div>
    <div v-else class="border-t border-gray-200 pt-6">
      <p class="text-gray-500 text-sm">You have already submitted a review. Edit or delete it in the list above.</p>
    </div>
  </div>
</template>

<script setup>
import ReportButton from '@/shared/components/ReportButton.vue'
import { confirmDialog, notify } from '@/shared/dialogs'
import { ref, watch, onMounted, computed } from 'vue'
import { useAuthStore } from '@/features/auth'
import api, { mediaUrl } from '@/shared/api/client'
import PopUp from './PopUp.vue'
import { tr } from '@/i18n/autoText'


const props = defineProps({
  targetType: {
    type: String,
    required: true,
    validator: (value) => ['property', 'organization'].includes(value)
  },
  targetId: {
    type: String,
    required: true
  },
  averageRating: {
    type: Number,
    default: 0
  },
  reviewCount: {
    type: Number,
    default: 0
  }
})

const emit = defineEmits(['review-added'])

const authStore = useAuthStore()
const isAuthenticated = computed(() => authStore.isAuthenticated)
const user = computed(() => authStore.user)

const loading = ref(true)
const reviews = ref([])
/** The list could not be read: the totals the page gave stay, and the list says so. */
const loadFailed = ref(false)
/** The list has been read: it is every review, so the count and the average come from it. */
const listed = ref(false)
const submitting = ref(false)
const submitError = ref(null)
const hoverRating = ref(0)
const newReview = ref({
  rating: 0,
  comment: ''
})

const editingId = ref(null)
const editDraft = ref({ rating: 0, comment: '' })
const editHoverRating = ref(0)
const savingEdit = ref(false)
const editError = ref(null)
const deletingId = ref(null)

const reviewsBasePath = () =>
  props.targetType === 'property'
    ? `/properties/${props.targetId}/reviews`
    : `/organizations/${props.targetId}/reviews`

// The page's own totals can be minutes old (the server keeps a property for a while) and are not
// read again when a review is added, changed or deleted; the list is.
const shownCount = computed(() => (listed.value ? reviews.value.length : props.reviewCount))
const shownAverage = computed(() => {
  if (!listed.value) return props.averageRating
  if (!reviews.value.length) return 0
  return reviews.value.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / reviews.value.length
})

const hasMyReview = computed(() => {
  const uid = user.value?.id
  if (!uid || !isAuthenticated.value) return false
  return reviews.value.some((r) => r.userId && String(r.userId) === String(uid))
})

function isOwnReview(review) {
  if (!isAuthenticated.value || !user.value?.id || !review.userId) return false
  return String(review.userId) === String(user.value.id)
}

const fetchReviews = async () => {
  if (!props.targetId) return
  loading.value = true
  loadFailed.value = false
  try {
    const response = await api.get(reviewsBasePath())
    reviews.value = response.data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    listed.value = true
  } catch {
    reviews.value = []
    listed.value = false
    loadFailed.value = true
  } finally {
    loading.value = false
  }
}

const submitReview = async () => {
  if (newReview.value.rating === 0) return
  submitting.value = true
  submitError.value = null

  try {
    const payload = {
      ...newReview.value,
      userId: user.value ? user.value.id : null
    }

    const response = await api.post(reviewsBasePath(), payload)
    reviews.value.unshift(response.data)

    newReview.value.rating = 0
    newReview.value.comment = ''
    hoverRating.value = 0

    emit('review-added')
  } catch (err) {
    submitError.value = err.response?.data?.message || tr('Could not send your review. Please try again.')
  } finally {
    submitting.value = false
  }
}

function startEdit(review) {
  editingId.value = review.id
  editDraft.value = { rating: review.rating, comment: review.comment || '' }
  editHoverRating.value = 0
  editError.value = null
}

function cancelEdit() {
  editingId.value = null
  editError.value = null
}

const saveEdit = async (reviewId) => {
  if (editDraft.value.rating === 0) return
  savingEdit.value = true
  editError.value = null
  try {
    const { data } = await api.put(`${reviewsBasePath()}/${reviewId}`, {
      rating: editDraft.value.rating,
      comment: editDraft.value.comment
    })
    const i = reviews.value.findIndex((r) => r.id === reviewId)
    if (i !== -1) reviews.value[i] = data
    editingId.value = null
    emit('review-added')
  } catch (err) {
    editError.value = err.response?.data?.message || tr('Could not save your review. Please try again.')
  } finally {
    savingEdit.value = false
  }
}

const confirmDelete = async (reviewId) => {
  if (!await confirmDialog('Delete this review? This cannot be undone.')) return
  deletingId.value = reviewId
  try {
    await api.delete(`${reviewsBasePath()}/${reviewId}`)
    reviews.value = reviews.value.filter((r) => r.id !== reviewId)
    if (editingId.value === reviewId) cancelEdit()
    emit('review-added')
  } catch (err) {
    notify(err.response?.data?.message || tr('Could not delete your review. Please try again.'))
  } finally {
    deletingId.value = null
  }
}

const formatDate = (dateStr) => {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: 'numeric' }).format(d)
}

watch(() => props.targetId, () => {
  fetchReviews()
})

onMounted(() => {
  fetchReviews()
})
</script>
