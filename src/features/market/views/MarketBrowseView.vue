<template>
  <div class="min-h-screen bg-violet-50 pb-24 text-gray-900">
    <div class="mx-auto max-w-7xl px-3 py-6 sm:px-4 sm:py-8 lg:px-8">
      <PageHeader :eyebrow="$t('marketplace.eyebrow')" :title="title" :subtitle="subtitle">
        <template #aside>
          <p v-if="!loading" class="inline-flex w-fit rounded-full border border-gray-200 bg-white px-3 py-1.5 text-sm font-semibold text-gray-700" data-testid="result-count">
            {{ $t('market.results', { n: page.totalElements }) }}
          </p>
        </template>
      </PageHeader>

      <div class="grid gap-6 lg:grid-cols-[260px_1fr]">
        <!-- Category tree -->
        <aside class="rounded-2xl border border-gray-200 bg-white p-4 lg:sticky lg:top-24 lg:self-start" data-testid="category-tree">
          <button type="button" class="flex w-full items-center justify-between text-sm font-bold lg:pointer-events-none" @click="treeOpen = !treeOpen">
            {{ $t('market.categories') }}
            <span class="material-icons !text-[18px] lg:hidden" aria-hidden="true">{{ treeOpen ? 'expand_less' : 'expand_more' }}</span>
          </button>
          <nav v-show="treeOpen || isDesktop" class="mt-3 space-y-1 text-sm">
            <button type="button" class="block w-full rounded-lg px-2 py-1.5 text-left hover:bg-primary-50" :class="!filters.category ? 'bg-primary-50 font-semibold text-primary-800' : 'text-gray-700'" @click="setCategory('')">
              {{ $t('market.allCategories') }}
            </button>
            <div v-for="g in groups" :key="g.id">
              <button type="button" class="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left font-semibold hover:bg-primary-50" :class="filters.category === g.slug ? 'bg-primary-50 text-primary-800' : 'text-gray-800'" @click="setCategory(g.slug)">
                <span>{{ name(g) }}</span>
                <span class="text-[11px] font-normal text-gray-400">{{ g.publishedCount }}</span>
              </button>
              <div v-if="expandedGroup === g.id || filters.category === g.slug || g.children.some((c) => c.slug === filters.category)" class="ms-3 border-s border-gray-100 ps-2">
                <button v-for="c in g.children" :key="c.id" type="button" class="flex w-full items-center justify-between rounded-lg px-2 py-1 text-left hover:bg-primary-50" :class="filters.category === c.slug ? 'bg-primary-50 font-semibold text-primary-800' : 'text-gray-600'" @click="setCategory(c.slug)">
                  <span>{{ name(c) }}</span>
                  <span class="text-[11px] text-gray-400">{{ c.publishedCount }}</span>
                </button>
              </div>
            </div>
          </nav>
        </aside>

        <div class="min-w-0">
          <!-- Toolbar -->
          <div class="mb-4 rounded-2xl border border-gray-200 bg-white p-3 shadow-sm sm:p-4">
            <div class="flex flex-col gap-3 md:flex-row md:items-end">
              <div class="flex-1">
                <label for="market-q" class="sr-only">{{ $t('common.search') }}</label>
                <div class="relative">
                  <span class="material-icons pointer-events-none absolute left-3 top-1/2 !text-[18px] -translate-y-1/2 text-gray-400" aria-hidden="true">search</span>
                  <input id="market-q" v-model.trim="filters.q" type="search" :placeholder="$t('market.searchPlaceholder')" class="block w-full rounded-lg border border-gray-300 bg-white py-2.5 pl-9 pr-3 text-gray-900 placeholder-gray-400 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400" data-testid="search-input" @input="debouncedLoad" />
                </div>
              </div>
              <div class="grid grid-cols-2 gap-2 md:w-64">
                <input v-model.number="filters.priceMin" type="number" min="0" :placeholder="$t('market.priceMin')" class="rounded-lg border border-gray-300 px-3 py-2.5 text-sm" @change="load()" />
                <input v-model.number="filters.priceMax" type="number" min="0" :placeholder="$t('market.priceMax')" class="rounded-lg border border-gray-300 px-3 py-2.5 text-sm" @change="load()" />
              </div>
              <select v-model="filters.sort" class="rounded-lg border border-gray-300 px-3 py-2.5 text-sm md:w-44" data-testid="sort" @change="load()">
                <option value="relevance">{{ $t('market.sort.relevance') }}</option>
                <option value="priceAsc">{{ $t('market.sort.priceAsc') }}</option>
                <option value="priceDesc">{{ $t('market.sort.priceDesc') }}</option>
                <option value="rating">{{ $t('market.sort.rating') }}</option>
                <option value="newest">{{ $t('market.sort.newest') }}</option>
              </select>
            </div>
            <div class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              <label class="inline-flex items-center gap-1.5"><input v-model="filters.verified" type="checkbox" class="accent-primary-600" @change="load()" /> {{ $t('market.verifiedOnly') }}</label>
              <label v-if="kind === 'PRODUCT'" class="inline-flex items-center gap-1.5"><input v-model="filters.inStock" type="checkbox" class="accent-primary-600" @change="load()" /> {{ $t('market.inStockOnly') }}</label>
              <input v-model.trim="filters.region" type="text" :placeholder="$t('market.deliveryRegion')" class="rounded-lg border border-gray-300 px-3 py-1.5 text-sm" @change="load()" />
              <button v-if="hasFilters" type="button" class="ms-auto inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50" @click="clearFilters">
                <span class="material-icons !text-[14px]" aria-hidden="true">restart_alt</span>{{ $t('filters.clearFilters') }}
              </button>
            </div>

            <!-- Attribute facets for the chosen category -->
            <div v-if="facets.length" class="mt-3 flex flex-wrap gap-2 border-t border-gray-100 pt-3" data-testid="facets">
              <template v-for="f in facets" :key="f.key">
                <select v-if="f.type === 'ENUM'" v-model="filters.attrs[f.key]" class="rounded-lg border border-gray-300 px-2.5 py-1.5 text-xs" @change="load()">
                  <option value="">{{ facetLabel(f) }}</option>
                  <option v-for="o in f.options || []" :key="o" :value="o">{{ o }}</option>
                </select>
                <select v-else-if="f.type === 'BOOLEAN'" v-model="filters.attrs[f.key]" class="rounded-lg border border-gray-300 px-2.5 py-1.5 text-xs" @change="load()">
                  <option value="">{{ facetLabel(f) }}</option>
                  <option value="true">{{ $t('common.yes') }}</option>
                  <option value="false">{{ $t('common.no') }}</option>
                </select>
                <div v-else-if="f.type === 'NUMBER'" class="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-2 py-1 text-xs">
                  <span class="text-gray-500">{{ facetLabel(f) }}</span>
                  <input v-model.number="ranges[f.key].min" type="number" class="w-16 rounded border border-gray-200 px-1 py-0.5" :placeholder="$t('market.min')" @change="applyRange(f.key)" />
                  <span>–</span>
                  <input v-model.number="ranges[f.key].max" type="number" class="w-16 rounded border border-gray-200 px-1 py-0.5" :placeholder="$t('market.max')" @change="applyRange(f.key)" />
                </div>
              </template>
            </div>
          </div>

          <p v-if="compareNotice" class="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800" role="status">{{ compareNotice }}</p>

          <div v-if="loading" class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <div v-for="i in 6" :key="i" class="h-80 animate-pulse rounded-2xl bg-white" />
          </div>
          <p v-else-if="error" class="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{{ error }}</p>
          <div v-else-if="page.content.length" class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3" data-testid="listing-grid">
            <MarketListingCard v-for="l in page.content" :key="l.id" :listing="l" :attributes="attributesFor(l)" :compared="tray.has(l.id)" @compare="onCompare" />
          </div>
          <div v-else class="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
            <span class="material-icons !text-5xl text-gray-300" aria-hidden="true">search_off</span>
            <p class="mt-3 font-semibold">{{ $t('market.empty') }}</p>
            <p class="mt-1 text-sm text-gray-500">{{ $t('market.emptyHint') }}</p>
            <router-link v-if="inPortal && authStore.isAuthenticated" :to="localized('/seller/listings/new')" class="mt-4 inline-block btn btn-primary">{{ $t('market.addYours') }}</router-link>
          </div>

          <nav v-if="page.totalPages > 1" class="mt-6 flex items-center justify-center gap-2" :aria-label="$t('common.pagination')">
            <button type="button" class="btn btn-outline btn-sm" :disabled="page.number === 0" @click="goTo(page.number - 1)">‹</button>
            <span class="text-sm text-gray-600">{{ page.number + 1 }} / {{ page.totalPages }}</span>
            <button type="button" class="btn btn-outline btn-sm" :disabled="page.number + 1 >= page.totalPages" @click="goTo(page.number + 1)">›</button>
          </nav>
        </div>
      </div>
    </div>
    <CompareTray />
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useInPortal } from '@/shared/composables/useInPortal'
import { useI18n } from 'vue-i18n'
import PageHeader from '@/shared/components/PageHeader.vue'
import { useAuthStore } from '@/features/auth'
import { useDynamicSeo } from '@/shared/composables/useDynamicSeo'
import { marketApi } from '../api/market.api'
import { useCompareTray } from '../composables/useCompareTray'
import MarketListingCard from '../components/MarketListingCard.vue'
import CompareTray from '../components/CompareTray.vue'

