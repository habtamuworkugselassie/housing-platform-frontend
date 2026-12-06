<template>
  <transition name="tray">
    <div v-if="tray.count.value" class="fixed inset-x-0 bottom-0 z-40 border-t border-primary-200 bg-white/95 shadow-[0_-8px_30px_rgba(0,0,0,0.08)] backdrop-blur" data-testid="compare-tray">
      <div class="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div class="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto">
          <div v-for="id in tray.state.ids" :key="id" class="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-gray-200 bg-gray-100" :title="tray.state.items[id]?.title">
            <img v-if="tray.state.items[id]?.images?.[0]" :src="mediaUrl(tray.state.items[id].images[0].imageUrl)" :alt="tray.state.items[id]?.title" class="h-full w-full object-cover" />
            <span v-else class="material-icons flex h-full w-full items-center justify-center text-gray-400" aria-hidden="true">inventory_2</span>
            <button type="button" class="absolute -right-0 -top-0 flex h-4 w-4 items-center justify-center rounded-bl bg-gray-900/70 text-[10px] text-white" :aria-label="$t('common.remove')" @click="remove(id)">✕</button>
          </div>
          <p class="ms-2 hidden text-sm text-gray-600 sm:block">{{ $t('market.compareCount', { n: tray.count.value, max: 4 }) }}</p>
        </div>
        <button type="button" class="rounded-full border border-gray-300 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50" @click="tray.clear()">{{ $t('market.compareClear') }}</button>
        <router-link :to="comparePath" class="rounded-full bg-primary-600 px-4 py-2 text-sm font-bold text-white hover:bg-primary-700" :class="{ 'pointer-events-none opacity-50': tray.count.value < 2 }" data-testid="compare-go">
          {{ $t('market.compareNow') }}
        </router-link>
      </div>
    </div>
  </transition>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { mediaUrl } from '@/shared/api/client'
import { useCompareTray } from '../composables/useCompareTray'

const tray = useCompareTray()
const { locale } = useI18n()
const comparePath = computed(() => `${locale.value === 'am' ? '/am' : ''}/marketplace/compare?ids=${tray.state.ids.join(',')}`)
function remove(id) {
  const item = tray.state.items[id]
  if (item) tray.toggle(item)
  else {
    tray.state.ids = tray.state.ids.filter((x) => x !== id)
  }
}
</script>

<style scoped>
.tray-enter-active, .tray-leave-active { transition: transform 0.2s ease, opacity 0.2s ease; }
.tray-enter-from, .tray-leave-to { transform: translateY(100%); opacity: 0; }
</style>
