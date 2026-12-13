<template>
  <div v-if="images.length" class="flex gap-2 overflow-x-auto pb-1" data-testid="record-gallery">
    <a v-for="(img, i) in images" :key="i" :href="img.src" target="_blank" rel="noopener" class="h-24 w-32 shrink-0 overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
      <img :src="img.src" :alt="img.alt || ''" class="h-full w-full object-cover" loading="lazy" />
    </a>
  </div>
</template>

<script setup>
/** images: [{ src, alt }]. A picture opens the file itself in a new tab, as any file does. */
defineProps({ images: { type: Array, default: () => [] } })
</script>
