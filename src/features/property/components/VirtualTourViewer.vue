<template>
  <div :class="['flex flex-col gap-3', fill ? 'h-full min-h-0' : '']" data-testid="tour-viewer" :data-mode="mode">
    <div
      :class="[
        'on-dark relative overflow-hidden bg-primary-950',
        fill ? 'min-h-0 flex-1' : 'aspect-[4/3] rounded-2xl sm:aspect-[16/9]'
      ]"
    >
      <!-- Panorama scenes: the viewer draws into this element once its code has loaded. -->
      <div
        v-if="showingScene"
        ref="sphereEl"
        class="absolute inset-0 touch-none"
        data-testid="tour-sphere"
        @pointerdown="dragged = true"
      ></div>

      <!-- A tour hosted on one of the allowed 360° websites. -->
      <iframe
        v-else-if="showingExternal"
        :key="embed"
        :src="embed"
        title="360° virtual tour"
        class="absolute inset-0 h-full w-full border-0"
        allow="fullscreen; xr-spatial-tracking; gyroscope; accelerometer"
        allowfullscreen
        loading="lazy"
        referrerpolicy="strict-origin-when-cross-origin"
        data-testid="tour-iframe"
      ></iframe>

      <div v-else class="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-white/80" data-testid="tour-empty">
        This virtual tour is not available.
      </div>

      <div v-if="showingScene && state === 'loading'" class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 text-white">
        <span class="inline-block h-10 w-10 animate-spin rounded-full border-2 border-white/30 border-t-gold-400" aria-hidden="true"></span>
        <span class="text-sm font-medium">Loading the 360° view…</span>
      </div>

      <div v-if="showingScene && state === 'failed'" class="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-primary-950/90 p-6 text-center text-white" role="alert" data-testid="tour-error">
        <span class="text-sm">The 360° view could not be loaded.</span>
        <button type="button" class="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-primary-900 hover:bg-primary-50" @click="start">Try again</button>
      </div>

      <div
        v-if="showingScene && state === 'ready' && !dragged"
        class="pointer-events-none absolute bottom-14 left-1/2 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-black/60 px-4 py-2 text-xs font-semibold text-white backdrop-blur-sm sm:text-sm"
        data-testid="tour-hint"
      >
        <span class="material-icons !text-[18px] leading-none" aria-hidden="true">360</span>
        <span>Drag to look around</span>
      </div>
    </div>

    <!-- One chip per room, and the hosted tour when there are both. -->
    <div v-if="chips.length > 1" :class="['flex gap-2 overflow-x-auto pb-1', fill ? 'on-dark px-4' : '']" role="tablist" aria-label="Rooms">
      <button
        v-for="chip in chips"
        :key="chip.key"
        type="button"
        role="tab"
        :aria-selected="active === chip.key"
        :data-testid="`tour-chip-${chip.key}`"
        :class="[
          'shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition-colors',
          active === chip.key
            ? 'border-primary-600 bg-primary-600 text-white'
            : fill
              ? 'border-white/25 bg-white/10 text-white hover:bg-white/20'
              : 'border-gray-200 bg-white text-gray-700 hover:border-primary-300 hover:text-primary-700'
        ]"
        @click="active = chip.key"
      >
        <span v-if="chip.key === EXTERNAL">Full tour</span>
        <span v-else>{{ chip.label }}</span>
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { mediaUrl } from '@/shared/api/client'
import { orderedScenes } from '../api/tour.api'
import { tourEmbedUrl } from '../tour/tourHosts'
import { loadSphereViewer } from '../tour/loadSphereViewer'

/**
 * A property's 360° tour: its panorama scenes in a sphere viewer, or the tour hosted on an allowed
 * 360° website in an iframe. Used by the property page, the full-screen tour page and the portal's
 * tour editor (as a preview). The viewer's code loads only when this component is shown.
 */
const props = defineProps({
  tour: { type: Object, default: null },
  /** Fill the parent's height (the full-screen page) instead of keeping a 16:9 frame. */
  fill: { type: Boolean, default: false },
  /** The scene to open first (a room chip tapped before the tour started). */
  startAt: { type: String, default: null }
})

const EXTERNAL = 'external'
const scenes = computed(() => orderedScenes(props.tour))
const embed = computed(() => tourEmbedUrl(props.tour?.externalUrl))
const mode = computed(() => (scenes.value.length ? 'scenes' : embed.value ? 'external' : 'none'))
const chips = computed(() => {
  const out = scenes.value.map((s) => ({ key: s.id, label: s.title }))
  if (out.length && embed.value) out.push({ key: EXTERNAL, label: '' })
  return out
})

const active = ref(null)
const showingExternal = computed(() => (mode.value === 'external' || active.value === EXTERNAL) && !!embed.value)
const showingScene = computed(() => mode.value === 'scenes' && active.value !== EXTERNAL)
const activeScene = computed(() => scenes.value.find((s) => s.id === active.value) || scenes.value[0] || null)

const sphereEl = ref(null)
const state = ref('idle') // idle | loading | ready | failed
const dragged = ref(false)
let viewer = null

/** A scene's initial direction is stored in degrees; the viewer takes radians. */
const yawOf = (scene) => (Number(scene?.initialYaw) || 0) * (Math.PI / 180)

function destroyViewer() {
  try {
    viewer?.destroy()
  } catch {
    /* already gone */
  }
  viewer = null
}

async function start() {
  const scene = activeScene.value
  if (!showingScene.value || !scene) return
  state.value = 'loading'
  destroyViewer()
  try {
    const Viewer = await loadSphereViewer()
    await nextTick()
    if (!sphereEl.value || !showingScene.value) return
    viewer = new Viewer({
      container: sphereEl.value,
      panorama: mediaUrl(scene.imageUrl),
      caption: scene.title,
      defaultYaw: yawOf(scene),
      loadingTxt: '',
      navbar: ['zoom', 'move', 'caption', 'fullscreen'],
      // On the property page the wheel scrolls the page; on the full-screen page it zooms.
      mousewheelCtrlKey: !props.fill
    })
    viewer.addEventListener('ready', () => (state.value = 'ready'), { once: true })
    viewer.addEventListener('panorama-error', () => (state.value = 'failed'))
  } catch {
    state.value = 'failed'
  }
}

async function showScene(scene) {
  if (!viewer) return start()
  state.value = 'loading'
  try {
    await viewer.setPanorama(mediaUrl(scene.imageUrl), { caption: scene.title, position: { yaw: yawOf(scene), pitch: 0 } })
    state.value = 'ready'
  } catch {
    state.value = 'failed'
  }
}

watch(active, async (key, before) => {
  if (key === EXTERNAL) {
    destroyViewer()
    return
  }
  const scene = activeScene.value
  if (!scene) return
  if (before === EXTERNAL || !viewer) {
    await nextTick()
    start()
  } else showScene(scene)
})

// A new tour (the editor saved a change): start again from its first room.
watch(
  () => scenes.value.map((s) => `${s.id}:${s.imageUrl}`).join('|') + `|${embed.value}`,
  () => {
    if (!scenes.value.some((s) => s.id === active.value) && active.value !== EXTERNAL) {
      active.value = scenes.value[0]?.id ?? null
      if (!active.value) destroyViewer()
    }
  }
)

// Setting the first room starts the viewer through the watcher above.
onMounted(() => {
  active.value = scenes.value.find((s) => s.id === props.startAt)?.id ?? scenes.value[0]?.id ?? null
})
onBeforeUnmount(destroyViewer)

defineExpose({ active })
</script>
