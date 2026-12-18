<template>
  <div class="min-h-screen bg-violet-50 pb-24 text-gray-900">
    <div class="mx-auto max-w-7xl px-3 py-6 sm:px-4 sm:py-8 lg:px-8">
      <div v-if="loading" class="grid gap-6 lg:grid-cols-3"><div class="h-96 animate-pulse rounded-2xl bg-white lg:col-span-2" /><div class="h-96 animate-pulse rounded-2xl bg-white" /></div>
      <div v-else-if="error" class="rounded-2xl border border-gray-200 bg-white p-10 text-center">
        <p class="font-semibold">{{ error }}</p>
        <router-link :to="localized('/marketplace/products')" class="mt-4 inline-block text-sm font-semibold text-primary-700 hover:underline">{{ $t('market.backToMarket') }}</router-link>
      </div>

      <template v-else-if="listing">
        <Breadcrumbs :crumbs="crumbs" />
        <div class="grid gap-6 lg:grid-cols-3">
          <aside class="min-w-0 space-y-4 lg:order-last lg:sticky lg:top-24 lg:self-start">
            <div class="rounded-2xl border border-gray-200 bg-white p-5">
              <h1 class="text-2xl font-extrabold tracking-tight">{{ listing.title }}</h1>
              <p class="mt-1 text-sm text-gray-500">{{ categoryName }}<span v-if="listing.brand"> · {{ listing.brand }}</span></p>
              <p class="mt-4 text-3xl font-extrabold text-primary-700" data-testid="price">{{ price }}</p>
              <p v-if="listing.priceModel === 'RANGE' && listing.priceTo" class="text-sm text-gray-500">{{ $t('market.upTo', { price: `${listing.currency} ${Math.round(listing.priceTo).toLocaleString()}` }) }}</p>
              <p v-if="listing.priceModel !== 'ON_REQUEST'" class="text-xs text-gray-500">{{ listing.vatInclusive ? $t('market.vatIncl') : $t('market.vatExcl') }}</p>
              <p v-if="listing.kind === 'PRODUCT' && listing.stockQty != null" class="mt-2 text-sm font-semibold" :class="listing.stockQty > 0 ? 'text-green-700' : 'text-red-600'">{{ listing.stockQty > 0 ? $t('market.inStockQty', { n: Math.round(listing.stockQty), unit: listing.unit || '' }) : $t('market.outOfStock') }}</p>

              <div class="mt-5 flex flex-col gap-2">
                <button v-if="canOrderNow(listing)" type="button" class="btn btn-primary" data-testid="order-now" @click="orderNow"><span class="material-icons" aria-hidden="true">shopping_cart</span>{{ $t('orders.orderNow') }}</button>
                <button type="button" class="btn" :class="canOrderNow(listing) ? 'btn-secondary' : 'btn-primary'" data-testid="request-quote" @click="openQuote"><span class="material-icons" aria-hidden="true">request_quote</span>{{ $t('market.requestQuote') }}</button>
                <div class="grid grid-cols-2 gap-2">
                  <button type="button" class="btn btn-outline" :class="{ 'border-primary-500 text-primary-700': tray.has(listing.id) }" data-testid="compare-toggle" @click="onCompare">
                    <span class="material-icons" aria-hidden="true">{{ tray.has(listing.id) ? 'playlist_remove' : 'compare_arrows' }}</span>{{ tray.has(listing.id) ? $t('market.compareRemove') : $t('market.compareAdd') }}
                  </button>
                  <button type="button" class="btn btn-outline" data-testid="share" @click="share"><span class="material-icons" aria-hidden="true">{{ shared ? 'check' : 'ios_share' }}</span>{{ shared ? $t('market.linkCopiedShort') : $t('market.share') }}</button>
                  <ReportButton target-type="LISTING" :target-id="listing.slug || listing.id" :title="listing.title" />
                </div>
                <a href="#enquire" class="btn btn-ghost"><span class="material-icons" aria-hidden="true">mail_outline</span>{{ $t('market.enquire') }}</a>
              </div>
              <p v-if="notice" class="mt-2 text-xs text-amber-700" role="status">{{ notice }}</p>
            </div>

            <!-- Seller -->
            <div class="rounded-2xl border border-gray-200 bg-white p-5">
              <div class="flex items-center gap-3">
                <div class="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
                  <img v-if="listing.seller.logoUrl" :src="thumbUrl(listing.seller.logoUrl, 320)" :alt="listing.seller.name" class="h-full w-full object-contain" />
                  <span v-else class="material-icons text-2xl text-gray-300" aria-hidden="true">storefront</span>
                </div>
                <div class="min-w-0">
                  <router-link :to="localized(companyPath(listing.seller))" class="block truncate font-bold hover:underline">{{ listing.seller.name }}</router-link>
                  <p class="flex flex-wrap items-center gap-1.5 text-xs text-gray-500">
                    <VerifiedBadge :level="listing.seller.verificationLevel" size="sm" />
                    <span v-if="listing.seller.city">{{ listing.seller.city }}</span>
                    <span v-if="listing.seller.averageRating">· ★ {{ listing.seller.averageRating.toFixed(1) }} ({{ listing.seller.reviewCount }})</span>
                  </p>
                </div>
              </div>
              <p class="mt-3 text-xs text-gray-500">{{ $t('market.sellerStats', { views: listing.viewCount, enquiries: listing.enquiryCount }) }}</p>
            </div>

          </aside>
          <div class="min-w-0 space-y-6 lg:col-span-2">
            <!-- Gallery -->
            <section class="overflow-hidden rounded-2xl border border-gray-200 bg-white">
              <div class="relative aspect-[16/10] bg-gray-100">
                <button v-if="images.length" type="button" class="h-full w-full cursor-zoom-in" :aria-label="`Open photo ${activeImage + 1}`" data-testid="listing-photo-open" @click="viewerOpen = true">
                  <img :src="thumbUrl(images[activeImage].imageUrl, 1280)" :alt="listing.title" class="h-full w-full object-cover" />
                </button>
                <div v-else class="flex h-full items-center justify-center"><span class="material-icons !text-7xl text-gray-300" aria-hidden="true">{{ listing.kind === 'SERVICE' ? 'engineering' : 'inventory_2' }}</span></div>
                <span class="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-xs font-bold uppercase tracking-wide text-primary-900">{{ listing.kind === 'SERVICE' ? $t('market.service') : $t('market.product') }}</span>
                <SampleBadge v-if="listing.sample" class="absolute right-4 top-4" />
              </div>
              <div v-if="images.length > 1" class="flex gap-2 overflow-x-auto p-3">
                <button v-for="(img, i) in images" :key="img.id" type="button" class="h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2" :class="i === activeImage ? 'border-primary-500' : 'border-transparent'" @click="activeImage = i">
                  <img :src="thumbUrl(img.imageUrl, 320)" :alt="img.caption || ''" class="h-full w-full object-cover" />
                </button>
              </div>
            </section>
            <MediaViewer v-model:open="viewerOpen" v-model:start="activeImage" :items="images.map((i) => ({ url: i.imageUrl, caption: i.caption || '' }))" :title="listing.title" />

            <!-- Tabs -->
            <section class="rounded-2xl border border-gray-200 bg-white">
              <div class="flex gap-1 overflow-x-auto border-b border-gray-200 px-2" role="tablist">
                <button v-for="tab in tabs" :key="tab.key" type="button" role="tab" :aria-selected="activeTab === tab.key" class="whitespace-nowrap px-4 py-3 text-sm font-semibold" :class="activeTab === tab.key ? 'border-b-2 border-primary-600 text-primary-800' : 'text-gray-500 hover:text-gray-800'" @click="activeTab = tab.key">{{ tab.label }}</button>
              </div>
              <div class="p-5">
                <div v-show="activeTab === 'specs'">
                  <table v-if="specRows.length" class="w-full table-fixed break-words text-sm" data-testid="spec-table">
                    <tbody>
                      <tr v-for="row in specRows" :key="row.key" class="border-b border-gray-100 last:border-0">
                        <th class="w-1/3 py-2 pe-3 text-left font-medium text-gray-500">{{ row.label }}</th>
                        <td class="py-2 font-semibold text-gray-900">{{ row.value }}</td>
                      </tr>
                    </tbody>
                  </table>
                  <p v-else class="text-sm text-gray-500">{{ $t('market.noSpecs') }}</p>
                </div>
                <div v-show="activeTab === 'description'" class="prose prose-sm max-w-none whitespace-pre-line text-gray-700">{{ description || $t('market.noDescription') }}</div>
                <div v-show="activeTab === 'delivery'" class="space-y-2 text-sm text-gray-700">
                  <p v-if="listing.kind === 'PRODUCT'"><strong>{{ $t('market.deliveryAreas') }}:</strong> {{ listing.deliveryAreas.length ? listing.deliveryAreas.join(', ') : $t('market.deliveryAsk') }}</p>
                  <p v-else><strong>{{ $t('market.serviceArea') }}:</strong> {{ listing.serviceArea || $t('market.deliveryAsk') }}</p>
                  <p v-if="listing.leadTimeDays != null"><strong>{{ $t('market.leadTime') }}:</strong> {{ $t('market.leadDays', { n: listing.leadTimeDays }) }}</p>
                  <p v-if="listing.kind === 'PRODUCT' && listing.deliveryFee != null" data-testid="delivery-fee-line"><strong>{{ $t('market.deliveryFee') }}:</strong> {{ Number(listing.deliveryFee) === 0 ? $t('market.deliveryFree') : `${Number(listing.deliveryFee).toLocaleString()} ${listing.currency}` }}</p>
                  <p v-if="listing.kind === 'PRODUCT' && listing.deliveryDays != null" data-testid="delivery-days-line"><strong>{{ $t('market.deliveryTime') }}:</strong> {{ $t('market.deliveryUpTo', { n: listing.deliveryDays }) }}</p>
                  <p v-if="listing.kind === 'PRODUCT' && listing.returnPolicy" data-testid="return-line"><strong>{{ $t('market.returns') }}:</strong> {{ returnText }}</p>
                  <p v-if="listing.kind === 'PRODUCT' && listing.returnPolicy?.notes" class="text-gray-500">{{ listing.returnPolicy.notes }}</p>
                  <p v-if="listing.minOrderQty"><strong>{{ $t('market.minOrder') }}:</strong> {{ listing.minOrderQty }} {{ listing.unit }}</p>
                  <p><strong>{{ $t('market.vat') }}:</strong> {{ listing.vatInclusive ? $t('market.vatIncl') : $t('market.vatExcl') }}</p>
                </div>
                <div v-show="activeTab === 'scope'" class="space-y-4 text-sm text-gray-700" data-testid="scope-tab">
                  <div v-if="listing.scopeOfWork">
                    <h3 class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('market.scopeOfWork') }}</h3>
                    <p class="mt-1 whitespace-pre-line">{{ listing.scopeOfWork }}</p>
                  </div>
                  <div v-if="listing.deliverables">
                    <h3 class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('market.deliverables') }}</h3>
                    <p class="mt-1 whitespace-pre-line">{{ listing.deliverables }}</p>
                  </div>
                  <dl class="grid gap-3 sm:grid-cols-3">
                    <div v-if="listing.professionalLicence"><dt class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('market.professionalLicence') }}</dt><dd class="font-semibold text-gray-900">{{ listing.professionalLicence }}</dd></div>
                    <div v-if="listing.yearsExperience != null"><dt class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('market.yearsExperience') }}</dt><dd class="font-semibold text-gray-900">{{ $t('market.yearsValue', { n: listing.yearsExperience }) }}</dd></div>
                    <div v-if="listing.portfolioUrl"><dt class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('market.portfolio') }}</dt><dd><a :href="listing.portfolioUrl" target="_blank" rel="noopener" class="font-semibold text-primary-700 hover:underline">{{ portfolioHost }}</a></dd></div>
                  </dl>
                </div>
                <div v-show="activeTab === 'drawings'" data-testid="drawings-tab">
                  <div v-if="imageDocs.length" class="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <button v-for="(d, i) in imageDocs" :key="d.id" type="button" class="group overflow-hidden rounded-xl border border-gray-200 bg-gray-50 text-start" data-testid="drawing-open" @click="drawingStart = i; drawingOpen = true">
                      <img :src="thumbUrl(d.url, 640)" :alt="d.caption || d.fileName" class="aspect-[4/3] w-full object-cover transition group-hover:scale-105" loading="lazy" />
                      <p class="truncate px-2 py-1.5 text-xs font-medium text-gray-700">{{ d.caption || d.fileName }}</p>
                    </button>
                  </div>
                  <MediaViewer v-model:open="drawingOpen" v-model:start="drawingStart" :items="imageDocs.map((d) => ({ url: d.url, caption: d.caption || d.fileName || '' }))" :title="listing.title" />
                  <ul v-if="fileDocs.length" class="mt-3 divide-y divide-gray-100 rounded-xl border border-gray-200">
                    <li v-for="d in fileDocs" :key="d.id">
                      <a :href="mediaUrl(d.url)" target="_blank" rel="noopener" class="flex items-center gap-3 px-3 py-2.5 text-sm hover:bg-violet-50">
                        <span class="material-icons !text-xl text-primary-600" aria-hidden="true">{{ docExt(d) === 'pdf' ? 'picture_as_pdf' : docExt(d) === 'zip' ? 'folder_zip' : 'architecture' }}</span>
                        <span class="min-w-0 flex-1 truncate font-medium text-gray-900">{{ d.caption || d.fileName }}</span>
                        <span class="text-xs uppercase text-gray-400">{{ docExt(d) }}</span>
                        <span class="text-xs font-semibold text-primary-700">{{ $t('market.download') }}</span>
                      </a>
                    </li>
                  </ul>
                </div>
                <div v-show="activeTab === 'history'" class="overflow-x-auto">
                  <PriceHistoryChart :points="history" :currency="listing.currency" />
                </div>
              </div>
            </section>

            <!-- More from seller -->
            <section v-if="more.length" class="rounded-2xl border border-gray-200 bg-white p-5">
              <h2 class="text-lg font-bold">{{ $t('market.moreFrom', { seller: listing.seller.name }) }}</h2>
              <div class="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <MarketListingCard v-for="l in more" :key="l.id" :listing="l" :compare="false" />
              </div>
            </section>
            <div id="enquire" class="rounded-2xl border border-gray-200 bg-white p-5">
              <p class="text-xs font-semibold uppercase tracking-wide text-primary-600">{{ $t('enquiry.eyebrow') }}</p>
              <h2 class="mt-1 text-lg font-extrabold tracking-tight">{{ listing.kind === 'SERVICE' || listing.priceModel === 'ON_REQUEST' ? $t('market.requestQuoteTitle') : $t('market.enquireTitle') }}</h2>
              <p class="mt-1 text-sm text-gray-500">{{ $t('market.enquireSubtitle', { seller: listing.seller.name }) }}</p>
              <div class="mt-4">
                <ListingEnquiryForm :listing-id="listing.id" :subject-title="listing.title" :company-name="listing.seller.name" source="listing-page" />
              </div>
            </div>
          </div>
        </div>
      </template>
    </div>
    <CompareTray />
    <AccountSheet :open="accountOpen" :title="$t('accountSheet.title')" :subtitle="$t('accountSheet.subtitle')" @close="accountOpen = false" @authenticated="onAuthenticated" />
    <QuoteRequestSheet v-if="quoteOpen && listing" :listing="listing" @close="quoteOpen = false" />
  </div>
