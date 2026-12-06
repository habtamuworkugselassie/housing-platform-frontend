<template>
  <div class="min-h-screen bg-violet-50 pb-16 text-gray-900">
    <div class="mx-auto max-w-7xl px-3 py-6 sm:px-4 sm:py-8 lg:px-8">
      <PageHeader :eyebrow="$t('marketplace.eyebrow')" :title="$t('tender.boardTitle')" :subtitle="$t('tender.boardSubtitle')">
        <template #aside>
          <router-link :to="localized('/developer/tenders/new')" class="rounded-full bg-primary-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-primary-700">{{ $t('tender.postTender') }}</router-link>
        </template>
      </PageHeader>

      <div class="grid grid-cols-3 gap-3" data-testid="tender-summary">
        <div class="rounded-2xl border border-gray-200 bg-white p-4"><p class="text-2xl font-extrabold text-primary-800">{{ summary.open }}</p><p class="text-xs text-gray-500">{{ $t('tender.summaryOpen') }}</p></div>
        <div class="rounded-2xl border border-gray-200 bg-white p-4"><p class="text-2xl font-extrabold text-primary-800">{{ summary.awarded }}</p><p class="text-xs text-gray-500">{{ $t('tender.summaryAwarded') }}</p></div>
        <div class="rounded-2xl border border-gray-200 bg-white p-4"><p class="text-2xl font-extrabold text-primary-800">{{ summary.developers }}</p><p class="text-xs text-gray-500">{{ $t('tender.summaryDevelopers') }}</p></div>
      </div>

      <form class="mt-6 flex flex-wrap items-center gap-2 rounded-2xl border border-gray-200 bg-white p-4" data-testid="filters" @submit.prevent="apply">
        <input v-model.trim="f.q" type="search" :placeholder="$t('common.search')" class="min-w-[12rem] flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm" />
        <select v-model="f.category" class="rounded-lg border border-gray-300 px-3 py-2 text-sm" :aria-label="$t('seller.colCategory')">
          <option value="">{{ $t('tender.allCategories') }}</option>
          <option v-for="c in tenderableCategories" :key="c.slug" :value="c.slug">{{ (locale === 'am' && c.nameAm) || c.nameEn }}</option>
        </select>
        <input v-model.trim="f.region" type="text" :placeholder="$t('quotes.deliveryRegion')" class="w-40 rounded-lg border border-gray-300 px-3 py-2 text-sm" />
        <select v-model="f.status" class="rounded-lg border border-gray-300 px-3 py-2 text-sm" :aria-label="$t('quotes.statusLabel')">
          <option value="">{{ $t('filters.all') }}</option>
          <option value="OPEN">{{ $t('tender.status.OPEN') }}</option>
          <option value="UNDER_EVALUATION">{{ $t('tender.status.UNDER_EVALUATION') }}</option>
          <option value="AWARDED">{{ $t('tender.status.AWARDED') }}</option>
        </select>
        <button type="submit" class="rounded-full bg-primary-600 px-4 py-2 text-sm font-bold text-white">{{ $t('common.search') }}</button>
      </form>

      <div v-if="loading" class="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3"><div v-for="i in 6" :key="i" class="h-52 animate-pulse rounded-2xl bg-white" /></div>
      <p v-else-if="error" class="mt-6 rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{{ error }}</p>
      <div v-else-if="!rows.length" class="mt-6 rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
        <span class="material-icons !text-5xl text-gray-300" aria-hidden="true">gavel</span>
        <p class="mt-3 font-semibold">{{ $t('tender.boardEmpty') }}</p>
      </div>
      <div v-else class="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3" data-testid="tender-grid">
        <TenderCard v-for="t in rows" :key="t.id" :tender="t" :to="localized(`/marketplace/tenders/${t.reference}`)" />
      </div>
      <div v-if="totalPages > 1" class="mt-6 flex justify-center gap-2">
        <button type="button" class="rounded-full border border-gray-300 bg-white px-4 py-1.5 text-sm" :disabled="page === 0" @click="go(page - 1)">‹</button>
        <span class="px-2 py-1.5 text-sm text-gray-600">{{ page + 1 }} / {{ totalPages }}</span>
        <button type="button" class="rounded-full border border-gray-300 bg-white px-4 py-1.5 text-sm" :disabled="page >= totalPages - 1" @click="go(page + 1)">›</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import PageHeader from '@/shared/components/PageHeader.vue'
import { useDynamicSeo } from '@/shared/composables/useDynamicSeo'
import { marketApi } from '../api/market.api'
import { tenderApi } from '../api/tender.api'
import TenderCard from '../components/TenderCard.vue'

const route = useRoute()
const router = useRouter()
const { t, locale } = useI18n()
const rows = ref([])
const loading = ref(true)
const error = ref('')
const page = ref(0)
const totalPages = ref(0)
const summary = ref({ open: 0, awarded: 0, developers: 0 })
const categories = ref([])
const f = reactive({ q: String(route.query.q || ''), category: String(route.query.category || ''), region: String(route.query.region || ''), status: String(route.query.status || '') })

useDynamicSeo(computed(() => ({ title: `${t('tender.boardTitle')} - Ethio Build Connect`, description: t('tender.boardSubtitle'), pagePath: route.path })))

const tenderableCategories = computed(() => categories.value.flatMap((g) => g.children).filter((c) => c.tenderable))

function localized(p) {
  return `${locale.value === 'am' ? '/am' : ''}${p}`
}
async function load(p = 0) {
  loading.value = true
  error.value = ''
  try {
    const res = await tenderApi.board({ q: f.q || undefined, category: f.category || undefined, region: f.region || undefined, status: f.status || undefined, page: p, size: 18 })
    rows.value = res.content
    page.value = res.number
    totalPages.value = res.totalPages
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    loading.value = false
  }
}
function apply() {
  router.replace({ query: { ...(f.q && { q: f.q }), ...(f.category && { category: f.category }), ...(f.region && { region: f.region }), ...(f.status && { status: f.status }) } })
  load(0)
}
function go(p) {
  load(p)
}
onMounted(async () => {
  load(0)
  try {
    ;[summary.value, categories.value] = await Promise.all([tenderApi.summary(), marketApi.categories()])
  } catch {
    /* summary stays at zero */
  }
})
</script>
