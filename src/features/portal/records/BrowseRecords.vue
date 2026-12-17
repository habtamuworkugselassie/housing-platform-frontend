<template>
  <!-- What is on offer, as the workspace browses it: a plain searchable list whose rows open the
       portal's own record view. Not the public catalogue page; see docs/BOUNDARIES.md. -->
  <section class="text-gray-900" data-testid="browse-records">
    <header class="border-b border-gray-200 pb-4">
      <h2 class="text-xl font-extrabold tracking-tight">{{ $t(`record.browse.${kind}`) }}</h2>
      <div class="mt-3 flex flex-wrap items-center gap-2">
        <div v-if="tabs.length" class="flex gap-1" role="tablist">
          <button v-for="k in tabs" :key="k" type="button" role="tab" :aria-selected="k === kind" class="rounded-full px-3 py-1.5 text-xs font-semibold" :class="k === kind ? 'bg-primary-600 text-white' : 'border border-gray-300 text-gray-700'" :data-testid="`browse-tab-${k}`" @click="kind = k">{{ $t(`record.browse.${k}`) }}</button>
        </div>
        <form class="flex min-w-0 flex-1 gap-2" @submit.prevent="load(0)">
          <input v-model.trim="q" type="search" :placeholder="$t('common.search')" class="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm" data-testid="browse-search" />
          <button type="submit" class="btn btn-outline btn-sm">{{ $t('common.search') }}</button>
        </form>
      </div>
    </header>
    <p v-if="error" class="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert" data-testid="browse-error">{{ error }}</p>
    <p v-else-if="loading" class="py-10 text-center text-sm text-gray-500">{{ $t('common.loading') }}</p>
    <p v-else-if="!rows.length" class="py-10 text-center text-sm text-gray-500" data-testid="browse-empty">{{ $t('record.browse.empty') }}</p>
    <ul v-else class="divide-y divide-gray-100" data-testid="browse-list">
      <li v-for="r in rows" :key="r.key">
        <router-link :to="r.to" class="flex flex-wrap items-center justify-between gap-2 py-3 hover:bg-gray-50" :data-testid="`browse-row-${r.key}`">
          <span class="min-w-0">
            <span class="block truncate font-semibold text-primary-700">{{ r.title }}</span>
            <span class="block truncate text-xs text-gray-600">{{ r.sub }}</span>
          </span>
          <span class="shrink-0 text-sm font-semibold text-gray-800">{{ r.side }}</span>
        </router-link>
      </li>
    </ul>
    <div v-if="totalPages > 1" class="mt-3 flex items-center justify-between text-sm">
      <button type="button" class="btn btn-outline btn-sm" :disabled="page === 0 || loading" data-testid="browse-prev" @click="load(page - 1)">←</button>
      <span class="text-gray-600">{{ page + 1 }} / {{ totalPages }}</span>
      <button type="button" class="btn btn-outline btn-sm" :disabled="page + 1 >= totalPages || loading" data-testid="browse-next" @click="load(page + 1)">→</button>
    </div>
  </section>
</template>

<script setup>
import { buildingPath, propertyPath } from '@/shared/publicPaths'
import { tr } from '@/i18n/autoText'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import api from '@/shared/api/client'
import { formatPrice } from '@/shared/utils'
import { marketApi, priceLabel } from '@/features/market/api/market.api'
import { tenderApi } from '@/features/market/api/tender.api'

/** start: 'properties' | 'products' | 'services' | 'tenders'. Products and services switch by tab. */
const props = defineProps({ start: { type: String, default: 'products' } })
const { t } = useI18n()

const kind = ref(props.start)
const tabs = computed(() => (props.start === 'products' || props.start === 'services' ? ['products', 'services'] : []))
const q = ref('')
const items = ref([])
const page = ref(0)
const totalPages = ref(0)
const loading = ref(false)
const error = ref('')
const SIZE = 12

async function load(p = 0) {
  loading.value = true
  error.value = ''
  try {
    let data
    if (kind.value === 'tenders') data = await tenderApi.board({ q: q.value || undefined, status: 'OPEN', page: p, size: SIZE })
    else if (kind.value === 'properties') {
      // Properties and buildings together, as on the marketplace's property list: the buildings
      // (one short list) head the first page.
      const city = q.value ? { city: q.value } : {}
      const [props, blds] = await Promise.all([
        api.get('/properties', { params: { page: p, size: SIZE, ...city } }),
        p === 0 ? api.get('/buildings', { params: city }).catch(() => ({ data: [] })) : Promise.resolve({ data: [] })
      ])
      const list = Array.isArray(props.data) ? props.data : props.data.content || []
      const buildings = (Array.isArray(blds.data) ? blds.data : []).map((b) => ({ ...b, isBuilding: true }))
      data = Array.isArray(props.data) ? [...buildings, ...list] : { ...props.data, content: [...buildings, ...list] }
    }
    else data = await marketApi.search({ kind: kind.value === 'services' ? 'SERVICE' : 'PRODUCT', q: q.value || undefined, page: p, size: SIZE })
    items.value = Array.isArray(data) ? data : data.content || []
    totalPages.value = Array.isArray(data) ? 1 : data.totalPages || 1
    page.value = p
  } catch (e) {
    error.value = e?.response?.data?.message || t('record.loadFailed')
  } finally {
    loading.value = false
  }
}
watch(kind, () => load(0), { immediate: true })

const rows = computed(() =>
  items.value.map((x) => {
    if (kind.value === 'tenders') return { key: x.id, to: `/marketplace/tenders/${x.reference}`, title: x.title, sub: [x.developer?.name, x.region].filter(Boolean).join(' · '), side: x.submissionDeadline ? new Date(x.submissionDeadline).toLocaleDateString() : '' }
    if (kind.value === 'properties' && x.isBuilding) return { key: `b-${x.id}`, to: buildingPath(x.id), title: x.name, sub: [x.realEstateCompanyName, x.city].filter(Boolean).join(' · '), side: tr('Building') }
    if (kind.value === 'properties') return { key: x.id, to: propertyPath(x.id), title: x.title, sub: [x.realEstateCompanyName, x.city].filter(Boolean).join(' · '), side: x.priceETB ? formatPrice(x.priceETB, 'ETB') : '' }
    return { key: x.id, to: `/marketplace/listings/${x.slug}`, title: x.title, sub: [x.seller?.name, x.categoryNameEn].filter(Boolean).join(' · '), side: priceLabel(x, t) }
  })
)
</script>
