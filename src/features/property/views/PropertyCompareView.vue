<script setup>
/**
 * Side-by-side comparison of up to four properties the visitor picked (the compare toggle on a
 * card). The ids come in the address so the comparison can be shared or reloaded; each is read as a
 * public property. Client-side, like the saved list and the market's compare — no account needed.
 */
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import api from '@/shared/api/client'
import { formatPrice, formatAddress, getVerificationLevel } from '@/shared/utils'
import { propertyTypeLabel } from '../propertyTypes'
import { recordStatusLabel } from '@/shared/publicLabels'
import { usePropertyCompare } from '../composables/usePropertyCompare'
import { propertyPath } from '@/shared/publicPaths'
import { VerifiedBadge } from '@/shared/components'
import { thumbUrl } from '@/shared/api/client'

const route = useRoute()
const compare = usePropertyCompare()
const loaded = reactive({})
const tried = reactive({})
const loading = ref(false)

const ids = computed(() => {
  const fromUrl = String(route.query.ids || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  return fromUrl.length ? fromUrl : compare.state.ids
})

const columns = computed(() => ids.value.map((id) => loaded[id]).filter(Boolean))

async function load() {
  const missing = ids.value.filter((id) => !tried[id])
  if (!missing.length) return
  loading.value = true
  await Promise.all(
    missing.map(async (id) => {
      try {
        const { data } = await api.get(`/properties/${id}`)
        if (data && data.id != null) loaded[id] = data
      } catch {
        /* a property that is gone or private drops out of the comparison */
      } finally {
        tried[id] = true
      }
    })
  )
  loading.value = false
}

function thumb(p) {
  const url = p?.images?.[0]?.imageUrl || p?.imageUrls?.[0]
  return url ? thumbUrl(url, 640) : ''
}
function priceOf(p) {
  if (p.priceETB > 1) return formatPrice(p.priceETB, 'ETB') + (p.category === 'FOR_RENTAL' ? ' /mo' : '')
  return ''
}
function area(p) {
  return p.area ? `${p.area} m²` : ''
}
function yesNo(v) {
  return v ? 'Yes' : 'No'
}
function remove(id) {
  const p = loaded[id] || compare.state.items[id]
  if (p) compare.toggle({ ...p, id })
  else compare.state.ids = compare.state.ids.filter((x) => x !== id)
}

onMounted(load)
watch(ids, load)
</script>

<template>
  <div class="min-h-screen bg-violet-50 pb-16">
    <div class="mx-auto max-w-7xl px-3 py-6 sm:px-4 sm:py-8 lg:px-8">
      <h1 class="text-2xl font-extrabold tracking-tight text-gray-900 sm:text-3xl">Compare properties</h1>

      <div v-if="loading && !columns.length" class="mt-10 flex justify-center">
        <div class="h-8 w-8 animate-spin rounded-full border-2 border-primary-200 border-t-primary-600"></div>
      </div>

      <div v-else-if="!columns.length" class="mt-10 rounded-2xl border border-gray-200 bg-white p-10 text-center">
        <span class="material-icons !text-5xl text-gray-300" aria-hidden="true">compare_arrows</span>
        <p class="mt-3 text-base font-semibold text-gray-700">Nothing to compare yet.</p>
        <p class="mt-1 text-sm text-gray-500">Add properties with the compare button on a card.</p>
        <router-link
          to="/marketplace/properties"
          class="mt-5 inline-flex items-center rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-700"
        >
          Browse properties
        </router-link>
      </div>

      <div v-else class="mt-6 overflow-x-auto rounded-2xl border border-gray-200 bg-white" data-testid="property-compare-table">
        <table class="w-full min-w-[640px] text-sm">
          <thead>
            <tr class="align-top">
              <th class="w-40 p-4"></th>
              <th v-for="p in columns" :key="p.id" class="p-4 text-left">
                <div class="relative aspect-[4/3] overflow-hidden rounded-xl bg-gray-100">
                  <img v-if="thumb(p)" :src="thumb(p)" :alt="p.title" class="h-full w-full object-cover" />
                  <span v-else class="material-icons flex h-full w-full items-center justify-center text-gray-300" aria-hidden="true">home</span>
                  <button
                    type="button"
                    class="absolute right-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-xs font-semibold shadow"
                    :aria-label="'Remove'"
                    @click="remove(String(p.id))"
                  >✕</button>
                </div>
                <router-link :to="propertyPath(p.id)" class="mt-2 block font-bold text-gray-900 hover:underline">{{ p.title }}</router-link>
                <p v-if="p.realEstateCompanyName" class="flex items-center gap-1 text-xs text-gray-500">
                  {{ p.realEstateCompanyName }} <VerifiedBadge :level="getVerificationLevel(p)" size="sm" />
                </p>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr class="border-t border-gray-100">
              <th class="p-4 text-left font-medium text-gray-600">Price</th>
              <td v-for="p in columns" :key="p.id" class="p-4 text-lg font-extrabold text-primary-700">{{ priceOf(p) || 'Price on request' }}</td>
            </tr>
            <tr class="border-t border-gray-100">
              <th class="p-4 text-left font-medium text-gray-600">Type</th>
              <td v-for="p in columns" :key="p.id" class="p-4">{{ propertyTypeLabel(p.type) || '—' }}</td>
            </tr>
            <tr class="border-t border-gray-100">
              <th class="p-4 text-left font-medium text-gray-600">Status</th>
              <td v-for="p in columns" :key="p.id" class="p-4">{{ p.status ? recordStatusLabel(p.status) : '—' }}</td>
            </tr>
            <tr class="border-t border-gray-100">
              <th class="p-4 text-left font-medium text-gray-600">Bedrooms</th>
              <td v-for="p in columns" :key="p.id" class="p-4">{{ p.bedrooms != null ? p.bedrooms : '—' }}</td>
            </tr>
            <tr class="border-t border-gray-100">
              <th class="p-4 text-left font-medium text-gray-600">Bathrooms</th>
              <td v-for="p in columns" :key="p.id" class="p-4">{{ p.bathrooms != null ? p.bathrooms : '—' }}</td>
            </tr>
            <tr class="border-t border-gray-100">
              <th class="p-4 text-left font-medium text-gray-600">Area</th>
              <td v-for="p in columns" :key="p.id" class="p-4">{{ area(p) || '—' }}</td>
            </tr>
            <tr class="border-t border-gray-100">
              <th class="p-4 text-left font-medium text-gray-600">Location</th>
              <td v-for="p in columns" :key="p.id" class="p-4">{{ formatAddress([p.city, p.country]) || '—' }}</td>
            </tr>
            <tr class="border-t border-gray-100">
              <th class="p-4 text-left font-medium text-gray-600">Furnished</th>
              <td v-for="p in columns" :key="p.id" class="p-4">{{ yesNo(p.isFullyFurnished) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
