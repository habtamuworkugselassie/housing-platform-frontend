<template>
  <span class="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold" :class="cls" :data-testid="`status-${status}`">{{ $t(`orders.status.${status}`) }}</span>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({ status: { type: String, required: true } })
const cls = computed(() => ({
  PLACED: 'bg-amber-100 text-amber-800',
  ACCEPTED: 'bg-blue-100 text-blue-800',
  PAID: 'bg-indigo-100 text-indigo-800',
  DISPATCHED: 'bg-violet-100 text-violet-800',
  DELIVERED: 'bg-teal-100 text-teal-800',
  COMPLETED: 'bg-green-100 text-green-800',
  REJECTED: 'bg-red-100 text-red-800',
  CANCELLED: 'bg-gray-200 text-gray-700'
}[props.status] || 'bg-gray-100 text-gray-700'))
</script>
