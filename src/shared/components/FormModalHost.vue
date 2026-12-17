<template>
  <!-- The page the form belongs to stays on screen; the form opens over it. -->
  <component :is="host.behind" :key="refresh" />
  <div v-if="open" class="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-black/50 p-2 sm:p-6" data-testid="form-modal" @mousedown.self="close">
    <div class="relative my-2 w-full rounded-2xl bg-violet-50 shadow-2xl sm:my-6" :class="host.wide ? 'max-w-5xl' : 'max-w-4xl'" role="dialog" aria-modal="true">
      <button type="button" class="absolute end-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white text-gray-600 shadow hover:bg-gray-100" :aria-label="$t('common.close')" data-testid="form-modal-close" @click="close">
        <span class="material-icons text-xl" aria-hidden="true">close</span>
      </button>
      <component :is="host.form" modal @close="close" />
    </div>
  </div>
</template>

<script setup>
import { computed, defineAsyncComponent, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

/**
 * Create and update forms open as a pop-up over the list they belong to, not as a page of their
 * own. The list route and its form routes all render this host (so the list stays mounted while
 * the form is open); the route's meta.formHost names the pair and meta.formOpen shows the form.
 * The form keeps its own address, so a link to it, a refresh and the back button all still work.
 */
const lazy = (loader) => defineAsyncComponent(loader)
const listingForm = lazy(() => import('@/features/market/views/SellerListingFormView.vue'))
const HOSTS = {
  sellerListings: { behind: lazy(() => import('@/features/market/views/SellerListingsView.vue')), form: listingForm, back: '/workspace/marketplace/listings' },
  adminMarket: { behind: lazy(() => import('@/features/admin/views/AdminMarketView.vue')), form: listingForm, back: '/admin/marketplace' },
  developerTenders: { behind: lazy(() => import('@/features/market/views/DeveloperTendersView.vue')), form: lazy(() => import('@/features/market/views/DeveloperTenderFormView.vue')), back: '/workspace/my-tenders' },
  bids: { behind: lazy(() => import('@/features/market/views/BidderConsoleView.vue')), form: lazy(() => import('@/features/market/views/BidFormView.vue')), back: '/workspace/bids', wide: true },
  agents: { behind: lazy(() => import('@/features/dashboard/views/PropertiesHomeView.vue')), form: lazy(() => import('@/features/identity/views/CreateAgentView.vue')), back: '/workspace/properties' }
}

const route = useRoute()
const router = useRouter()
const host = computed(() => HOSTS[route.meta.formHost] || HOSTS.sellerListings)
const open = computed(() => route.meta.formOpen === true)
/** Bumped when the form closes, so the list behind shows what was just saved. */
const refresh = ref(0)

function close() {
  // Back to where the form was opened from; a form opened by its own address goes to its list.
  if (window.history.state?.back) router.back()
  else router.push(host.value.back)
}
watch(open, (now, before) => {
  if (before && !now) refresh.value++
})

const onKey = (e) => {
  if (e.key === 'Escape' && open.value) close()
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>
