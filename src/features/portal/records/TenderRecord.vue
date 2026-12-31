<template>
  <RecordShell :loading="loading" :error="error" :kind="$t('record.kinds.tender')" :title="tender?.title" :subtitle="tender?.reference" :status="tender?.status" testid="tender-record">
    <template v-if="actions.length" #actions>
      <router-link v-for="a in actions" :key="a.key" :to="a.to" class="btn btn-outline btn-sm" :data-testid="`record-action-${a.key}`">{{ a.label }}</router-link>
    </template>
    <p v-if="bidReason" class="rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-600" data-testid="record-bid-reason">{{ bidReason }}</p>
    <RecordFacts :items="facts" />
    <RecordSection v-if="scope" :title="$t('record.scope')"><p class="whitespace-pre-line">{{ scope }}</p></RecordSection>
    <RecordSection v-if="(tender.documents || []).length" :title="$t('record.documents')">
      <ul class="space-y-1">
        <li v-for="d in tender.documents" :key="d.id || d.url"><a :href="d.url" target="_blank" rel="noopener" class="font-semibold text-primary-700 hover:underline">{{ d.caption || d.fileName || d.url }}</a></li>
      </ul>
    </RecordSection>
    <RecordSection v-if="tender.developer" :title="$t('record.developer')">
      <router-link :to="companyPath(tender.developer)" class="font-semibold text-primary-700 hover:underline" data-testid="record-company">{{ tender.developer.name }}</router-link>
    </RecordSection>
  </RecordShell>
</template>

<script setup>
import { companyPath } from '@/shared/publicPaths'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { tenderApi } from '@/features/market/api/tender.api'
import { useAuthStore } from '@/features/auth'
import { pendingJoinRequest } from '@/features/workspace/pendingMembership'
import RecordShell from './RecordShell.vue'
import RecordFacts from './RecordFacts.vue'
import RecordSection from './RecordSection.vue'
import { moneyAction } from '@/features/ledger/moneyLink'

/** A tender as the portals read it. */
const props = defineProps({ recordId: { type: String, required: true }, portal: { type: String, default: 'workspace' } })
const auth = useAuthStore()
const { t, locale } = useI18n()

const tender = ref(null)
const loading = ref(true)
const error = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    tender.value = await tenderApi.detail(props.recordId)
  } catch (e) {
    error.value = e?.response?.data?.message || t('record.loadFailed')
  } finally {
    loading.value = false
  }
}
watch(() => props.recordId, load, { immediate: true })

const am = computed(() => String(locale.value || '').startsWith('am'))
const admin = computed(() => props.portal === 'admin')
const scope = computed(() => (am.value && tender.value?.scopeAm) || tender.value?.scopeEn || '')
const day = (v) => (v ? new Date(v).toLocaleDateString() : '')
const facts = computed(() => {
  const x = tender.value
  if (!x) return []
  const budget = x.budgetVisible && (x.budgetMin || x.budgetMax) ? [x.budgetMin, x.budgetMax].filter(Boolean).map((n) => `${x.currency} ${Math.round(n).toLocaleString()}`).join(' – ') : ''
  return [
    { label: t('record.fields.category'), value: (am.value && x.categoryNameAm) || x.categoryNameEn },
    { label: t('record.fields.deadline'), value: day(x.submissionDeadline) },
    { label: t('record.fields.location'), value: [x.siteLocation, x.region].filter(Boolean).join(', ') },
    { label: t('record.fields.budget'), value: budget },
    { label: t('record.fields.evaluation'), value: x.evaluationMethod },
    { label: t('record.fields.bids'), value: x.bidCount },
    { label: t('record.fields.awardedTo'), value: x.awardedTo }
  ]
})
// Waiting for the company admin's approval: shown, nothing can be changed.
const readOnly = computed(() => !!pendingJoinRequest.value)
const actions = computed(() => {
  const x = tender.value
  if (!x) return []
  if (admin.value) return [{ key: 'admin', to: '/admin/marketplace', label: t('record.actions.manageInAdmin') }, moneyAction(auth, props.portal, 'TENDER', x.id)].filter(Boolean)
  if (x.eligibility?.owner) return [{ key: 'manage', to: `/workspace/my-tenders/${x.id}`, label: t('record.actions.manageTender') }]
  if (x.eligibility?.canBid && !readOnly.value) return [{ key: 'bid', to: `/workspace/bids/${x.id}`, label: t('record.actions.placeBid') }]
  if (x.myBid) return [{ key: 'my-bid', to: `/workspace/bids/${x.id}`, label: t('record.actions.viewMyBid') }]
  return []
})
/** Why this company cannot bid, when it cannot (the server says). Not shown to an admin or the owner. */
const bidReason = computed(() => {
  const e = tender.value?.eligibility
  return !admin.value && e && !e.owner && !e.canBid && !tender.value.myBid ? e.reason || '' : ''
})
</script>
