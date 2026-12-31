<template>
  <RecordShell :loading="loading" :error="error" :kind="listing?.kind === 'SERVICE' ? $t('record.kinds.service') : $t('record.kinds.product')" :title="listing?.title" :subtitle="category" :status="listing?.status" testid="listing-record">
    <template v-if="actions.length || canQuote" #actions>
      <router-link v-for="a in actions" :key="a.key" :to="a.to" class="btn btn-outline btn-sm" :data-testid="`record-action-${a.key}`">{{ a.label }}</router-link>
      <button v-if="canQuote" type="button" class="btn btn-outline btn-sm" data-testid="record-action-quote" @click="quoteOpen = true">{{ $t('record.actions.requestQuote') }}</button>
    </template>
    <RecordGallery :images="images" />
    <RecordFacts :items="facts" />
    <RecordSection v-if="description" :title="$t('record.description')"><p class="whitespace-pre-line">{{ description }}</p></RecordSection>
    <RecordSection v-if="listing.seller" :title="$t('record.seller')">
      <router-link :to="companyPath(listing.seller)" class="font-semibold text-primary-700 hover:underline" data-testid="record-company">{{ listing.seller.name }}</router-link>
      <span v-if="listing.seller.city" class="text-gray-500"> · {{ listing.seller.city }}</span>
    </RecordSection>
    <QuoteRequestSheet v-if="quoteOpen" :listing="listing" @close="quoteOpen = false" />
  </RecordShell>
</template>

<script setup>
import { companyPath } from '@/shared/publicPaths'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { mediaUrl } from '@/shared/api/client'
import { useAuthStore } from '@/features/auth'
import { marketApi, priceLabel, canOrderNow } from '@/features/market/api/market.api'
import QuoteRequestSheet from '@/features/market/components/QuoteRequestSheet.vue'
import { pendingJoinRequest } from '@/features/workspace/pendingMembership'
import RecordShell from './RecordShell.vue'
import RecordFacts from './RecordFacts.vue'
import RecordGallery from './RecordGallery.vue'
import RecordSection from './RecordSection.vue'
import { moneyAction } from '@/features/ledger/moneyLink'

/** A product or service listing as the portals read it. */
const props = defineProps({ recordId: { type: String, required: true }, portal: { type: String, default: 'workspace' } })
const { t, locale } = useI18n()
const auth = useAuthStore()

const listing = ref(null)
const loading = ref(true)
const error = ref('')
const quoteOpen = ref(false)

async function load() {
  loading.value = true
  error.value = ''
  try {
    listing.value = await marketApi.detail(props.recordId)
  } catch (e) {
    error.value = e?.response?.data?.message || t('record.loadFailed')
  } finally {
    loading.value = false
  }
}
watch(() => props.recordId, load, { immediate: true })

const am = computed(() => String(locale.value || '').startsWith('am'))
const admin = computed(() => props.portal === 'admin')
const mine = computed(() => !!listing.value?.seller?.id && listing.value.seller.id === auth.user?.organizationId)
const category = computed(() => (am.value && listing.value?.categoryNameAm) || listing.value?.categoryNameEn || '')
const description = computed(() => (am.value && listing.value?.descriptionAm) || listing.value?.descriptionEn || '')
const images = computed(() => (listing.value?.images || []).map((i) => ({ src: mediaUrl(i.imageUrl), alt: i.caption || listing.value.title })))
const facts = computed(() => {
  const l = listing.value
  if (!l) return []
  return [
    { label: t('record.fields.price'), value: priceLabel(l, t) },
    { label: t('record.fields.unit'), value: l.unit },
    { label: t('record.fields.brand'), value: l.brand },
    { label: t('record.fields.minOrder'), value: l.minOrderQty },
    { label: t('record.fields.stock'), value: l.stockQty },
    { label: t('record.fields.leadTime'), value: l.leadTimeDays != null ? t('record.days', { n: l.leadTimeDays }) : '' },
    { label: t('record.fields.serviceArea'), value: l.serviceArea || (l.deliveryAreas || []).join(', ') }
  ]
})
// Waiting for the company admin's approval: shown, nothing can be changed.
const readOnly = computed(() => !!pendingJoinRequest.value)
/** A company or buyer in the workspace can buy what another company sells; an admin only reads. */
const buyer = computed(() => !admin.value && !mine.value && !!listing.value)
const canQuote = computed(() => buyer.value && !readOnly.value)
const actions = computed(() => {
  const l = listing.value
  if (!l) return []
  if (admin.value) return [{ key: 'admin', to: `/admin/marketplace/listings/${l.id}`, label: t('record.actions.manageInAdmin') }, moneyAction(auth, props.portal, 'MARKET_LISTING', l.id)].filter(Boolean)
  if (readOnly.value) return []
  if (mine.value) return [{ key: 'edit', to: `/workspace/marketplace/listings/${l.id}`, label: t('common.edit') }]
  return canOrderNow(l) ? [{ key: 'order', to: `/marketplace/orders/new?listing=${l.slug}`, label: t('record.actions.order') }] : []
})
</script>
