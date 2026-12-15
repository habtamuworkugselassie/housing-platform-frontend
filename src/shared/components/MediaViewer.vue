<template>
  <!-- Full-screen photos and videos, above everything on the page (the site header, sticky bars,
       the chat button and portal pop-ups; below the app's confirm dialogs): a dark, blurred
       backdrop, a plain close button top right that is always visible, round arrows at the sides
       and "3 / 12" at the bottom. A click on the backdrop closes it too. Esc closes, the arrow keys
       and a swipe move between items, and the page behind does not scroll while it is open. -->
  <Teleport to="body">
    <div
      v-if="open && items.length"
      ref="dialog"
      tabindex="-1"
      class="fixed inset-0 z-[120] bg-primary-950/90 text-white outline-none backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      :aria-label="title || 'Photos'"
      data-testid="media-viewer"
      @click.self="close"
      @touchstart.passive="touchStart"
      @touchend.passive="touchEnd"
    >
      <div class="absolute inset-0 flex items-center justify-center px-3 pb-20 pt-20 sm:px-20" @click.self="close">
        <video
          v-if="isVideo(current)"
          :key="current.url"
          :src="mediaUrl(current.url)"
          class="max-h-full max-w-full shadow-2xl"
          controls
          autoplay
          playsinline
          preload="metadata"
          data-testid="media-viewer-video"
        />
        <img v-else :key="current.url" :src="mediaUrl(current.url)" :alt="current.caption || title || `Photo ${index + 1}`" class="max-h-full max-w-full object-contain shadow-2xl" data-testid="media-viewer-image" />
      </div>

      <button
        type="button"
        aria-label="Close"
        data-testid="media-viewer-close"
        class="absolute right-2 top-[max(0.5rem,env(safe-area-inset-top))] flex h-12 w-12 items-center justify-center rounded-full text-white drop-shadow outline-none hover:text-white/70 focus-visible:ring-2 focus-visible:ring-white/60"
        @click="close"
      >
        <span class="material-icons !text-[36px] leading-none" aria-hidden="true">close</span>
      </button>

      <template v-if="items.length > 1">
        <button type="button" aria-label="Previous" data-testid="media-viewer-prev" class="absolute left-2 top-1/2 flex h-14 w-14 -translate-y-1/2 items-center justify-center rounded-full bg-primary-950/55 text-white ring-1 ring-white/20 backdrop-blur hover:bg-primary-900/70 sm:left-4" @click="go(-1)">
          <span class="material-icons !text-[32px] leading-none" aria-hidden="true">chevron_left</span>
        </button>
        <button type="button" aria-label="Next" data-testid="media-viewer-next" class="absolute right-2 top-1/2 flex h-14 w-14 -translate-y-1/2 items-center justify-center rounded-full bg-primary-950/55 text-white ring-1 ring-white/20 backdrop-blur hover:bg-primary-900/70 sm:right-4" @click="go(1)">
          <span class="material-icons !text-[32px] leading-none" aria-hidden="true">chevron_right</span>
        </button>
      </template>

      <div class="pointer-events-none absolute inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] flex flex-col items-center gap-2 px-4">
        <p v-if="current.caption" class="max-w-full truncate text-sm text-white/80">{{ current.caption }}</p>
        <span v-if="items.length > 1" class="rounded-full border border-white/25 bg-primary-900/60 px-5 py-1.5 text-sm font-semibold tabular-nums" data-testid="media-viewer-count">{{ index + 1 }} / {{ items.length }}</span>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { mediaUrl } from '@/shared/api/client'
import { isVideoUrl } from '@/shared/utils'

const props = defineProps({
  /** Whether the viewer is open (v-model:open). */
  open: { type: Boolean, default: false },
  /** [{ url, caption?, isVideo? }] — url as the API gives it (/api/v1/uploads/...). */
  items: { type: Array, default: () => [] },
  /** The item shown first (v-model:start). */
  start: { type: Number, default: 0 },
  /** What the photos are of, read out and shown when an item has no caption. */
  title: { type: String, default: '' }
})
const emit = defineEmits(['update:open', 'update:start'])

const index = ref(0)
const dialog = ref(null)
const current = computed(() => props.items[index.value] || props.items[0] || {})
const isVideo = (item) => Boolean(item?.isVideo) || isVideoUrl(item?.url)

function close() {
  emit('update:open', false)
}
function go(step) {
  const n = props.items.length
  if (n) index.value = (index.value + step + n) % n
}
watch(index, (i) => emit('update:start', i))

/** Taken before anything else on the page, so Esc inside a pop-up closes only the viewer. */
function onKey(e) {
  const action = { Escape: close, ArrowLeft: () => go(-1), ArrowRight: () => go(1) }[e.key]
  if (!action) return
  e.stopImmediatePropagation()
  action()
}

let x0 = null
function touchStart(e) {
  x0 = e.changedTouches?.[0]?.clientX ?? null
}
function touchEnd(e) {
  const x1 = e.changedTouches?.[0]?.clientX
  if (x0 == null || x1 == null) return
  if (Math.abs(x1 - x0) > 50) go(x1 < x0 ? 1 : -1)
  x0 = null
}

let overflow = ''
watch(
  () => props.open,
  async (isOpen) => {
    if (isOpen) {
      index.value = Math.min(Math.max(props.start, 0), Math.max(props.items.length - 1, 0))
      overflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      window.addEventListener('keydown', onKey, true)
      await nextTick()
      dialog.value?.focus?.()
    } else {
      document.body.style.overflow = overflow
      window.removeEventListener('keydown', onKey, true)
    }
  },
  { immediate: true }
)
onBeforeUnmount(() => {
  if (props.open) document.body.style.overflow = overflow
  window.removeEventListener('keydown', onKey, true)
})
</script>
