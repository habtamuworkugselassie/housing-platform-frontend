<template>
  <AdminLayout>
    <!-- The public page is designed light; give it its own surface inside the admin theme. -->
    <div class="overflow-hidden rounded-2xl bg-white text-gray-900" data-testid="admin-frame">
      <component :is="view" embedded />
    </div>
  </AdminLayout>
</template>

<script setup>
import { computed, defineAsyncComponent } from 'vue'
import { provideInPortal } from '@/shared/composables/useInPortal'
import { useRoute } from 'vue-router'
import AdminLayout from '../components/AdminLayout.vue'

/**
 * A property, building, listing, tender or company opened from the admin portal renders here,
 * under the admin menu, instead of sending the admin out to the public site. The route's
 * meta.frame names the view; the public route keeps serving visitors.
 */

// Views shown here are in a portal: they may offer the buttons that manage a record.
provideInPortal('admin')
const FRAMES = {
  property: defineAsyncComponent(() => import('@/features/property/views/PropertyDetailsView.vue')),
  building: defineAsyncComponent(() => import('@/features/property/views/BuildingDetailsView.vue')),
  listing: defineAsyncComponent(() => import('@/features/market/views/MarketListingDetailView.vue')),
  tender: defineAsyncComponent(() => import('@/features/market/views/TenderDetailView.vue')),
  organization: defineAsyncComponent(() => import('@/features/marketplace/views/OrganizationDetailView.vue'))
}
const route = useRoute()
const view = computed(() => FRAMES[route.meta.frame] || FRAMES.property)
</script>