</template>

<script setup>
import ReportButton from '@/shared/components/ReportButton.vue'
import { companyPath } from '@/shared/publicPaths'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useHead } from '@unhead/vue'
import { mediaUrl, thumbUrl } from '@/shared/api/client'
import MediaViewer from '@/shared/components/MediaViewer.vue'
import { VerifiedBadge } from '@/shared/components'
import Breadcrumbs from '@/shared/components/Breadcrumbs.vue'
import SampleBadge from '@/shared/components/SampleBadge.vue'
import ListingEnquiryForm from '@/features/enquiry/components/ListingEnquiryForm.vue'
import { useDynamicSeo } from '@/shared/composables/useDynamicSeo'
import { getPublicSiteUrl } from '@/utils/seo'
import { marketApi, priceLabel, canOrderNow } from '../api/market.api'
import { useAuthStore } from '@/features/auth'
import QuoteRequestSheet from '../components/QuoteRequestSheet.vue'
import AccountSheet from '@/features/auth/components/AccountSheet.vue'
import { useCompareTray } from '../composables/useCompareTray'
import MarketListingCard from '../components/MarketListingCard.vue'
import CompareTray from '../components/CompareTray.vue'
import PriceHistoryChart from '../components/PriceHistoryChart.vue'

const route = useRoute()
const router = useRouter()
const { t, locale } = useI18n()
const tray = useCompareTray()
const auth = useAuthStore()
const quoteOpen = ref(false)
const accountOpen = ref(false)
const shared = ref(false)
/** What to do once the visitor has signed in through the account sheet. */
let afterAuth = null

