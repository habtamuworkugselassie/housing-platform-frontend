<template>
  <span
    class="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 font-semibold uppercase tracking-wide text-amber-800"
    :class="size === 'sm' ? 'text-[9px]' : 'text-[10px]'"
    :title="$t('common.sampleDataHint')"
    data-testid="sample-badge"
  >
    <span class="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
    {{ $t('common.sampleData') }}
  </span>
</template>

<script setup>
/** Marks demonstration organizations and their listings on the public site. */
defineProps({ size: { type: String, default: 'md' } })
</script>
