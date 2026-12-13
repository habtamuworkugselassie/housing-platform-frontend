<template>
  <!-- What a "View" button inside the admin portal or the workspace opens; see router/portalDetail.js. -->
  <PopUp v-if="current" size="full" :close-label="$t('common.close')" testid="portal-detail-popup" @close="close">
    <button v-if="portalDetail.stack.length > 1" type="button" class="mb-2 text-sm font-semibold text-primary-700 hover:underline" data-testid="portal-detail-back" @click="backPortalDetail">
      ← {{ $t('common.back') }}
    </button>
    <div class="portal-detail overflow-hidden rounded-xl bg-white text-gray-900">
      <component :is="view" :key="route.fullPath" embedded />
    </div>
  </PopUp>
</template>

<script setup>
import { computed, defineAsyncComponent, provide, reactive, watch } from 'vue'
import { routeLocationKey, routerKey, useRouter } from 'vue-router'
import PopUp from './PopUp.vue'
import { backPortalDetail, closePortalDetail, portalDetail } from '@/router/portalDetail'

const VIEWS = {
  property: defineAsyncComponent(() => import('@/features/property/views/PropertyDetailsView.vue')),
  building: defineAsyncComponent(() => import('@/features/property/views/BuildingDetailsView.vue')),
  listing: defineAsyncComponent(() => import('@/features/market/views/MarketListingDetailView.vue')),
  tender: defineAsyncComponent(() => import('@/features/market/views/TenderDetailView.vue')),
  organization: defineAsyncComponent(() => import('@/features/marketplace/views/OrganizationDetailView.vue'))
}

const router = useRouter()
const current = computed(() => portalDetail.stack[portalDetail.stack.length - 1] || null)
const view = computed(() => (current.value ? VIEWS[current.value.frame] : null))

/**
 * The detail views read what to show from the route (route.params.id, route.path for share
 * links). Inside the pop-up the address bar still belongs to the page behind, so the views are
 * handed the public page's own route instead: they load the right record and share its public
 * address, without knowing they are in a pop-up.
 */
const route = reactive({ name: undefined, path: '', fullPath: '', params: {}, query: {}, hash: '', meta: {}, matched: [], redirectedFrom: undefined })
let titleBehind = null
watch(
  current,
  (now, before) => {
    if (typeof document !== 'undefined') {
      if (now && !before) titleBehind = document.title
      if (!now && before && titleBehind !== null) document.title = titleBehind
    }
    if (!now) return
    const resolved = router.resolve({ name: now.name, params: now.params, query: now.query })
    Object.assign(route, {
      name: resolved.name,
      path: resolved.path,
      fullPath: resolved.fullPath,
      params: resolved.params,
      query: resolved.query,
      hash: resolved.hash,
      meta: resolved.meta,
      matched: resolved.matched
    })
  },
  { immediate: true }
)

// "Back" inside a view steps back within the pop-up rather than moving the page behind.
const inPopUp = Object.create(router)
inPopUp.back = () => backPortalDetail()
inPopUp.go = (n) => (n < 0 ? backPortalDetail() : router.go(n))

provide(routeLocationKey, route)
provide(routerKey, inPopUp)

function close() {
  closePortalDetail()
}
</script>

<style scoped>
/* The public trail (Home / Properties / ...) leads out to the public site; not from a pop-up. */
.portal-detail :deep([data-breadcrumbs]) {
  display: none;
}
</style>
