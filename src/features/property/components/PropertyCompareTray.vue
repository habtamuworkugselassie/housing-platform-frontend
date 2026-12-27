<template>
  <transition name="tray">
    <div
      v-if="tray.count.value"
      class="fixed inset-x-0 bottom-0 z-40 border-t border-primary-200 bg-white/95 shadow-[0_-8px_30px_rgba(0,0,0,0.08)] backdrop-blur"
      data-testid="property-compare-tray"
    >
      <div class="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div class="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto">
          <div
            v-for="id in tray.state.ids"
            :key="id"
            class="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-gray-200 bg-gray-100"
            :title="tray.state.items[id]?.title || tray.state.items[id]?.name"
          >
            <img
              v-if="thumb(tray.state.items[id])"
              :src="thumb(tray.state.items[id])"
              :alt="tray.state.items[id]?.title || tray.state.items[id]?.name"
              class="h-full w-full object-cover"
            />
            <span v-else class="material-icons flex h-full w-full items-center justify-center text-gray-400" aria-hidden="true">home</span>
            <button
              type="button"
              class="absolute right-0 top-0 flex h-4 w-4 items-center justify-center rounded-bl bg-gray-900/70 text-[10px] text-white"
              :aria-label="'Remove'"
              @click="remove(id)"
            >✕</button>
          </div>
          <p class="ms-2 hidden text-sm text-gray-600 sm:block">{{ tray.count.value }} / {{ tray.MAX }}</p>
        </div>
        <button type="button" class="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-semibold text-gray-700 hover:bg-gray-50" @click="tray.clear()">
          Clear
        </button>
        <router-link
          :to="comparePath"
          class="rounded-lg bg-primary-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-primary-700"
          :class="{ 'pointer-events-none opacity-50': tray.count.value < 2 }"
          data-testid="property-compare-go"
        >
          Compare
        </router-link>
      </div>
    </div>
  </transition>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { thumbUrl } from '@/shared/api/client'
import { usePropertyCompare } from '../composables/usePropertyCompare'

const tray = usePropertyCompare()
const { locale } = useI18n()
const comparePath = computed(
  () => `${locale.value === 'am' ? '/am' : ''}/marketplace/properties/compare?ids=${tray.state.ids.join(',')}`
)

function thumb(item) {
  const url = item?.images?.[0]?.imageUrl || item?.imageUrls?.[0]
  return url ? thumbUrl(url, 320) : ''
}
function remove(id) {
  const item = tray.state.items[id]
  if (item) tray.toggle(item)
  else {
    tray.state.ids = tray.state.ids.filter((x) => x !== id)
  }
}
</script>

<style scoped>
.tray-enter-active,
.tray-leave-active {
  transition: transform 0.2s ease, opacity 0.2s ease;
}
.tray-enter-from,
.tray-leave-to {
  transform: translateY(100%);
  opacity: 0;
}
</style>
