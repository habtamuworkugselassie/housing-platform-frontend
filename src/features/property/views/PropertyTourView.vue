<template>
  <div class="on-dark fixed inset-0 flex flex-col bg-primary-950 text-white" data-testid="property-tour-page">
    <header class="flex shrink-0 items-center gap-3 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6">
      <router-link
        :to="propertyPath"
        class="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/20"
        data-testid="tour-back"
      >
        <span class="material-icons !text-[18px] leading-none" aria-hidden="true">arrow_back</span>
        <span class="hidden sm:inline">Back to the property</span>
        <span class="sm:hidden">Back</span>
      </router-link>
      <div class="min-w-0">
        <p class="text-[11px] font-bold uppercase tracking-[0.12em] text-gold-300">360° virtual tour</p>
        <h1 v-if="property" class="truncate text-sm font-semibold sm:text-base">{{ property.title }}</h1>
      </div>
    </header>

    <div class="min-h-0 flex-1 bg-primary-950 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div v-if="loading" class="flex h-full items-center justify-center">
        <span class="inline-block h-10 w-10 animate-spin rounded-full border-2 border-white/30 border-t-gold-400" aria-hidden="true"></span>
      </div>
      <div v-else-if="!hasTour" class="flex h-full flex-col items-center justify-center gap-4 px-6 text-center" data-testid="tour-missing">
        <span class="material-icons !text-[48px] leading-none text-white/40" aria-hidden="true">360</span>
        <p class="text-base text-white/80">This property has no virtual tour yet.</p>
        <router-link :to="propertyPath" class="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-primary-900 hover:bg-primary-50">See the property</router-link>
      </div>
      <VirtualTourViewer v-else :tour="tour" fill />
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import api from '@/shared/api/client'
import { useDynamicSeo } from '@/shared/composables/useDynamicSeo'
import { tourApi } from '../api/tour.api'
import { tourHasContent } from '../tour/tourHosts'
import VirtualTourViewer from '../components/VirtualTourViewer.vue'

/**
 * A property's 360° tour alone, full screen: for sharing, and for the mobile app, which opens it
 * in its in-app browser. A public page like the property page: the same for every visitor.
 */
const route = useRoute()
const property = ref(null)
const tour = ref(null)
const loading = ref(true)
const seo = ref({})
useDynamicSeo(seo)

const propertyPath = computed(() => `/properties/${route.params.id}`)
const hasTour = computed(() => tourHasContent(tour.value))

async function load() {
  loading.value = true
  const id = route.params.id
  const [p, t] = await Promise.allSettled([api.get(`/properties/${id}`), tourApi.get(id)])
  property.value = p.status === 'fulfilled' ? p.value.data : null
  tour.value = t.status === 'fulfilled' ? t.value : null
  if (property.value) {
    seo.value = {
      title: `360° tour: ${property.value.title} | Ethio Build Connect`,
      description: property.value.description || property.value.title,
      imageUrl: property.value.images?.[0]?.imageUrl,
      pagePath: `/properties/${id}/tour`
    }
  }
  loading.value = false
}
watch(() => route.params.id, load, { immediate: true })
</script>
