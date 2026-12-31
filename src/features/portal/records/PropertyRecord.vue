<template>
  <RecordShell :loading="loading" :error="error" :kind="$t('record.kinds.property')" :title="property?.title" :subtitle="place" :status="property?.status" testid="property-record">
    <template v-if="actions.length || canCredit" #actions>
      <router-link v-for="a in actions" :key="a.key" :to="a.to" class="btn btn-outline btn-sm" :data-testid="`record-action-${a.key}`">{{ a.label }}</router-link>
      <button v-if="canCredit" type="button" class="btn btn-outline btn-sm" data-testid="record-action-credit" @click="creditOpen = true">{{ $t('record.actions.propertyCredit') }}</button>
    </template>
    <RecordGallery :images="images" />
    <RecordFacts :items="facts" />
    <RecordSection v-if="property.description" :title="$t('record.description')"><p class="whitespace-pre-line">{{ property.description }}</p></RecordSection>
    <RecordSection v-if="property.realEstateCompanyId" :title="$t('record.company')">
      <router-link :to="companyPath(property.realEstateCompanyId)" class="font-semibold text-primary-700 hover:underline" data-testid="record-company">{{ property.realEstateCompanyName || $t('record.openCompany') }}</router-link>
    </RecordSection>
    <PropertyLoanLinkModal :show="creditOpen" :property-id="property.id" :property-label="`${property.title} (${property.city}, ${property.country})`" :title="$t('record.actions.propertyCredit')" @close="creditOpen = false" />
  </RecordShell>
</template>

<script setup>
import { companyPath } from '@/shared/publicPaths'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import api, { mediaUrl } from '@/shared/api/client'
import { formatPrice } from '@/shared/utils'
import { useAuthStore } from '@/features/auth'
import PropertyLoanLinkModal from '@/features/banking/components/PropertyLoanLinkModal.vue'
import { pendingJoinRequest } from '@/features/workspace/pendingMembership'
import RecordShell from './RecordShell.vue'
import RecordFacts from './RecordFacts.vue'
import RecordGallery from './RecordGallery.vue'
import RecordSection from './RecordSection.vue'
import { moneyAction } from '@/features/ledger/moneyLink'

/** A property as the portals read it: its facts, and what this portal can do with it. */
const props = defineProps({ recordId: { type: String, required: true }, portal: { type: String, default: 'workspace' } })
const { t } = useI18n()
const auth = useAuthStore()

const property = ref(null)
const loading = ref(true)
const error = ref('')
const creditOpen = ref(false)

async function load() {
  loading.value = true
  error.value = ''
  try {
    property.value = (await api.get(`/properties/${props.recordId}`)).data
  } catch (e) {
    error.value = e?.response?.data?.message || t('record.loadFailed')
  } finally {
    loading.value = false
  }
}
watch(() => props.recordId, load, { immediate: true })

const admin = computed(() => props.portal === 'admin')
const mine = computed(() => !!property.value && !!auth.user?.organizationId && property.value.realEstateCompanyId === auth.user.organizationId)
const place = computed(() => [property.value?.address, property.value?.city, property.value?.country].filter(Boolean).join(', '))
const images = computed(() => (property.value?.images || []).map((i) => ({ src: mediaUrl(i.imageUrl), alt: property.value.title })))
const facts = computed(() => {
  const p = property.value || {}
  return [
    { label: t('record.fields.priceEtb'), value: p.priceETB ? formatPrice(p.priceETB, 'ETB') : '' },
    { label: t('record.fields.priceUsd'), value: p.priceUSD ? formatPrice(p.priceUSD, 'USD') : '' },
    { label: t('record.fields.category'), value: p.category },
    { label: t('record.fields.type'), value: p.type },
    { label: t('record.fields.bedrooms'), value: p.bedrooms },
    { label: t('record.fields.bathrooms'), value: p.bathrooms },
    { label: t('record.fields.area'), value: p.area ? `${p.area} m²` : '' },
    { label: t('record.fields.floor'), value: p.floorNumber != null && p.totalFloors ? `${p.floorNumber} / ${p.totalFloors}` : p.floorNumber },
    { label: t('record.fields.construction'), value: p.constructionStatus ? `${p.constructionStatus}${p.constructionPercentage != null ? ` · ${p.constructionPercentage}%` : ''}` : '' }
  ]
})
// Waiting for the company admin's approval: shown, nothing can be changed.
const readOnly = computed(() => !!pendingJoinRequest.value)
/** Creating a credit against a property: the seller's side and the admin, never a visitor. */
const canCredit = computed(() => !!property.value && !readOnly.value && (admin.value || auth.hasRole('REALTOR')))
const actions = computed(() => {
  const p = property.value
  if (!p) return []
  const out = []
  if (admin.value) out.push({ key: 'admin', to: '/admin/properties', label: t('record.actions.manageInAdmin') })
  else if (mine.value) out.push({ key: 'manage', to: '/workspace/properties', label: t('record.actions.manageMine') })
  else if (!readOnly.value && auth.hasRole('BUYER') && p.category === 'FOR_SALE' && p.status === 'AVAILABLE') out.push({ key: 'buy', to: `/marketplace/properties/${p.id}/purchase`, label: t('record.actions.buy') })
  const money = moneyAction(auth, props.portal, 'PROPERTY', p.id)
  if (money) out.push(money)
  return out
})
</script>
