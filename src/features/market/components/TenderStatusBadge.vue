<template>
  <span class="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold" :class="cls" :data-testid="`tender-status-${status}`">{{ label }}</span>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { daysUntil } from '../api/tender.api'

const props = defineProps({ status: { type: String, required: true }, deadline: { type: String, default: null } })
const { t } = useI18n()
const closingSoon = computed(() => {
  const d = daysUntil(props.deadline)
  return props.status === 'OPEN' && d != null && d > 0 && d <= 3
})
const label = computed(() => (closingSoon.value ? t('tender.status.CLOSING_SOON') : t(`tender.status.${props.status}`)))
const cls = computed(() => {
  if (closingSoon.value) return 'bg-amber-100 text-amber-800'
  return {
    DRAFT: 'bg-gray-100 text-gray-600',
    OPEN: 'bg-green-100 text-green-800',
    CLOSED: 'bg-gray-200 text-gray-700',
    UNDER_EVALUATION: 'bg-indigo-100 text-indigo-800',
    AWARDED: 'bg-primary-100 text-primary-800',
    CANCELLED: 'bg-red-50 text-red-700'
  }[props.status] || 'bg-gray-100 text-gray-700'
})
</script>