const props = defineProps({ kind: { type: String, default: 'PRODUCT' } })
const { t, locale } = useI18n()
const route = useRoute()
// Managing or creating a record belongs to the portals: hidden on the public page.
const inPortal = useInPortal()
const router = useRouter()
const authStore = useAuthStore()
const tray = useCompareTray()

const kind = computed(() => props.kind)
const title = computed(() => (kind.value === 'SERVICE' ? t('market.servicesTitle') : t('market.productsTitle')))
const subtitle = computed(() => (kind.value === 'SERVICE' ? t('market.servicesSubtitle') : t('market.productsSubtitle')))
useDynamicSeo(computed(() => ({ title: `${title.value} - Ethio Build Connect`, description: subtitle.value, pagePath: route.path })))

const categories = ref([])
const groups = computed(() => categories.value.filter((g) => g.kind === kind.value || g.children.some((c) => c.kind === kind.value)).map((g) => ({ ...g, children: g.children.filter((c) => c.kind === kind.value) })))
const allCats = computed(() => categories.value.flatMap((g) => [g, ...g.children]))
const expandedGroup = ref(null)
const treeOpen = ref(false)
const isDesktop = ref(typeof window !== 'undefined' && window.innerWidth >= 1024)

const filters = reactive({ category: '', q: '', priceMin: null, priceMax: null, verified: false, inStock: false, region: '', organizationId: '', sort: 'relevance', attrs: {} })
const ranges = reactive({})
const page = ref({ content: [], totalElements: 0, totalPages: 0, number: 0 })
const loading = ref(true)
const error = ref('')
const compareNotice = ref('')
let timer = null

