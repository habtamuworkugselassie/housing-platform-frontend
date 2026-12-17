<template>
  <!-- What a "View" button inside the admin portal or the workspace opens; see router/portalDetail.js. -->
  <PopUp v-if="current" :size="isRecord || browseStart ? 'xl' : 'full'" :close-label="$t('common.close')" testid="portal-detail-popup" @close="close">
    <button v-if="portalDetail.stack.length > 1" type="button" class="mb-2 text-sm font-semibold text-primary-700 hover:underline" data-testid="portal-detail-back" @click="backPortalDetail">
      ← {{ $t('common.back') }}
    </button>
    <div class="portal-detail overflow-hidden rounded-xl bg-white text-gray-900" @click="onLinkClick">
      <component :is="view" v-if="isRecord" :key="route.path" :record-id="recordId" :portal="current.portal" />
      <component :is="view" v-else-if="browseStart" :key="browseStart" :start="browseStart" />
      <component :is="view" v-else :key="route.path" embedded :modal="isForm || undefined" />
    </div>
  </PopUp>
</template>

<script setup>
import { computed, defineAsyncComponent, provide, reactive, watch } from 'vue'
import { routeLocationKey, routerKey, useRouter } from 'vue-router'
import PopUp from './PopUp.vue'
import { backPortalDetail, closePortalDetail, detailFor, finishPortalForm, FORM_FRAMES, portalDetail, replacePortalDetail } from '@/router/portalDetail'
import { portalOf } from '@/router/portalLinks'
import { useAuthStore } from '@/features/auth'


const VIEWS = {
  // Records: the portals' own views (features/portal/records), never the public pages.
  property: defineAsyncComponent(() => import('@/features/portal/records/PropertyRecord.vue')),
  building: defineAsyncComponent(() => import('@/features/portal/records/BuildingRecord.vue')),
  listing: defineAsyncComponent(() => import('@/features/portal/records/ListingRecord.vue')),
  tender: defineAsyncComponent(() => import('@/features/portal/records/TenderRecord.vue')),
  organization: defineAsyncComponent(() => import('@/features/portal/records/OrganizationRecord.vue')),
  // Browsing what is on offer: the portals' own list, whose rows open the record views above.
  browse: defineAsyncComponent(() => import('@/features/portal/records/BrowseRecords.vue')),
  reservationStatus: defineAsyncComponent(() => import('@/features/reservation/views/ReservationStatusView.vue')),
  reservePackage: defineAsyncComponent(() => import('@/features/reservation/views/ReservePackageView.vue')),
  submitProperty: defineAsyncComponent(() => import('@/features/property/views/SubmitPropertyView.vue')),
  registerCompany: defineAsyncComponent(() => import('@/features/identity/views/RegisterCompanyView.vue')),
  registerAgent: defineAsyncComponent(() => import('@/features/identity/views/RegisterAgentView.vue')),
  productOrder: defineAsyncComponent(() => import('@/features/market/views/ProductOrderCreateView.vue')),
  purchaseOrder: defineAsyncComponent(() => import('@/features/purchase/views/PurchaseOrderCreateView.vue'))
}

const router = useRouter()
const auth = useAuthStore()
const current = computed(() => portalDetail.stack[portalDetail.stack.length - 1] || null)
/** Which list a browse frame starts on. */
const BROWSE = { browseProperties: 'properties', browseMarket: 'products', browseProducts: 'products', browseServices: 'services', browseTenders: 'tenders' }
const browseStart = computed(() => (current.value ? BROWSE[current.value.frame] || '' : ''))
const view = computed(() => (current.value ? (browseStart.value ? VIEWS.browse : VIEWS[current.value.frame]) : null))
const RECORDS = new Set(['property', 'building', 'listing', 'tender', 'organization'])
const isRecord = computed(() => !!current.value && RECORDS.has(current.value.frame))
/** The record's own key in its address: an id, a slug or a reference. */
const recordId = computed(() => {
  const p = current.value?.params || {}
  // A company's address carries its category and its name: the name is the key.
  return String(p.slug || p.id || Object.values(p).find(Boolean) || '')
})
/** Forms drop the portal chrome they wear as a page (prop `modal`, as FormModalHost passes it). */
const isForm = computed(() => !!current.value && FORM_FRAMES.has(current.value.frame))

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
// Where a view inside the pop-up sends the person next:
//  - another detail or form: the router's guard opens it in this pop-up;
//  - a page of the portal (the order just placed, the dashboard): the portal goes there;
//  - a page of the public site (a form that says "back to the listings" when it is done): the
//    pop-up closes instead, and the portal page behind is shown with what was just saved.
function follow(to, how) {
  // "Change my query" (a filter on a list) means the view's own address, not the page behind.
  const own = to && typeof to === 'object' && !('path' in to) && !('name' in to)
  const target = router.resolve(own ? { name: route.name, params: route.params, ...to } : to)
  const detail = detailFor(target, router.currentRoute.value, auth)
  if (detail && (how === 'replace' || own)) {
    replacePortalDetail(detail)
    return Promise.resolve()
  }
  if (detail || portalOf(target)) return router[how](target.fullPath)
  finishPortalForm()
  return Promise.resolve()
}
inPopUp.push = (to) => follow(to, 'push')
inPopUp.replace = (to) => follow(to, 'replace')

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
