<template>
  <WorkspaceLayout :active="active">
    <component :is="view" v-bind="viewProps" />
  </WorkspaceLayout>
</template>

<script setup>
import { computed, defineAsyncComponent } from 'vue'
import { provideInPortal } from '@/shared/composables/useInPortal'
import { useRoute } from 'vue-router'
import WorkspaceLayout from '../components/WorkspaceLayout.vue'

/**
 * Detail pages opened from inside the portal (a property, a listing, a tender) render here,
 * under the portal chrome, instead of jumping out to the public site. The route's meta.frame
 * names the view; the public route keeps serving visitors.
 */

// Views shown here are in a portal: they may offer the buttons that manage a record.
provideInPortal('workspace')
const FRAMES = {
  property: { active: 'propertiesHome', view: defineAsyncComponent(() => import('@/features/property/views/PropertyDetailsView.vue')) },
  listing: { active: 'listings', view: defineAsyncComponent(() => import('@/features/market/views/MarketListingDetailView.vue')) },
  tender: { active: 'bids', view: defineAsyncComponent(() => import('@/features/market/views/TenderDetailView.vue')) },
  organization: { active: 'home', view: defineAsyncComponent(() => import('@/features/marketplace/views/OrganizationDetailView.vue')) },
  building: { active: 'buildings', view: defineAsyncComponent(() => import('@/features/property/views/BuildingDetailsView.vue')) }
}
const route = useRoute()
const frame = computed(() => FRAMES[route.meta.frame] || FRAMES.listing)
const active = computed(() => frame.value.active)
const view = computed(() => frame.value.view)
const viewProps = computed(() => ({ embedded: true }))
</script>