const currentCategory = computed(() => allCats.value.find((c) => c.slug === filters.category))
const facets = computed(() => (currentCategory.value?.parentId ? (currentCategory.value.attributes || []).filter((a) => a.filterable) : []))
const hasFilters = computed(() => filters.q || filters.priceMin || filters.priceMax || filters.verified || filters.inStock || filters.region || filters.organizationId || Object.values(filters.attrs).some(Boolean))

function name(c) {
  return (locale.value === 'am' && c.nameAm) || c.nameEn
}
function facetLabel(f) {
  return (locale.value === 'am' && f.labelAm) || f.labelEn
}
function localized(p) {
  return `${locale.value === 'am' ? '/am' : ''}${p}`
}
function attributesFor(l) {
  return allCats.value.find((c) => c.id === l.categoryId)?.attributes || []
}

function readQuery() {
  const q = route.query
  filters.category = typeof q.category === 'string' ? q.category : ''
  filters.q = typeof q.q === 'string' ? q.q : ''
  filters.priceMin = q.priceMin ? Number(q.priceMin) : null
  filters.priceMax = q.priceMax ? Number(q.priceMax) : null
  filters.verified = q.verified === 'true'
  filters.inStock = q.inStock === 'true'
  filters.region = typeof q.region === 'string' ? q.region : ''
  filters.organizationId = typeof q.organizationId === 'string' ? q.organizationId : ''
  filters.sort = typeof q.sort === 'string' ? q.sort : 'relevance'
  filters.attrs = {}
  for (const [k, v] of Object.entries(q)) {
    if (k.startsWith('attr.') && typeof v === 'string') {
      filters.attrs[k.slice(5)] = v
      if (v.includes('..')) {
        const [lo, hi] = v.split('..')
        ranges[k.slice(5)] = { min: lo ? Number(lo) : null, max: hi ? Number(hi) : null }
      }
    }
  }
}

