<template>
  <div class="min-h-screen bg-violet-50 pb-16 text-gray-900">
    <div class="mx-auto max-w-7xl px-3 py-6 sm:px-4 sm:py-8 lg:px-8">
      <PageHeader :eyebrow="$t('directory.eyebrow')" :title="$t('directory.title')" :subtitle="$t('directory.subtitle')">
        <template #aside>
          <router-link :to="localized('/register-company')" class="rounded-full bg-primary-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-primary-700">{{ $t('directory.listYourCompany') }}</router-link>
        </template>
      </PageHeader>

      <!-- Sponsored partners first, as on the expo pages -->
      <section v-if="sponsored.length" class="mb-8" data-testid="sponsored">
        <div class="flex items-end justify-between gap-3">
          <h2 class="text-xl font-bold">{{ $t('directory.sponsoredTitle') }}</h2>
          <router-link :to="localized('/sponsorships')" class="text-sm font-semibold text-primary-700 hover:underline">{{ $t('directory.becomeSponsor') }}</router-link>
        </div>
        <div class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          <router-link v-for="o in sponsored" :key="o.id" :to="localized(`/organizations/${o.id}`)" class="hover-lift flex flex-col rounded-2xl border border-gold-300/60 bg-white p-4 hover:border-gold-400">
            <div class="flex h-20 items-center justify-center overflow-hidden rounded-xl bg-gray-50">
              <img v-if="o.logoUrl" :src="mediaUrl(o.logoUrl)" :alt="o.name" class="max-h-16 max-w-full object-contain" />
              <span v-else class="material-icons !text-4xl text-gray-300" aria-hidden="true">storefront</span>
            </div>
            <p class="mt-3 truncate font-semibold">{{ o.name }}</p>
            <p class="text-xs text-gray-500">{{ typeLabel(o.organizationType) }}<span v-if="o.city"> · {{ o.city }}</span></p>
            <span class="mt-2 inline-flex w-fit rounded-full bg-gold-400/30 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary-950">{{ o.sponsorshipType }}</span>
          </router-link>
        </div>
      </section>

      <section>
        <h2 class="text-xl font-bold">{{ $t('directory.browseByType') }}</h2>
        <div class="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4" data-testid="directory-tiles">
          <router-link v-for="c in categories" :key="c.slug" :to="localized(`/directory/${c.slug}`)" class="hover-lift group flex flex-col rounded-2xl border border-gray-200 bg-white p-4 hover:border-primary-300 sm:p-5">
            <span class="material-icons !text-3xl text-primary-600 sm:!text-4xl" aria-hidden="true">{{ c.icon }}</span>
            <h3 class="mt-2 text-base font-bold sm:mt-3 sm:text-lg">{{ $t(c.labelKey) }}</h3>
            <p class="mt-1 hidden flex-1 text-sm text-gray-500 sm:block">{{ $t(c.textKey) }}</p>
          </router-link>
        </div>
      </section>

      <section class="mt-10 rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
        <h2 class="text-xl font-bold">{{ $t('directory.ctaTitle') }}</h2>
        <p class="mt-2 max-w-2xl text-sm text-gray-600">{{ $t('directory.ctaText') }}</p>
        <div class="mt-4 flex flex-wrap gap-3">
          <router-link :to="localized('/register-company')" class="rounded-full bg-primary-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-primary-700">{{ $t('directory.listYourCompany') }}</router-link>
          <router-link :to="localized('/marketplace')" class="rounded-full border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50">{{ $t('nav.marketplace') }}</router-link>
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
import api, { mediaUrl } from '@/shared/api/client'
import { useDynamicSeo } from '@/shared/composables/useDynamicSeo'
import { DIRECTORY_CATEGORIES } from '../directoryCategories'

const { t, locale } = useI18n()
const route = useRoute()
const sponsored = ref([])
const categories = DIRECTORY_CATEGORIES

useDynamicSeo(computed(() => ({ title: `${t('directory.title')} - Ethio Build Connect`, description: t('directory.subtitle'), pagePath: route.path })))

function localized(p) {
  return `${locale.value === 'am' ? '/am' : ''}${p}`
}
function typeLabel(type) {
  const c = categories.find((x) => x.type === type)
  return c ? t(c.labelKey) : ''
}
onMounted(async () => {
  try {
    const res = await api.get('/sponsorships/sponsored-organizations')
    sponsored.value = (Array.isArray(res.data) ? res.data : []).slice(0, 8)
  } catch {
    sponsored.value = []
  }
})
</script>
