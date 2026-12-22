<template>
  <!-- The building's own photos and videos, in its edit pop-up: add several at once, remove one.
       Changes are saved at once; a failure is shown here, inside the pop-up. -->
  <section class="space-y-3" data-testid="building-media">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h4 class="text-sm font-semibold" :class="dark ? 'text-admin-fg' : 'text-gray-900'">Photos and videos of the building</h4>
        <p class="text-xs" :class="dark ? 'text-admin-subtle' : 'text-gray-500'">The first one is shown on the building's card and page. Changes are saved at once.</p>
      </div>
      <label
        class="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors"
        :class="[dark ? 'bg-admin-accent text-admin-accent-fg hover:bg-admin-accent-hover' : 'bg-primary-600 text-white hover:bg-primary-700', uploading ? 'pointer-events-none opacity-60' : '']"
      >
        <span class="material-icons !text-[18px] leading-none" aria-hidden="true">add_photo_alternate</span>
        <span v-if="uploading">Uploading…</span>
        <span v-else>Add photos / videos</span>
        <input type="file" class="sr-only" accept="image/*,video/*" multiple data-testid="building-media-input" @change="upload" />
      </label>
    </div>

    <p v-if="error" class="text-sm" :class="dark ? 'text-admin-danger' : 'text-red-600'" role="alert" data-testid="building-media-error">{{ error }}</p>

    <p v-if="!images.length" class="text-sm" :class="dark ? 'text-admin-subtle' : 'text-gray-500'">No photos yet.</p>
    <ul v-else class="grid grid-cols-3 gap-2 sm:grid-cols-4">
      <li
        v-for="(m, i) in images"
        :key="m.id"
        class="group relative aspect-[4/3] overflow-hidden rounded-lg"
        :class="dark ? 'bg-admin-raised' : 'bg-gray-100'"
        :data-testid="`building-media-${m.id}`"
      >
        <video v-if="isVideoUrl(m.imageUrl)" :src="mediaUrl(m.imageUrl)" class="h-full w-full object-cover" muted preload="metadata" />
        <img v-else :src="thumbUrl(m.imageUrl, 320)" :alt="m.caption || `Photo ${i + 1}`" class="h-full w-full object-cover" loading="lazy" />
        <span v-if="i === 0" class="absolute left-1 top-1 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-bold text-white">Main</span>
        <button
          type="button"
          class="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white hover:bg-red-600"
          :aria-label="`Remove photo ${i + 1}`"
          :disabled="removing === m.id"
          :data-testid="`building-media-remove-${m.id}`"
          @click="remove(m)"
        >
          <span class="material-icons !text-[16px] leading-none" aria-hidden="true">close</span>
        </button>
      </li>
    </ul>
  </section>
</template>

<script setup>
import { trf } from '@/i18n/autoText'
import { ref, computed } from 'vue'
import api, { mediaUrl, thumbUrl } from '@/shared/api/client'
import { isVideoUrl } from '@/shared/utils'
import { confirmDialog } from '@/shared/dialogs'

const props = defineProps({
  buildingId: { type: String, required: true },
  modelValue: { type: Array, default: () => [] },
  /** The admin portal's dark pop-up. */
  dark: { type: Boolean, default: false }
})
const emit = defineEmits(['update:modelValue'])

const images = computed(() => props.modelValue || [])
const uploading = ref(false)
const removing = ref(null)
const error = ref('')

async function upload(event) {
  const files = [...(event.target.files || [])]
  event.target.value = ''
  if (!files.length) return
  const big = files.find((f) => f.size > 100 * 1024 * 1024)
  if (big) {
    error.value = trf('{{name}} is larger than 100 MB.', { name: big.name })
    return
  }
  error.value = ''
  uploading.value = true
  try {
    const body = new FormData()
    files.forEach((f) => body.append('files', f))
    const { data } = await api.post(`/buildings/${props.buildingId}/images`, body, { headers: { 'Content-Type': 'multipart/form-data' } })
    emit('update:modelValue', data?.images || [])
  } catch (e) {
    error.value = e?.response?.data?.message || 'The photos could not be uploaded. Try again.'
  } finally {
    uploading.value = false
  }
}

async function remove(m) {
  if (!(await confirmDialog('Remove this photo from the building?'))) return
  error.value = ''
  removing.value = m.id
  try {
    const { data } = await api.delete(`/buildings/${props.buildingId}/images/${m.id}`)
    emit('update:modelValue', data?.images || [])
  } catch (e) {
    error.value = e?.response?.data?.message || 'The photo could not be removed. Try again.'
  } finally {
    removing.value = null
  }
}
</script>