function writeQuery(pageNo = 0) {
  const q = {}
  if (filters.category) q.category = filters.category
  if (filters.q) q.q = filters.q
  if (filters.priceMin) q.priceMin = String(filters.priceMin)
  if (filters.priceMax) q.priceMax = String(filters.priceMax)
  if (filters.verified) q.verified = 'true'
  if (filters.inStock) q.inStock = 'true'
  if (filters.region) q.region = filters.region
  if (filters.organizationId) q.organizationId = filters.organizationId
  if (filters.sort && filters.sort !== 'relevance') q.sort = filters.sort
  for (const [k, v] of Object.entries(filters.attrs)) if (v) q[`attr.${k}`] = v
  if (pageNo) q.page = String(pageNo)
  router.replace({ query: q })
}

async function load(pageNo = 0) {
  loading.value = true
  error.value = ''
  writeQuery(pageNo)
  try {
    page.value = await marketApi.search({
      kind: kind.value,
      category: filters.category || undefined,
      q: filters.q || undefined,
      priceMin: filters.priceMin || undefined,
      priceMax: filters.priceMax || undefined,
      verified: filters.verified || undefined,
      inStock: filters.inStock || undefined,
      region: filters.region || undefined,
      organizationId: filters.organizationId || undefined,
      sort: filters.sort,
      page: pageNo,
      size: 24,
      attrs: filters.attrs
    })
    tray.remember(page.value.content)
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    loading.value = false
  }
}

function debouncedLoad() {
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => load(), 350)
}

function setCategory(slug) {
  filters.category = slug
  filters.attrs = {}
  const cat = allCats.value.find((c) => c.slug === slug)
  if (cat && !cat.parentId) expandedGroup.value = cat.id
  load()
}

function applyRange(key) {
  const r = ranges[key] || {}
  const lo = r.min != null && r.min !== '' ? r.min : ''
  const hi = r.max != null && r.max !== '' ? r.max : ''
  filters.attrs[key] = lo === '' && hi === '' ? '' : `${lo}..${hi}`
  load()
}

function clearFilters() {
  Object.assign(filters, { q: '', priceMin: null, priceMax: null, verified: false, inStock: false, region: '', organizationId: '', sort: 'relevance', attrs: {} })
  for (const k of Object.keys(ranges)) delete ranges[k]
  load()
}

function goTo(n) {
  load(n)
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function onCompare(listing) {
  const r = tray.toggle(listing)
  compareNotice.value = r === 'full' ? t('market.compareFull') : r === 'otherCategory' ? t('market.compareOtherCategory') : ''
  if (compareNotice.value) setTimeout(() => (compareNotice.value = ''), 3500)
}

watch(facets, (defs) => {
  for (const d of defs) {
    if (!(d.key in filters.attrs)) filters.attrs[d.key] = ''
    if (d.type === 'NUMBER' && !ranges[d.key]) ranges[d.key] = { min: null, max: null }
  }
})

watch(kind, () => {
  filters.category = ''
  filters.attrs = {}
  load()
})

onMounted(async () => {
  readQuery()
  try {
    categories.value = await marketApi.categories()
  } catch {
    categories.value = []
  }
  await load(route.query.page ? Number(route.query.page) : 0)
})
</script>
