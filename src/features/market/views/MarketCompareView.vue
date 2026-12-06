<template>
  <div class="min-h-screen bg-violet-50 pb-16 text-gray-900">
    <div class="mx-auto max-w-7xl px-3 py-6 sm:px-4 sm:py-8 lg:px-8">
      <PageHeader :eyebrow="$t('marketplace.eyebrow')" :title="$t('market.compareTitle')" :subtitle="data ? name(data.category) : $t('market.compareSubtitle')">
        <template #aside>
          <button v-if="data" type="button" class="rounded-full border border-gray-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-gray-50" @click="share">{{ $t('market.share') }}</button>
        </template>
      </PageHeader>

      <div v-if="loading" class="h-96 animate-pulse rounded-2xl bg-white" />
      <div v-else-if="error" class="rounded-2xl border border-gray-200 bg-white p-10 text-center">
        <p class="font-semibold">{{ error }}</p>
        <router-link :to="localized('/marketplace/products')" class="mt-4 inline-block text-sm font-semibold text-primary-700 hover:underline">{{ $t('market.backToMarket') }}</router-link>
      </div>

      <div v-else-if="data" class="overflow-x-auto rounded-2xl border border-gray-200 bg-white" data-testid="compare-table">
        <table class="w-full min-w-[640px] text-sm">
          <thead>
            <tr class="align-top">
              <th class="w-44 p-4 text-left text-xs font-semibold uppercase tracking-wide text-gray-500"></th>
              <th v-for="l in data.listings" :key="l.id" class="p-4 text-left">
                <div class="relative aspect-[4/3] overflow-hidden rounded-xl bg-gray-100">
                  <img v-if="l.images?.[0]" :src="mediaUrl(l.images[0].imageUrl)" :alt="l.title" class="h-full w-full object-cover" />
                  <button type="button" class="absolute right-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-xs font-semibold shadow" :aria-label="$t('common.remove')" @click="remove(l.id)">✕</button>
                </div>
                <router-link :to="localized(`/marketplace/listings/${l.slug}`)" class="mt-2 block font-bold hover:underline">{{ l.title }}</router-link>
                <p class="flex items-center gap-1 text-xs text-gray-500">{{ l.seller.name }} <VerifiedBadge :level="l.seller.verificationLevel" size="sm" /></p>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr class="border-t border-gray-100">
              <th class="p-4 text-left font-medium text-gray-600">{{ $t('market.pricePerUnit') }}</th>
              <td v-for="l in data.listings" :key="l.id" class="p-4" :class="cell('price', l.id)">
                <span class="text-lg font-extrabold">{{ data.normalisedPrice[l.id] != null ? `${l.currency} ${Math.round(data.normalisedPrice[l.id]).toLocaleString()}` : $t('market.onRequest') }}</span>
                <span v-if="l.unit" class="text-xs text-gray-500"> / {{ l.unit }}</span>
                <p class="text-[11px] text-gray-500">{{ $t('market.vatInclNormalised') }}</p>
                <p v-if="data.best.price === l.id" class="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-green-700"><span class="material-icons !text-[14px]" aria-hidden="true">check_circle</span>{{ $t('market.bestValue') }}</p>
              </td>
            </tr>
            <tr class="border-t border-gray-100">
              <th class="p-4 text-left font-medium text-gray-600">{{ $t('market.leadTime') }}</th>
              <td v-for="l in data.listings" :key="l.id" class="p-4" :class="cell('leadTime', l.id)">{{ l.leadTimeDays != null ? $t('market.leadDays', { n: l.leadTimeDays }) : '—' }}</td>
            </tr>
            <tr v-if="data.category.kind === 'PRODUCT'" class="border-t border-gray-100">
              <th class="p-4 text-left font-medium text-gray-600">{{ $t('market.stock') }}</th>
              <td v-for="l in data.listings" :key="l.id" class="p-4">{{ l.stockQty != null ? Math.round(l.stockQty).toLocaleString() : '—' }}</td>
            </tr>
            <tr class="border-t border-gray-100">
              <th class="p-4 text-left font-medium text-gray-600">{{ $t('market.deliveryAreas') }}</th>
              <td v-for="l in data.listings" :key="l.id" class="p-4 text-xs">{{ l.deliveryAreas.length ? l.deliveryAreas.join(', ') : l.serviceArea || '—' }}</td>
            </tr>
            <tr class="border-t border-gray-100">
              <th class="p-4 text-left font-medium text-gray-600">{{ $t('market.sellerRating') }}</th>
              <td v-for="l in data.listings" :key="l.id" class="p-4" :class="cell('rating', l.id)">{{ l.seller.averageRating ? `★ ${l.seller.averageRating.toFixed(1)} (${l.seller.reviewCount})` : '—' }}</td>
            </tr>
            <tr v-for="d in comparable" :key="d.key" class="border-t border-gray-100">
              <th class="p-4 text-left font-medium text-gray-600">{{ (locale === 'am' && d.labelAm) || d.labelEn }}</th>
              <td v-for="l in data.listings" :key="l.id" class="p-4" :class="cell(d.key, l.id)">{{ value(l, d) }}</td>
            </tr>
            <tr class="border-t border-gray-200 bg-gray-50">
              <th class="p-4"></th>
              <td v-for="l in data.listings" :key="l.id" class="p-4">
                <router-link :to="localized(`/marketplace/listings/${l.slug}#enquire`)" class="inline-block rounded-full bg-primary-600 px-4 py-2 text-xs font-bold text-white hover:bg-primary-700">{{ l.kind === 'SERVICE' || l.priceModel === 'ON_REQUEST' ? $t('market.requestQuote') : $t('market.enquire') }}</router-link>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import PageHeader from '@/shared/components/PageHeader.vue'