function requireAccount(then) {
  if (auth.isAuthenticated) {
    then()
    return
  }
  afterAuth = then
  accountOpen.value = true
}
function onAuthenticated() {
  accountOpen.value = false
  const run = afterAuth
  afterAuth = null
  if (run) run()
}
function openQuote() {
  requireAccount(() => (quoteOpen.value = true))
}
function orderNow() {
  requireAccount(() => router.push(localized(`/marketplace/orders/new?listing=${listing.value.slug}`)))
}

const listing = ref(null)
const categories = ref([])
const history = ref([])
const more = ref([])
const loading = ref(true)
const error = ref('')
const activeImage = ref(0)
const viewerOpen = ref(false)
const drawingOpen = ref(false)
const drawingStart = ref(0)
const activeTab = ref('specs')
const notice = ref('')

const images = computed(() => listing.value?.images || [])
const price = computed(() => (listing.value ? priceLabel(listing.value, t) : ''))
const categoryName = computed(() => (locale.value === 'am' && listing.value?.categoryNameAm) || listing.value?.categoryNameEn || '')
const description = computed(() => (locale.value === 'am' && listing.value?.descriptionAm) || listing.value?.descriptionEn || '')
const category = computed(() => categories.value.flatMap((g) => g.children).find((c) => c.id === listing.value?.categoryId))
const specRows = computed(() => {
  if (!listing.value) return []
  const defs = category.value?.attributes || []
  const rows = []
  for (const d of defs) {
    const v = listing.value.attributes?.[d.key]
    if (v === undefined || v === null || v === '') continue
    rows.push({ key: d.key, label: (locale.value === 'am' && d.labelAm) || d.labelEn, value: d.type === 'BOOLEAN' ? (String(v) === 'true' ? t('common.yes') : t('common.no')) : `${v}${d.unit ? ' ' + d.unit : ''}` })
  }
  for (const [k, v] of Object.entries(listing.value.attributes || {})) if (!defs.some((d) => d.key === k)) rows.push({ key: k, label: k, value: String(v) })
  if (listing.value.unit) rows.push({ key: '_unit', label: t('market.unit'), value: listing.value.unit })
  return rows
})
const documents = computed(() => listing.value?.documents || [])
const IMAGE_EXT = ['png', 'jpg', 'jpeg', 'webp', 'svg']
function docExt(d) {
  const n = d.fileName || ''
  return n.includes('.') ? n.slice(n.lastIndexOf('.') + 1).toLowerCase() : ''
}
const imageDocs = computed(() => documents.value.filter((d) => IMAGE_EXT.includes(docExt(d))))
const fileDocs = computed(() => documents.value.filter((d) => !IMAGE_EXT.includes(docExt(d))))
const hasScope = computed(() => {
  const l = listing.value
  return Boolean(l && (l.scopeOfWork || l.deliverables || l.professionalLicence || l.yearsExperience != null || l.portfolioUrl))
})
const portfolioHost = computed(() => {
  try {
    return new URL(listing.value?.portfolioUrl || '').host
  } catch {
    return listing.value?.portfolioUrl || ''
  }
})
const tabs = computed(() => {
  const service = listing.value?.kind === 'SERVICE'
  const list = [
    { key: 'specs', label: t('market.tabs.specs') },
    ...(hasScope.value ? [{ key: 'scope', label: t('market.tabs.scope') }] : []),
    ...(documents.value.length ? [{ key: 'drawings', label: service ? t('market.tabs.drawings') : t('market.tabs.documents') }] : []),
    { key: 'description', label: t('market.tabs.description') },
    { key: 'delivery', label: service ? t('market.tabs.coverage') : t('market.tabs.delivery') },
    { key: 'history', label: t('market.tabs.priceHistory') }
  ]
  return list
})
const crumbs = computed(() => [
  { name: t('nav.marketplace'), path: localized('/marketplace') },
  { name: listing.value?.kind === 'SERVICE' ? t('market.services') : t('market.products'), path: localized(listing.value?.kind === 'SERVICE' ? '/marketplace/services' : '/marketplace/products') },
  { name: categoryName.value, path: localized(`${listing.value?.kind === 'SERVICE' ? '/marketplace/services' : '/marketplace/products'}?category=${listing.value?.categorySlug}`) },
  { name: listing.value?.title || '' }
])

