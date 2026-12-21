<template>
  <router-link :to="to" class="hover-lift flex flex-col rounded-2xl border border-gray-200 bg-white p-5 hover:border-primary-300" :data-testid="`tender-${tender.id}`">
    <div class="flex items-start justify-between gap-2">
      <p class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ tender.reference }}</p>
      <TenderStatusBadge :status="tender.status" :deadline="tender.submissionDeadline" :bids="tender.bidCount ?? null" />
    </div>
    <h3 class="mt-2 line-clamp-2 text-lg font-bold">{{ tender.title }}</h3>
    <p class="mt-1 flex items-center gap-1 text-sm text-gray-600">{{ tender.developer.name }} <VerifiedBadge :level="tender.developer.verificationLevel" size="sm" /></p>
    <p class="mt-1 text-xs text-gray-500">{{ categoryName }}<span v-if="tender.region"> · {{ tender.region }}</span></p>
    <div class="mt-3 flex flex-1 flex-wrap items-end justify-between gap-2 text-sm">
      <div>
        <p class="text-xs text-gray-500">{{ $t('tender.budget') }}</p>
        <p class="font-semibold">{{ budget || $t('tender.budgetUndisclosed') }}</p>
      </div>
      <div class="text-right">
        <p class="text-xs text-gray-500">{{ $t('tender.deadline') }}</p>
        <p class="font-semibold" :class="days != null && days <= 3 && days > 0 ? 'text-amber-700' : ''">{{ deadlineLabel }}</p>
      </div>
    </div>
    <p v-if="tender.eligibility?.invited" class="mt-3 inline-flex w-fit items-center gap-1 rounded-full bg-primary-50 px-2.5 py-0.5 text-[11px] font-bold text-primary-700"><span class="material-icons !text-[14px]" aria-hidden="true">mail</span>{{ $t('tender.invitedRibbon') }}</p>
    <p v-else-if="tender.openedAt && tender.bidCount" class="mt-3 text-xs text-gray-500">{{ $t('tender.bidCount', { n: tender.bidCount }) }}</p>
  </router-link>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { VerifiedBadge } from '@/shared/components'
import { budgetLabel, daysUntil } from '../api/tender.api'
import TenderStatusBadge from './TenderStatusBadge.vue'

const props = defineProps({ tender: { type: Object, required: true }, to: { type: [String, Object], required: true } })
const { t, locale } = useI18n()
const categoryName = computed(() => (locale.value === 'am' && props.tender.categoryNameAm) || props.tender.categoryNameEn)
const budget = computed(() => budgetLabel(props.tender))
const days = computed(() => daysUntil(props.tender.submissionDeadline))
const deadlineLabel = computed(() => {
  if (!props.tender.submissionDeadline) return '—'
  const d = days.value
  if (props.tender.status !== 'OPEN' || d == null || d <= 0) return new Date(props.tender.submissionDeadline).toLocaleDateString()
  return d < 1 ? t('tender.closesHours', { n: Math.max(1, Math.round(d * 24)) }) : t('tender.closesDays', { n: Math.ceil(d) })
})
</script>
