<template>
  <div v-if="open" class="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" :aria-label="title" data-testid="account-sheet" @click.self="$emit('close')">
    <div class="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6">
      <div class="mb-2 flex justify-end">
        <button type="button" class="rounded-full p-1 text-gray-500 hover:bg-gray-100" :aria-label="$t('common.close')" @click="$emit('close')">✕</button>
      </div>
      <PurchaseAccountStep :title="title" :subtitle="subtitle" @authenticated="(d) => $emit('authenticated', d)" />
    </div>
  </div>
</template>

<script setup>
import PurchaseAccountStep from '@/features/purchase/components/PurchaseAccountStep.vue'

/**
 * Sign in or create an account without leaving the page: the same three doors as the
 * property purchase wizard (Google, quick sign-up, WhatsApp code), shown as a sheet so a
 * visitor who taps "Request a quote" or "Order now" keeps their place.
 */
defineProps({ open: { type: Boolean, default: false }, title: { type: String, default: '' }, subtitle: { type: String, default: '' } })
defineEmits(['close', 'authenticated'])
</script>
