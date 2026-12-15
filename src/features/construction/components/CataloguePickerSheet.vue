<template>
  <div class="fixed inset-0 z-[110] flex items-end justify-center bg-black/40 p-0 sm:items-start sm:px-4 sm:pt-24 sm:pb-6" role="dialog" aria-modal="true" :aria-label="$t('boq.pickTitle')" data-testid="catalogue-picker" @click.self="$emit('close')">
    <div class="flex max-h-full w-full max-w-2xl flex-col rounded-t-2xl bg-white shadow-xl sm:max-h-[calc(100vh-7.5rem)] sm:rounded-2xl">
      <div class="flex items-start justify-between gap-3 border-b border-gray-200 p-5">
        <div>
          <p class="text-xs font-semibold uppercase tracking-[0.2em] text-primary-700">{{ $t('boq.eyebrow') }}</p>
          <h2 class="text-lg font-extrabold tracking-tight">{{ $t('boq.pickTitle') }}</h2>
          <p class="mt-1 text-sm text-gray-600">{{ $t('boq.pickHint') }}</p>
        </div>
        <button type="button" class="rounded-full p-1 text-gray-500 hover:bg-gray-100" :aria-label="$t('common.close')" @click="$emit('close')">✕</button>
      </div>
      <div class="grid gap-3 border-b border-gray-100 p-5 sm:grid-cols-2">
        <label class="block text-sm">
          <span class="font-semibold text-gray-700">{{ $t('boq.category') }}</span>
          <select v-model="category" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" data-testid="picker-category" @change="search()">
            <option value="">{{ $t('boq.anyCategory') }}</option>
            <optgroup v-for="g in groups" :key="g.id" :label="name(g)">
              <option v-for="c in g.children" :key="c.id" :value="c.slug">{{ name(c) }}</option>
            </optgroup>
          </select>
        </label>
        <label class="block text-sm">
          <span class="font-semibold text-gray-700">{{ $t('common.search') }}</span>
          <input v-model.trim="q" type="search" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" :placeholder="$t('boq.searchHint')" data-testid="picker-q" @keyup.enter="search()" @input="debouncedSearch" />
        </label>
        <div v-if="schema.length" class="flex flex-wrap gap-2 sm:col-span-2">
          <label v-for="d in schema" :key="d.key" class="text-xs">
            <span class="font-semibold text-gray-600">{{ (locale === 'am' && d.labelAm) || d.labelEn }}</span>
            <select v-model="attrs[d.key]" class="ml-1 rounded-lg border border-gray-300 px-2 py-1 text-xs" @change="search()">
              <option value="">—</option>
              <option v-for="o in d.options || []" :key="o" :value="o">{{ o }}</option>
            </select>
          </label>
        </div>
      </div>
      <div class="min-h-0 flex-1 overflow-y-auto p-2">
        <p v-if="loading" class="p-4 text-sm text-gray-500">{{ $t('common.loading') }}</p>
        <p v-else-if="error" class="p-4 text-sm text-red-700" role="alert">{{ error }}</p>
        <p v-else-if="!rows.length" class="p-4 text-sm text-gray-500">{{ $t('boq.noResults') }}</p>
        <ul v-else class="divide-y divide-gray-100">
          <li v-for="l in rows" :key="l.id">
            <button type="button" class="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-violet-50" :data-testid="`pick-${l.slug}`" @click="pick(l)">
              <div class="h-12 w-14 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                <img v-if="l.images?.[0]" :src="thumbUrl(l.images[0].imageUrl, 320)" :alt="l.title" class="h-full w-full object-cover" />
              </div>
              <div class="min-w-0 flex-1">
                <p class="truncate text-sm font-semibold text-gray-900">{{ l.title }}</p>
                <p class="flex items-center gap-1 truncate text-xs text-gray-500"><span v-if="l.seller.verified" class="material-icons !text-[14px] text-blue-600" aria-hidden="true">verified</span>{{ l.seller.name }} · {{ (locale === 'am' && l.categoryNameAm) || l.categoryNameEn }}</p>
              </div>
              <div class="shrink-0 text-right">
                <p class="text-sm font-bold text-primary-700">{{ inclPrice(l) == null ? $t('market.onRequest') : money(inclPrice(l), l.currency) }}</p>
                <p v-if="inclPrice(l) != null" class="text-[11px] text-gray-500">{{ $t('boq.perUnitIncl', { unit: l.unit || l.baseUnit || '' }) }}</p>
              </div>
            </button>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { thumbUrl } from '@/shared/api/client'
import { marketApi, money } from '@/features/market/api/market.api'

/**
 * Pick a product from the marketplace for a BoQ line. Emits the listing plus the figures the
 * line will take: VAT-inclusive unit price per the listing's unit, so bills compare with the
 * marketplace and with each other.
 */
const emit = defineEmits(['close', 'pick'])
const { t, locale } = useI18n()
const VAT = 0.15

const groups = ref([])
const category = ref('')
const q = ref('')
const attrs = reactive({})
const rows = ref([])
const loading = ref(false)
const error = ref('')
let timer = null

const categoryDef = computed(() => groups.value.flatMap((g) => g.children).find((c) => c.slug === category.value))
const schema = computed(() => (categoryDef.value?.attributes || []).filter((d) => d.filterable && d.type === 'ENUM'))

function name(c) {
  return (locale.value === 'am' && c.nameAm) || c.nameEn
}
/** Unit price as the BoQ records it: VAT inclusive, per the listing's unit; null when on request. */
function inclPrice(l) {
  const base = l.priceModel === 'RANGE' ? l.priceFrom : l.priceModel === 'ON_REQUEST' ? null : l.unitPrice
  if (base == null) return null
  return Math.round((l.vatInclusive ? base : base * (1 + VAT)) * 100) / 100
}
async function search() {
  loading.value = true
  error.value = ''
  try {
    const facet = {}
    for (const [k, v] of Object.entries(attrs)) if (v) facet[k] = v
    const page = await marketApi.search({ kind: 'PRODUCT', category: category.value || undefined, q: q.value || undefined, size: 30, sort: 'priceAsc', attrs: facet })
    rows.value = page.content
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    loading.value = false
  }
}
function debouncedSearch() {
  clearTimeout(timer)
  timer = setTimeout(search, 300)
}
function pick(l) {
  emit('pick', { listing: l, unitPrice: inclPrice(l), unit: l.unit || l.baseUnit || '', categoryId: l.categoryId })
}
onMounted(async () => {
  try {
    groups.value = (await marketApi.categories()).filter((g) => g.kind === 'PRODUCT')
  } catch {
    groups.value = []
  }
  search()
})
</script>