function localized(p) {
  return `${locale.value === 'am' ? '/am' : ''}${p}`
}

useDynamicSeo(computed(() => ({
  title: listing.value ? `${listing.value.title} - ${listing.value.seller.name} | Ethio Build Connect` : 'Ethio Build Connect',
  description: listing.value ? `${price.value}. ${description.value || categoryName.value}` : '',
  imageUrl: images.value[0]?.imageUrl,
  pagePath: route.path
})))

// A product with neither a price nor reviews ("price on request") is not marked up as a Product:
// Google requires offers, a review or an aggregateRating and reports each one without as an error
// in Product snippets. The same rule as the crawler page (SeoJsonLd.listing).
const hasProductMarkup = computed(() => {
  const l = listing.value
  if (!l) return false
  return l.kind === 'SERVICE' || Boolean(l.unitPrice || l.priceFrom) || (Number(l.ratingCount) > 0 && l.ratingAvg != null)
})

useHead(computed(() => ({
  script: hasProductMarkup.value
    ? [{
        type: 'application/ld+json',
        children: JSON.stringify({
          '@context': 'https://schema.org',
          '@type': listing.value.kind === 'SERVICE' ? 'Service' : 'Product',
          name: listing.value.title,
          description: description.value || undefined,
          image: images.value.map((i) => `${getPublicSiteUrl()}${i.imageUrl}`),
          brand: listing.value.brand ? { '@type': 'Brand', name: listing.value.brand } : undefined,
          [listing.value.kind === 'SERVICE' ? 'provider' : 'manufacturer']: { '@type': 'Organization', name: listing.value.seller.name },
          offers: listing.value.unitPrice || listing.value.priceFrom
            ? { '@type': 'Offer', priceCurrency: listing.value.currency, price: listing.value.unitPrice ?? listing.value.priceFrom, availability: listing.value.stockQty === 0 ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock', url: `${getPublicSiteUrl()}${route.path}`, ...productOfferExtras(listing.value) }
            : undefined
        })
      }]
    : []
})))

/** Return policy and delivery details, product offers only; mirrors what the crawler page publishes. */
function productOfferExtras(l) {
  if (l.kind === 'SERVICE') return {}
  const rp = l.returnPolicy
  const finite = rp?.type === 'FINITE_WINDOW' && rp.windowDays
  const out = {
    hasMerchantReturnPolicy: finite
      ? { '@type': 'MerchantReturnPolicy', applicableCountry: 'ET', returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow', merchantReturnDays: rp.windowDays, returnFees: rp.fees === 'FREE' ? 'https://schema.org/FreeReturn' : 'https://schema.org/ReturnShippingFees' }
      : { '@type': 'MerchantReturnPolicy', applicableCountry: 'ET', returnPolicyCategory: 'https://schema.org/MerchantReturnNotPermitted' }
  }
  // A rate and a transit time are published only when the seller stated them; otherwise
  // delivery is quoted per order and the markup says nothing about it.
  const days = (max) => ({ '@type': 'QuantitativeValue', minValue: 0, maxValue: max, unitCode: 'DAY' })
  if (l.deliveryAreas?.length || l.leadTimeDays != null || l.deliveryFee != null || l.deliveryDays != null) {
    out.shippingDetails = {
      '@type': 'OfferShippingDetails',
      ...(l.deliveryFee != null ? { shippingRate: { '@type': 'MonetaryAmount', value: String(Number(l.deliveryFee)), currency: l.currency } } : {}),
      shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'ET' },
      ...(l.leadTimeDays != null || l.deliveryDays != null
        ? { deliveryTime: { '@type': 'ShippingDeliveryTime', ...(l.leadTimeDays != null ? { handlingTime: days(l.leadTimeDays) } : {}), ...(l.deliveryDays != null ? { transitTime: days(l.deliveryDays) } : {}) } }
        : {})
    }
  }
  return out
}

const returnText = computed(() => {
  const rp = listing.value?.returnPolicy
  if (rp?.type === 'FINITE_WINDOW' && rp.windowDays) return t(rp.fees === 'FREE' ? 'market.returnsFree' : 'market.returnsPaid', { n: rp.windowDays })
  return t('market.returnsNone')
})

async function load() {
  loading.value = true
  error.value = ''
  try {
    const [l, cats] = await Promise.all([marketApi.detail(String(route.params.slug)), marketApi.categories().catch(() => [])])
    listing.value = l
    categories.value = cats
    activeImage.value = 0
    tray.remember([l])
    marketApi.priceHistory(l.id).then((h) => (history.value = h)).catch(() => (history.value = []))
    marketApi.byOrganization(l.seller.id).then((rows) => (more.value = rows.filter((r) => r.id !== l.id).slice(0, 3))).catch(() => (more.value = []))
  } catch (e) {
    error.value = e?.response?.status === 404 ? t('market.notFound') : e?.response?.data?.message || t('market.loadError')
  } finally {
    loading.value = false
  }
}

function onCompare() {
  const r = tray.toggle(listing.value)
  notice.value = r === 'full' ? t('market.compareFull') : r === 'otherCategory' ? t('market.compareOtherCategory') : ''
  if (notice.value) setTimeout(() => (notice.value = ''), 3500)
}

async function share() {
  const url = `${getPublicSiteUrl()}${route.path}`
  try {
    if (navigator.share) await navigator.share({ title: listing.value.title, url })
    else {
      await navigator.clipboard.writeText(url)
      shared.value = true
      notice.value = t('market.linkCopied')
      setTimeout(() => {
        notice.value = ''
        shared.value = false
      }, 2500)
    }
  } catch {
    /* user dismissed */
  }
}

watch(() => route.params.slug, load)
onMounted(load)
</script>
