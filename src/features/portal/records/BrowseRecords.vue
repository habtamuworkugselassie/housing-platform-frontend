<template>
  <!-- What is on offer, as the workspace browses it: the shared table, whose rows open the
       portal's own record view. Not the public catalogue page; see docs/BOUNDARIES.md. -->
  <section class="text-gray-900" data-testid="browse-records">
    <header class="pb-4">
      <h2 class="text-xl font-extrabold tracking-tight">{{ $t(`record.browse.${kind}`) }}</h2>
      <div v-if="tabs.length" class="mt-3 flex gap-1" role="tablist">
        <button v-for="k in tabs" :key="k" type="button" role="tab" :aria-selected="k === kind" class="rounded-full px-3 py-1.5 text-xs font-semibold" :class="k === kind ? 'bg-primary-600 text-white' : 'border border-gray-300 text-gray-700'" :data-testid="`browse-tab-${k}`" @click="kind = k">{{ $t(`record.browse.${k}`) }}</button>
      </div>
    </header>
    <!-- The pop-up it opens in is light in both portals (PortalDetailPopUp), so the table is plain.
         The search is the server's, so it sits in the table's toolbar in place of the table's own. -->
    <DataTable
      tone="plain"
      :columns="columns"
      :rows="rows"
      :loading="loading"
      :error="error"
      :empty-text="$t('record.browse.empty')"
      :row-id="(r) => r.key"
      :row-test-id="(r) => `browse-row-${r.key}`"
      :searchable="false"
      :page="page"
      :total-pages="totalPages"
      :total="total"
      :storage-key="`browse-${kind}`"
      clickable
      data-testid="browse-list"
      @page="load"
      @row-click="open"
    >
      <template #toolbar>
        <form class="flex min-w-0 gap-2" @submit.prevent="load(0)">
          <input v-model.trim="q" type="search" :placeholder="$t('common.search')" :aria-label="$t('common.search')" class="min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-900" data-testid="browse-search" />
          <button type="submit" class="btn btn-outline btn-sm" data-testid="browse-search-go">{{ $t('common.search') }}</button>
        </form>
      </template>
      <template #cell-title="{ row }"><router-link :to="row.to" class="font-semibold text-primary-700 hover:underline">{{ row.title }}</router-link></template>
      <template #cell-deadline="{ row }"><span v-if="row.deadline">{{ new Date(row.deadline).toLocaleDateString() }}</span><span v-else>—</span></template>
      <template #cell-price="{ row }"><span class="font-semibold text-gray-800">{{ row.price || '—' }}</span></template>
      <template #cell-actions="{ row }"><router-link :to="row.to" class="font-semibold text-primary-700 hover:underline" :data-testid="`browse-view-${row.key}`">{{ tr('View') }}</router-link></template>
    </DataTable>
  </section>
</template>

<script setup>
import { buildingPath, propertyPath } from '@/shared/publicPaths'
import { tr } from '@/i18n/autoText'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import api from '@/shared/api/client'
import { formatPrice } from '@/shared/utils'
import { marketApi, priceLabel } from '@/features/market/api/market.api'
import { tenderApi } from '@/features/market/api/tender.api'
import DataTable from '@/shared/components/DataTable.vue'

/** start: 'properties' | 'products' | 'services' | 'tenders'. Products and services switch by tab. */
const props = defineProps({ start: { type: String, default: 'products' } })
const { t } = useI18n()
// Inside the pop-up this is the pop-up's own router (PortalDetailPopUp): a row opens the record in it.
const router = useRouter()

const kind = ref(props.start)
const tabs = computed(() => (props.start === 'products' || props.start === 'services' ? ['products', 'services'] : []))
const q = ref('')
const items = ref([])
const page = ref(0)
const totalPages = ref(0)
/** How many there are in all, when the server says so (the buildings heading the properties are not counted by it). */
const total = ref(null)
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
    total.value = kind.value === 'properties' || Array.isArray(data) ? null : data.totalElements ?? null
    page.value = p
  } catch (e) {
    items.value = []
    error.value = e?.response?.data?.message || t('record.loadFailed')
  } finally {
    loading.value = false
  }
}
watch(kind, () => load(0), { immediate: true })

const rows = computed(() =>
  items.value.map((x) => {
    if (kind.value === 'tenders') return { key: x.id, to: `/marketplace/tenders/${x.reference}`, title: x.title, company: x.developer?.name, place: x.region, deadline: x.submissionDeadline }
    if (kind.value === 'properties' && x.isBuilding) return { key: `b-${x.id}`, to: buildingPath(x.id), title: x.name, type: t('record.kinds.building'), company: x.realEstateCompanyName, place: x.city }
    if (kind.value === 'properties') return { key: x.id, to: propertyPath(x.id), title: x.title, type: t('record.kinds.property'), company: x.realEstateCompanyName, place: x.city, price: x.priceETB ? formatPrice(x.priceETB, 'ETB') : '', amount: x.priceETB }
    return { key: x.id, to: `/marketplace/listings/${x.slug}`, title: x.title, company: x.seller?.name, category: x.categoryNameEn, price: priceLabel(x, t) }
  })
)

/** What each kind of record shows; the last column opens it. */
const columns = computed(() => {
  const title = { key: 'title', label: tr('Title') }
  const actions = { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
  if (kind.value === 'tenders')
    return [
      title,
      { key: 'company', label: t('record.developer') },
      { key: 'place', label: t('record.fields.location') },
      { key: 'deadline', label: t('record.fields.deadline') },
      actions
    ]
  if (kind.value === 'properties')
    return [
      title,
      { key: 'type', label: t('record.fields.type') },
      { key: 'company', label: t('record.company') },
      { key: 'place', label: tr('City') },
      // Sorted by the amount, shown as money.
      { key: 'price', label: t('record.fields.price'), value: (r) => r.amount },
      actions
    ]
  return [title, { key: 'company', label: t('record.seller') }, { key: 'category', label: t('record.fields.category') }, { key: 'price', label: t('record.fields.price') }, actions]
})

const open = (row) => router.push(row.to)
</script>
