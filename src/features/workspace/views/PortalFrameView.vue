<template>
  <WorkspaceLayout :active="frame.active">
    <div class="rounded-2xl border border-gray-200 bg-white p-4 sm:p-6" data-testid="portal-frame">
      <component :is="frame.view" :record-id="recordId" portal="workspace" />
    </div>
  </WorkspaceLayout>
</template>

<script setup>
import { computed, defineAsyncComponent } from 'vue'
import { useRoute } from 'vue-router'
import WorkspaceLayout from '../components/WorkspaceLayout.vue'

/**
 * A record opened by its own in-portal address (typed, bookmarked). Followed from a portal page the
 * same record opens in the pop-up; either way it is the portals' own record view
 * (features/portal/records), never the public page.
 */
const FRAMES = {
  property: { active: 'propertiesHome', view: defineAsyncComponent(() => import('@/features/portal/records/PropertyRecord.vue')) },
  listing: { active: 'listings', view: defineAsyncComponent(() => import('@/features/portal/records/ListingRecord.vue')) },
  tender: { active: 'bids', view: defineAsyncComponent(() => import('@/features/portal/records/TenderRecord.vue')) },
  organization: { active: 'home', view: defineAsyncComponent(() => import('@/features/portal/records/OrganizationRecord.vue')) },
  building: { active: 'buildings', view: defineAsyncComponent(() => import('@/features/portal/records/BuildingRecord.vue')) }
}
const route = useRoute()
const frame = computed(() => FRAMES[route.meta.frame] || FRAMES.listing)
const recordId = computed(() => String(Object.values(route.params).find(Boolean) || ''))
</script>
