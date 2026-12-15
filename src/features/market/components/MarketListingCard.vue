<template>
  <article
    class="group hover-lift relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border bg-white"
    :class="listing.featured ? 'border-2 border-gold-400/60' : 'border-gray-200 hover:border-primary-300'"
    :data-testid="`listing-${listing.id}`"
    @click="$router.push(detailPath)"
  >
    <div class="relative aspect-[4/3] w-full overflow-hidden bg-gray-100">
      <img v-if="image" :src="thumbUrl(image, 640)" :alt="listing.title" class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" loading="lazy" />
      <div v-else class="flex h-full w-full items-center justify-center">
        <span class="material-icons !text-5xl text-gray-300" aria-hidden="true">{{ listing.kind === 'SERVICE' ? 'engineering' : 'inventory_2' }}</span>
      </div>
      <span class="absolute left-3 top-3 z-10 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide shadow-sm" :class="listing.kind === 'SERVICE' ? 'bg-primary-600 text-white' : 'bg-white/90 text-primary-900'">
        {{ listing.kind === 'SERVICE' ? $t('market.service') : $t('market.product') }}
      </span>
      <span v-if="listing.featured" class="absolute right-3 top-3 z-10 flex items-center gap-1 rounded-full bg-gold-400 px-2.5 py-1 text-[11px] font-extrabold uppercase text-primary-950 shadow-sm">
        <span class="material-icons !text-[14px] leading-none" aria-hidden="true">star</span>{{ $t('market.featured') }}
      </span>
      <label
        v-if="compare"
        class="absolute bottom-3 right-3 z-10 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-gray-800 shadow-sm ring-1 ring-gray-200 hover:ring-primary-400"
        :class="{ 'ring-2 ring-primary-500 text-primary-700': compared }"
        @click.stop
      >
        <input type="checkbox" class="h-3.5 w-3.5 accent-primary-600" :checked="compared" :aria-label="$t('market.compareAdd')" @change="$emit('compare', listing)" />
        {{ $t('market.compare') }}
      </label>
    </div>

    <div class="flex flex-1 flex-col p-4">
      <p class="text-lg font-bold tracking-tight text-primary-700">{{ price }}</p>
      <p v-if="listing.priceModel !== 'ON_REQUEST'" class="text-[11px] text-gray-500">{{ listing.vatInclusive ? $t('market.vatIncl') : $t('market.vatExcl') }}</p>
      <h3 class="mt-1.5 line-clamp-2 text-base font-semibold text-gray-900">{{ listing.title }}</h3>
      <p class="mt-1 text-xs text-gray-500">{{ categoryName }}</p>

      <div v-if="facts.length" class="mt-3 flex flex-wrap gap-1.5">
        <span v-for="f in facts" :key="f.key" class="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-700">{{ f.label }}: {{ f.value }}</span>
      </div>

      <div class="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-gray-100 pt-3 text-xs text-gray-600">
        <span v-if="listing.ratingAvg" class="inline-flex items-center gap-1"><span class="material-icons !text-[14px] text-gold-500" aria-hidden="true">star</span>{{ listing.ratingAvg }} ({{ listing.ratingCount }})</span>
        <span v-if="listing.leadTimeDays != null" class="inline-flex items-center gap-1"><span class="material-icons !text-[14px] text-gray-400" aria-hidden="true">schedule</span>{{ $t('market.leadDays', { n: listing.leadTimeDays }) }}</span>
        <span v-if="listing.kind === 'PRODUCT' && listing.stockQty != null" class="font-semibold" :class="listing.stockQty > 0 ? 'text-green-700' : 'text-red-600'">{{ listing.stockQty > 0 ? $t('market.inStock') : $t('market.outOfStock') }}</span>
      </div>

      <p class="mt-auto flex items-center gap-1.5 pt-3 text-xs text-gray-500">
        <span class="material-icons !text-[14px] text-gray-400" aria-hidden="true">storefront</span>
        <span class="truncate font-medium">{{ listing.seller.name }}</span>
        <VerifiedBadge :level="listing.seller.verificationLevel" size="sm" />
        <SampleBadge v-if="listing.sample" size="sm" />
      </p>
    </div>
  </article>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { thumbUrl } from '@/shared/api/client'
import { VerifiedBadge } from '@/shared/components'
import SampleBadge from '@/shared/components/SampleBadge.vue'
import { priceLabel } from '../api/market.api'

const props = defineProps({
  listing: { type: Object, required: true },
  /** Attribute definitions of the listing's category, to label the fact chips. */
  attributes: { type: Array, default: () => [] },
  compare: { type: Boolean, default: true },
  compared: { type: Boolean, default: false }
})
defineEmits(['compare'])

const { t, locale } = useI18n()
const image = computed(() => props.listing.images?.[0]?.imageUrl || null)
const price = computed(() => priceLabel(props.listing, t))
const categoryName = computed(() => (locale.value === 'am' && props.listing.categoryNameAm) || props.listing.categoryNameEn)
const detailPath = computed(() => `${locale.value === 'am' ? '/am' : ''}/marketplace/listings/${props.listing.slug}`)
const facts = computed(() => {
  const defs = props.attributes.filter((d) => d.comparable).slice(0, 2)
  const out = []
  for (const d of defs) {
    const v = props.listing.attributes?.[d.key]
    if (v === undefined || v === null || v === '') continue
    out.push({ key: d.key, label: (locale.value === 'am' && d.labelAm) || d.labelEn, value: `${v}${d.unit ? ' ' + d.unit : ''}` })
  }
  if (!out.length && props.listing.brand) out.push({ key: 'brand', label: t('market.brand'), value: props.listing.brand })
  return out
})
</script>
