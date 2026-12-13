<template>
  <!-- What a "View" button inside the admin portal or the workspace opens; see router/portalDetail.js. -->
  <PopUp v-if="current" size="full" :close-label="$t('common.close')" testid="portal-detail-popup" @close="close">
    <button v-if="portalDetail.stack.length > 1" type="button" class="mb-2 text-sm font-semibold text-primary-700 hover:underline" data-testid="portal-detail-back" @click="backPortalDetail">
      ← {{ $t('common.back') }}
    </button>
    <div class="portal-detail overflow-hidden rounded-xl bg-white text-gray-900" @click="onLinkClick">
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
  organization: defineAsyncComponent(() => import('@/features/marketplace/views/OrganizationDetailView.vue')),
  reserve: defineAsyncComponent(() => import('@/features/reservation/views/ReservePackageView.vue')),
  reservationStatus: defineAsyncComponent(() => import('@/features/reservation/views/ReservationStatusView.vue')),
  registerVisitor: defineAsyncComponent(() => import('@/features/visitor/views/VisitorRegisterView.vue'))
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
// A form that sends the person "home" when it is done has finished: the pop-up closes and the
// portal page behind is where they are. Anything else goes through the router as usual, which
// opens another detail in this pop-up or, for a portal page, navigates to it.
const isHome = (to) => {
  const path = router.resolve(to).path.replace(/^\/am(?=\/|$)/, '') || '/'
  return path === '/'
}
inPopUp.push = (to) => (isHome(to) ? Promise.resolve(closePortalDetail()) : router.push(to))
inPopUp.replace = (to) => (isHome(to) ? Promise.resolve(closePortalDetail()) : router.replace(to))

/**
 * Plain links inside the views (<a href="/reserve/EBC-1">) would reload the browser onto the public
 * site. Links to pages of the app are followed through the router instead; files, other sites and
 * links that ask for a new tab are left alone.
 */
function onLinkClick(event) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return
  const a = event.target instanceof Element ? event.target.closest('a[href]') : null
  if (!a || a.target === '_blank' || a.hasAttribute('download')) return
  const url = new URL(a.getAttribute('href'), window.location.href)
  if (url.origin !== window.location.origin || url.pathname.startsWith('/api/')) return
  event.preventDefault()
  inPopUp.push(url.pathname + url.search + url.hash)
}

provide(routeLocationKey, route)
provide(routerKey, inPopUp)

function close() {
  closePortalDetail()
}
</script>

<style scoped>
/* The public trail (Home / Properties / ...), and the logo and language switch a public form
   carries at its top, belong to the public site; not to a pop-up. */
.portal-detail :deep([data-breadcrumbs]),
.portal-detail :deep([data-page-chrome]) {
  display: none;
}
</style>
