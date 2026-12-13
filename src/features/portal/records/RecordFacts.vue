<template>
  <dl v-if="shown.length" class="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2" data-testid="record-facts">
    <div v-for="f in shown" :key="f.label" class="min-w-0">
      <dt class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ f.label }}</dt>
      <dd class="mt-0.5 break-words text-sm text-gray-900">{{ f.value }}</dd>
    </div>
  </dl>
</template>

<script setup>
import { computed } from 'vue'

/** items: [{ label, value }]. An empty value is left out rather than shown as a dash. */
const props = defineProps({ items: { type: Array, default: () => [] } })
const shown = computed(() => props.items.filter((f) => f && f.value !== null && f.value !== undefined && String(f.value).trim() !== ''))
</script>
