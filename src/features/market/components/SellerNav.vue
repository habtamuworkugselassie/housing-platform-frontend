<template>
  <div class="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
    <div>
      <p class="text-xs font-semibold uppercase tracking-[0.2em] text-primary-700">{{ $t('seller.eyebrow') }}</p>
      <h1 class="text-2xl font-extrabold tracking-tight sm:text-3xl">{{ $t(`seller.nav.${active}`) }}</h1>
    </div>
    <nav class="flex flex-wrap gap-2" :aria-label="$t('seller.eyebrow')">
      <router-link v-for="n in items" :key="n.key" :to="localized(n.to)" class="rounded-full px-4 py-2 text-sm font-semibold" :class="n.key === active ? 'bg-primary-600 text-white' : 'border border-gray-300 text-gray-700 hover:bg-gray-50'">{{ $t(`seller.nav.${n.key}`) }}</router-link>
    </nav>
  </div>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
defineProps({ active: { type: String, required: true } })
const { locale } = useI18n()
const items = [
  { key: 'listings', to: '/seller/listings' },
  { key: 'quotes', to: '/seller/quotes' },
  { key: 'orders', to: '/seller/orders' }
]
function localized(p) {
  return `${locale.value === 'am' ? '/am' : ''}${p}`
}
</script>