import { VerifiedBadge } from '@/shared/components'
import { mediaUrl } from '@/shared/api/client'
import { useDynamicSeo } from '@/shared/composables/useDynamicSeo'
import { getPublicSiteUrl } from '@/utils/seo'
import { marketApi } from '../api/market.api'
import { useCompareTray } from '../composables/useCompareTray'

const route = useRoute()
const router = useRouter()
const { t, locale } = useI18n()
const tray = useCompareTray()
const data = ref(null)
const loading = ref(true)
const error = ref('')

useDynamicSeo(computed(() => ({ title: `${t('market.compareTitle')} - Ethio Build Connect`, description: t('market.compareSubtitle'), pagePath: route.path })))

const ids = computed(() => String(route.query.ids || '').split(',').map((s) => s.trim()).filter(Boolean))
const comparable = computed(() => (data.value?.category.attributes || []).filter((d) => d.comparable))

function localized(p) {
  return `${locale.value === 'am' ? '/am' : ''}${p}`
}
function name(c) {
  return (locale.value === 'am' && c.nameAm) || c.nameEn
}
function value(l, d) {
  const v = l.attributes?.[d.key]
  if (v === undefined || v === null || v === '') return '—'
  if (d.type === 'BOOLEAN') return String(v) === 'true' ? t('common.yes') : t('common.no')
  return `${v}${d.unit ? ' ' + d.unit : ''}`
}
function cell(key, id) {
  return data.value?.best?.[key] === id ? 'bg-green-50 font-semibold' : ''
}
function remove(id) {
  const next = ids.value.filter((x) => x !== id)
  const item = tray.state.items[id]
  if (item) tray.toggle(item)
  router.replace({ query: { ids: next.join(',') } })
}
async function share() {
  const url = `${getPublicSiteUrl()}${route.fullPath}`
  try {
    if (navigator.share) await navigator.share({ title: t('market.compareTitle'), url })
    else await navigator.clipboard.writeText(url)
  } catch {
    /* dismissed */
  }
}
async function load() {
  if (ids.value.length < 2) {
    loading.value = false
    error.value = t('market.compareNeedTwo')
    data.value = null
    return
  }
  loading.value = true
  error.value = ''
  try {
    data.value = await marketApi.compare(ids.value)
    tray.remember(data.value.listings)
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    loading.value = false
  }
}
watch(ids, load)
onMounted(load)
</script>
