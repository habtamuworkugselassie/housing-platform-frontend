<template>
  <AdminLayout>
    <!-- The record views are designed light; give them their own surface inside the admin theme. -->
    <div class="rounded-2xl bg-white p-4 text-gray-900 sm:p-6" data-testid="admin-frame">
      <component :is="view" :record-id="recordId" portal="admin" />
    </div>
  </AdminLayout>
</template>

<script setup>
import { computed, defineAsyncComponent } from 'vue'
import { useRoute } from 'vue-router'
import AdminLayout from '../components/AdminLayout.vue'

/**
 * A record opened by its own admin address (typed, bookmarked). Followed from an admin page the same
 * record opens in the pop-up; either way it is the portals' own record view
 * (features/portal/records), never the public page.
 */
const FRAMES = {
  property: defineAsyncComponent(() => import('@/features/portal/records/PropertyRecord.vue')),
  building: defineAsyncComponent(() => import('@/features/portal/records/BuildingRecord.vue')),
  listing: defineAsyncComponent(() => import('@/features/portal/records/ListingRecord.vue')),
  tender: defineAsyncComponent(() => import('@/features/portal/records/TenderRecord.vue')),
  organization: defineAsyncComponent(() => import('@/features/portal/records/OrganizationRecord.vue'))
}
const route = useRoute()
const view = computed(() => FRAMES[route.meta.frame] || FRAMES.property)
const recordId = computed(() => String(Object.values(route.params).find(Boolean) || ''))
</script>
