<template>
  <div v-if="images.length" class="flex gap-2 overflow-x-auto pb-1" data-testid="record-gallery">
    <button
      v-for="(img, i) in images"
      :key="i"
      type="button"
      :aria-label="`Open photo ${i + 1}`"
      class="h-24 w-32 shrink-0 overflow-hidden rounded-lg border border-gray-200 bg-gray-50"
      @click="openAt(i)"
    >
      <img :src="img.src" :alt="img.alt || ''" class="h-full w-full object-cover" loading="lazy" />
    </button>
  </div>
  <MediaViewer v-model:open="open" v-model:start="start" :items="items" />
</template>

<script setup>
import { computed, ref } from 'vue'
import MediaViewer from '@/shared/components/MediaViewer.vue'

/** images: [{ src, alt }]. A picture opens full screen above the pop-up, never in a new tab. */
const props = defineProps({ images: { type: Array, default: () => [] } })
const open = ref(false)
const start = ref(0)
const items = computed(() => props.images.map((i) => ({ url: i.src, caption: i.alt || '' })))
function openAt(i) {
  start.value = i
  open.value = true
}
</script>
