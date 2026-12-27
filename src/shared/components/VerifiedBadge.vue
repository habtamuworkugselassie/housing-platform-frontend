<template>
  <span
    v-if="displayLevel"
    class="verified-badge relative inline-flex shrink-0"
    tabindex="0"
    role="button"
    :aria-label="displayLevel === 'FULL' ? 'Verified company' : 'Partially verified'"
    @click.stop.prevent
    @keydown.enter.stop.prevent
  >
    <span
      class="inline-flex items-center rounded-full border border-blue-400/50 bg-[#1DA1F2]/20 font-semibold text-blue-300"
      :class="size === 'sm' ? 'px-1.5 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-xs'"
    >
      <!-- Twitter-style blue check: circle with check -->
      <svg
        class="mr-1 flex-shrink-0 text-[#1DA1F2]"
        :class="size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5'"
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
      >
        <path
          fill-rule="evenodd"
          d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm4.207 7.793a1 1 0 0 0-1.414-1.414L10 12.586 8.207 10.793a1 1 0 0 0-1.414 1.414l2.5 2.5a1 1 0 0 0 1.414 0l5.5-5.5z"
          clip-rule="evenodd"
        />
      </svg>
      <span v-if="displayLevel === 'FULL'">Verified</span><span v-else>Half verified</span>
    </span>

    <!-- Explainer: shown on hover and keyboard focus, no JavaScript. -->
    <span
      class="verified-pop pointer-events-none absolute left-0 top-full z-20 mt-2 w-60 rounded-xl border border-gray-200 bg-white p-3 text-left shadow-lg"
      role="tooltip"
    >
      <span class="flex items-center gap-1.5 text-sm font-bold text-gray-900">
        <svg class="h-4 w-4 text-[#1DA1F2]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path
            fill-rule="evenodd"
            d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm4.207 7.793a1 1 0 0 0-1.414-1.414L10 12.586 8.207 10.793a1 1 0 0 0-1.414 1.414l2.5 2.5a1 1 0 0 0 1.414 0l5.5-5.5z"
            clip-rule="evenodd"
          />
        </svg>
        <span v-if="displayLevel === 'FULL'">Fully verified</span>
        <span v-else>Partly verified</span>
      </span>
      <span class="mt-1 block text-xs leading-relaxed text-gray-600">
        <template v-if="displayLevel === 'FULL'">Documents and registration numbers were all checked by our team.</template>
        <template v-else>Some checks are done; the rest are still in review by our team.</template>
      </span>
    </span>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'

/** Display level: FULL = all docs + numbers, HALF = one category complete (e.g. docs but numbers missing). */
const props = withDefaults(
  defineProps<{
    level?: string | null
    size?: 'sm' | 'md'
  }>(),
  { size: 'sm' }
)

const displayLevel = computed(() =>
  props.level === 'FULL' || props.level === 'HALF' ? props.level : null
)
</script>

<style scoped>
.verified-pop {
  opacity: 0;
  visibility: hidden;
  transform: translateY(-2px);
  transition: opacity 0.15s ease, transform 0.15s ease, visibility 0.15s;
}
.verified-badge:hover .verified-pop,
.verified-badge:focus-within .verified-pop,
.verified-badge:focus .verified-pop {
  opacity: 1;
  visibility: visible;
  transform: translateY(0);
}
@media (prefers-reduced-motion: reduce) {
  .verified-pop {
    transition: opacity 0.15s ease, visibility 0.15s;
    transform: none;
  }
}
</style>
