<template>
  <!-- The frame every portal record view shares: what it is, its state, its facts, and what this
       portal can do with it. Nothing of the public page is in here; see docs/BOUNDARIES.md. -->
  <article class="text-gray-900" :data-testid="testid">
    <p v-if="loading" class="py-10 text-center text-sm text-gray-500" data-testid="record-loading">{{ $t('common.loading') }}</p>
    <p v-else-if="error" class="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert" data-testid="record-error">{{ error }}</p>
    <template v-else>
      <header class="flex flex-wrap items-start justify-between gap-3 border-b border-gray-200 pb-4">
        <div class="min-w-0">
          <p v-if="kind" class="text-xs font-semibold uppercase tracking-wide text-primary-600">{{ kind }}</p>
          <h2 class="mt-0.5 break-words text-xl font-extrabold tracking-tight" data-testid="record-title">{{ title }}</h2>
          <p v-if="subtitle" class="mt-1 text-sm text-gray-600">{{ subtitle }}</p>
        </div>
        <span v-if="status" class="shrink-0 rounded-full bg-gray-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-gray-700" data-testid="record-status">{{ status }}</span>
      </header>
      <div v-if="$slots.actions" class="flex flex-wrap gap-2 border-b border-gray-200 py-3" data-testid="record-actions">
        <slot name="actions" />
      </div>
      <div class="space-y-5 pt-4">
        <slot />
      </div>
    </template>
  </article>
</template>

<script setup>
defineProps({
  kind: { type: String, default: '' },
  title: { type: String, default: '' },
  subtitle: { type: String, default: '' },
  status: { type: String, default: '' },
  loading: { type: Boolean, default: false },
  error: { type: String, default: '' },
  testid: { type: String, default: 'record' }
})
</script>
