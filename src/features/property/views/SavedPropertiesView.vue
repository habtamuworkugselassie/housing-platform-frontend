<script setup>
/**
 * The properties this visitor saved (the heart on a card or a listing). The list lives in the
 * browser and needs no account; a signed-in account also keeps it on the server so it follows the
 * person (see shared/favorites.js). Each saved id is read as a public property, the same way the
 * mobile app's saved screen does.
 */
import { computed, onMounted, reactive, ref, watch } from 'vue'
import api from '@/shared/api/client'
import { savedIds } from '@/shared/favorites'
import { ListingCard } from '@/shared/components'

const loaded = reactive({})
const tried = reactive({})
const loading = ref(false)

const items = computed(() =>
  savedIds.value
    .map((id) => loaded[id])
    .filter(Boolean)
    .map((p) => ({ ...p, propertyType: p.type, type: 'property' }))
)

const stillLoading = computed(() => loading.value || savedIds.value.some((id) => !tried[id]))

async function load() {
  const missing = savedIds.value.filter((id) => !tried[id])
  if (!missing.length) return
  loading.value = true
  await Promise.all(
    missing.map(async (id) => {
      try {
        const { data } = await api.get(`/properties/${id}`)
        if (data && data.id != null) loaded[id] = data
      } catch {
        // A property that was removed or made private is simply dropped from the saved view.
      } finally {
        tried[id] = true
      }
    })
  )
  loading.value = false
}

onMounted(load)
watch(savedIds, load, { deep: true })
</script>

<template>
  <div class="min-h-screen bg-violet-50 pb-16">
    <div class="mx-auto max-w-6xl px-4 py-8 sm:py-10">
      <h1 class="text-2xl font-extrabold tracking-tight text-gray-900 sm:text-3xl">Saved properties</h1>
      <p class="mt-1 text-sm text-gray-500">Saved on this device. Sign in to keep them across your devices.</p>

      <!-- Loading first paint -->
      <div v-if="stillLoading && !items.length" class="mt-10 flex justify-center">
        <div class="h-8 w-8 animate-spin rounded-full border-2 border-primary-200 border-t-primary-600"></div>
      </div>

      <!-- Empty -->
      <div v-else-if="!items.length" class="mt-10 rounded-2xl border border-gray-200 bg-white p-10 text-center">
        <span class="material-icons !text-5xl text-gray-300" aria-hidden="true">favorite_border</span>
        <p class="mt-3 text-base font-semibold text-gray-700">You haven't saved any properties yet.</p>
        <p class="mt-1 text-sm text-gray-500">Tap the heart on a property to keep it here.</p>
        <router-link
          to="/marketplace/properties"
          class="mt-5 inline-flex items-center rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-700"
        >
          Browse properties
        </router-link>
      </div>

      <!-- Grid -->
      <div v-else class="mt-6 grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
        <ListingCard v-for="item in items" :key="item.id" :item="item" />
      </div>
    </div>
  </div>
</template>
