<template>
  <!-- A closeable pop-up for viewing details, editing and confirming. Anything of that kind opens here
       rather than in the page flow, where it lands off screen under a long list on a phone. -->
  <!-- max-h-full on the panel, not a vh height: on a phone "vh" counts the area under the browser's
       bars, which pushed the top and the close button of a tall pop-up off screen. -->
  <div class="fixed inset-0 flex items-center justify-center bg-black/60 p-3 sm:p-4" :class="top ? 'z-[130]' : 'z-[100]'" data-testid="popup-overlay" @click.self="close">
    <div
      ref="panel"
      class="relative max-h-full w-full overflow-y-auto rounded-2xl p-4 shadow-2xl sm:p-5"
      :class="[sizeClass, tone === 'admin' ? 'border border-admin-line/20 bg-admin-surface text-admin-fg' : 'border border-gray-200 bg-white text-gray-900']"
      role="dialog"
      aria-modal="true"
      :aria-label="title || undefined"
      tabindex="-1"
      :data-testid="testid"
      @keydown.esc.stop="close"
    >
      <div class="mb-3 flex items-start justify-between gap-3">
        <h2 v-if="title" class="min-w-0 break-words text-lg font-bold" :class="tone === 'admin' ? 'text-admin-fg' : 'text-gray-900'">{{ title }}</h2>
        <span v-else />
        <button
          type="button"
          class="-mr-1 -mt-1 shrink-0 rounded-full p-2 text-xl leading-none"
          :class="tone === 'admin' ? 'text-admin-subtle hover:bg-admin-line/10' : 'text-gray-500 hover:bg-gray-100'"
          :aria-label="closeLabel"
          data-testid="popup-close"
          @click="close"
        >×</button>
      </div>
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    title?: string
    /** admin: the admin portal's colours; plain: white, for the public site and the workspace. */
    tone?: 'admin' | 'plain'
    size?: 'sm' | 'md' | 'lg' | 'xl' | 'full'
    closeLabel?: string
    /** False while something is being saved, so a stray tap cannot drop it half way. */
    closeable?: boolean
    testid?: string
    /** Above every other pop-up: a question asked from inside one. */
    top?: boolean
  }>(),
  { tone: 'plain', size: 'md', closeLabel: 'Close', closeable: true, testid: 'popup' }
)
const emit = defineEmits<{ close: [] }>()

const panel = ref<HTMLElement | null>(null)
const sizeClass = computed(() => ({ sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl', full: 'max-w-6xl' })[props.size])

function close() {
  if (props.closeable) emit('close')
}
function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') close()
}

let previousOverflow = ''
onMounted(() => {
  // The page behind must not scroll under the pop-up.
  previousOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  document.addEventListener('keydown', onKey)
  panel.value?.focus()
})
onBeforeUnmount(() => {
  document.body.style.overflow = previousOverflow
  document.removeEventListener('keydown', onKey)
})
</script>
