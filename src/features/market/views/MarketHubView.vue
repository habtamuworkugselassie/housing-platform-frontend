<template>
  <div class="min-h-screen bg-violet-50 pb-16 text-gray-900">
    <div class="mx-auto max-w-7xl px-3 py-6 sm:px-4 sm:py-8 lg:px-8">
      <PageHeader :eyebrow="$t('marketplace.eyebrow')" :title="$t('market.hubTitle')" :subtitle="$t('market.hubSubtitle')" />

      <div class="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5" data-testid="hub-tiles">
        <router-link v-for="tile in tiles" :key="tile.key" :to="tile.to" class="hover-lift group flex flex-col rounded-2xl border border-gray-200 bg-white p-4 hover:border-primary-300 sm:p-5">
          <span class="material-icons !text-3xl text-primary-600 sm:!text-4xl" aria-hidden="true">{{ tile.icon }}</span>
          <h2 class="mt-2 text-base font-bold sm:mt-3 sm:text-lg">{{ tile.title }}</h2>
          <p class="mt-1 hidden flex-1 text-sm text-gray-500 sm:block">{{ tile.text }}</p>
          <p class="mt-3 text-2xl font-extrabold text-primary-800">{{ tile.count }}</p>
        </router-link>
      </div>

      <section v-if="featured.length" class="mt-10">
        <h2 class="text-xl font-bold">{{ $t('market.featuredListings') }}</h2>
        <div class="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MarketListingCard v-for="l in featured" :key="l.id" :listing="l" :compare="false" />
        </div>
      </section>

      <section class="mt-10 rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
        <h2 class="text-xl font-bold">{{ $t('market.sellCtaTitle') }}</h2>
        <p class="mt-2 max-w-2xl text-sm text-gray-600">{{ $t('market.sellCtaText') }}</p>
        <div class="mt-4 flex flex-wrap gap-3">
          <router-link v-if="authStore.isAuthenticated" :to="localized('/seller/listings')" class="rounded-full bg-primary-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-primary-700">{{ $t('market.manageListings') }}</router-link>
          <router-link v-else :to="localized('/register-company')" class="rounded-full bg-primary-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-primary-700">{{ $t('market.registerToSell') }}</router-link>
          <router-link :to="localized('/real-estate')" class="rounded-full border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50">{{ $t('nav.marketplaceRealEstate') }}</router-link>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import PageHeader from '@/shared/components/PageHeader.vue'
import { useAuthStore } from '@/features/auth'
import { useDynamicSeo } from '@/shared/composables/useDynamicSeo'
import { marketApi } from '../api/market.api'
import { tenderApi } from '../api/tender.api'
import MarketListingCard from '../components/MarketListingCard.vue'

const { t, locale } = useI18n()
const route = useRoute()
const authStore = useAuthStore()
const summary = ref({ products: 0, services: 0, sellers: 0, categories: 0 })
const featured = ref([])
const tenders = ref({ open: 0, awarded: 0, developers: 0 })

useDynamicSeo(computed(() => ({ title: `${t('market.hubTitle')} - Ethio Build Connect`, description: t('market.hubSubtitle'), pagePath: route.path })))

function localized(p) {
  return `${locale.value === 'am' ? '/am' : ''}${p}`
}
const tiles = computed(() => [
  { key: 'realEstate', to: localized('/real-estate'), icon: 'apartment', title: t('nav.marketplaceRealEstate'), text: t('market.tileRealEstate'), count: '' },
  { key: 'products', to: localized('/marketplace/products'), icon: 'inventory_2', title: t('market.products'), text: t('market.tileProducts'), count: summary.value.products },
  { key: 'services', to: localized('/marketplace/services'), icon: 'engineering', title: t('market.services'), text: t('market.tileServices'), count: summary.value.services },
  { key: 'tenders', to: localized('/marketplace/tenders'), icon: 'gavel', title: t('tender.boardTitle'), text: t('market.tileTenders'), count: tenders.value.open },
  { key: 'sellers', to: localized('/marketplace/suppliers'), icon: 'storefront', title: t('market.sellers'), text: t('market.tileSellers'), count: summary.value.sellers }
])

onMounted(async () => {
  try {
    summary.value = await marketApi.summary()
  } catch {
    /* counts stay at zero */
  }
  try {
    tenders.value = await tenderApi.summary()
  } catch {
    /* counts stay at zero */
  }
  try {
    featured.value = (await marketApi.search({ size: 4, sort: 'relevance' })).content
  } catch {
    featured.value = []
  }
})
</script>
