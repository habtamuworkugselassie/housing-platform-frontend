<template>
  <section id="virtual-tour" class="scroll-mt-24 rounded-2xl border border-gray-200 bg-white p-5 sm:p-8" data-testid="virtual-tour-section">
    <div class="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p class="text-[13px] font-bold uppercase tracking-[0.12em] text-primary-600">360° virtual tour</p>
        <h2 class="mt-1 text-2xl font-extrabold tracking-tight text-gray-900 sm:text-3xl">Walk through it from anywhere</h2>
        <p class="mt-2 max-w-2xl text-sm leading-relaxed text-gray-600 sm:text-base">Look around every room before you visit. Start the tour, then drag to turn and pick a room below.</p>
      </div>
      <router-link
        :to="fullScreenPath"
        class="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700 transition-colors hover:border-primary-400 hover:bg-primary-50 sm:self-auto"
        data-testid="tour-fullscreen-link"
      >
        <span class="material-icons !text-[18px] leading-none" aria-hidden="true">open_in_full</span>
        <span>Open full screen</span>
      </router-link>
    </div>

    <div v-if="!started" class="on-dark relative aspect-[4/3] overflow-hidden rounded-2xl bg-primary-950 sm:aspect-[16/9]" data-testid="tour-poster">
      <img v-if="posterSrc" :src="posterSrc" alt="" class="absolute inset-0 h-full w-full object-cover opacity-70" />
      <div class="absolute inset-0 bg-gradient-to-t from-primary-950/90 via-primary-950/30 to-primary-950/10" aria-hidden="true"></div>
      <div class="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center">
        <span class="flex h-16 w-16 items-center justify-center rounded-full border border-white/40 bg-white/10 text-white backdrop-blur-sm sm:h-20 sm:w-20">
          <span class="material-icons !text-[36px] leading-none sm:!text-[44px]" aria-hidden="true">360</span>
        </span>
        <button
          type="button"
          class="inline-flex items-center gap-2 rounded-xl bg-gold-400 px-6 py-3 text-sm font-bold text-primary-950 shadow-lg transition-colors hover:bg-gold-500 sm:text-base"
          data-testid="tour-start"
          @click="begin(null)"
        >
          <span class="material-icons !text-[20px] leading-none" aria-hidden="true">play_arrow</span>
          <span>Start 360° tour</span>
        </button>
        <p class="flex items-center gap-1.5 text-xs font-medium text-white/80 sm:text-sm">
          <span class="material-icons !text-[16px] leading-none" aria-hidden="true">pan_tool</span>
          <span>Drag to look around</span>
        </p>
      </div>
    </div>
    <VirtualTourViewer v-else :tour="tour" :start-at="startAt" />

    <!-- Before the tour starts, the rooms are already listed; a tap starts the tour there. -->
    <div v-if="!started && sceneChips.length > 1" class="mt-3 flex gap-2 overflow-x-auto pb-1" data-testid="tour-poster-chips">
      <button
        v-for="s in sceneChips"
        :key="s.id"
        type="button"
        class="shrink-0 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 transition-colors hover:border-primary-300 hover:text-primary-700"
        @click="begin(s.id)"
      >
        {{ s.title }}
      </button>
    </div>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue'
import { mediaUrl } from '@/shared/api/client'
import { orderedScenes } from '../api/tour.api'
import VirtualTourViewer from './VirtualTourViewer.vue'

/**
 * The "360° virtual tour" part of the public property and building pages: a poster with "Start 360° tour", so
 * the viewer (and its code) loads only for a visitor who asks for it.
 */
const props = defineProps({
  tour: { type: Object, required: true },
  propertyId: { type: String, required: true },
  /** Whose tour: 'properties' (default) or 'buildings'; propertyId is then the building's id. */
  kind: { type: String, default: 'properties' },
  /** The property's own photo, shown behind the start button when the tour has no scenes. */
  poster: { type: String, default: '' }
})

const started = ref(false)
const startAt = ref(null)
const sceneChips = computed(() => orderedScenes(props.tour))
const posterSrc = computed(() => mediaUrl(sceneChips.value[0]?.imageUrl || props.poster) || '')
const fullScreenPath = computed(() => `/marketplace/${props.kind}/${props.propertyId}/tour`)

function begin(sceneId) {
  startAt.value = sceneId
  started.value = true
}
</script>
