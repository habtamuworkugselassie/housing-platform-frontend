<template>
  <!-- Full-screen photos and videos, above everything on the page (the site header, sticky bars,
       the chat button and portal pop-ups; below the app's confirm dialogs), with a close button
       that is always visible. Esc closes, the arrow keys
       and a swipe move between items, and the page behind does not scroll while it is open. -->
  <Teleport to="body">
    <div
      v-if="open && items.length"
      class="fixed inset-0 z-[120] flex flex-col bg-violet-950 text-white"
      role="dialog"
      aria-modal="true"
      :aria-label="title || 'Photos'"
      data-testid="media-viewer"
      @touchstart.passive="touchStart"
      @touchend.passive="touchEnd"
    >
      <div class="flex shrink-0 items-center gap-3 px-4 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <p class="min-w-0 flex-1 truncate text-sm font-semibold">
          <span v-if="items.length > 1" class="me-2 text-white/70">{{ index + 1 }} / {{ items.length }}</span>{{ current.caption || title }}
        </p>
        <button
          ref="closeButton"
          type="button"
          aria-label="Close"
          data-testid="media-viewer-close"
          class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-black/60 text-white ring-1 ring-white/30 hover:bg-black/80"
          @click="close"
        >
          <span class="material-icons !text-[26px] leading-none" aria-hidden="true">close</span>
        </button>
      </div>

      <div class="relative flex min-h-0 flex-1 items-center justify-center px-2 sm:px-14" @click.self="close">
        <video
          v-if="isVideo(current)"
          :key="current.url"
          :src="mediaUrl(current.url)"
          class="max-h-full max-w-full"
          controls
          autoplay
          playsinline
          preload="metadata"
          data-testid="media-viewer-video"
        />
        <img v-else :key="current.url" :src="mediaUrl(current.url)" :alt="current.caption || title || `Photo ${index + 1}`" class="max-h-full max-w-full object-contain" data-testid="media-viewer-image" />

        <template v-if="items.length > 1">
          <button type="button" aria-label="Previous" data-testid="media-viewer-prev" class="absolute start-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white ring-1 ring-white/20 hover:bg-black/70" @click="go(-1)">
            <span class="material-icons !text-[28px] leading-none" aria-hidden="true">chevron_left</span>
          </button>
          <button type="button" aria-label="Next" data-testid="media-viewer-next" class="absolute end-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white ring-1 ring-white/20 hover:bg-black/70" @click="go(1)">
            <span class="material-icons !text-[28px] leading-none" aria-hidden="true">chevron_right</span>
          </button>
        </template>
      </div>

      <div v-if="items.length > 1" class="shrink-0 overflow-x-auto px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
        <div class="mx-auto flex w-max gap-2">
          <button
            v-for="(item, i) in items"
            :key="item.url + i"
            type="button"
            :aria-label="`Photo ${i + 1}`"
            :class="['relative h-14 w-20 shrink-0 overflow-hidden rounded-lg ring-2 transition', i === index ? 'ring-white' : 'ring-transparent opacity-60 hover:opacity-90']"
            @click="index = i"
          >
            <span v-if="isVideo(item)" class="flex h-full w-full items-center justify-center bg-black/60"><span class="material-icons" aria-hidden="true">play_circle</span></span>
            <img v-else :src="thumbUrl(item.url, 320)" alt="" class="h-full w-full object-cover" loading="lazy" />
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { mediaUrl, thumbUrl } from '@/shared/api/client'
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
const closeButton = ref(null)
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
      closeButton.value?.focus?.()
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
