<template>
  <!-- The app's confirm, prompt and notice pop-ups; see shared/dialogs.js. -->
  <PopUp v-for="d in dialogs.open" :key="d.id" size="sm" top :close-label="$t('common.close')" :testid="`dialog-${d.kind}`" @close="dismiss(d)">
    <form class="space-y-4" @submit.prevent="accept(d)">
      <p class="whitespace-pre-line text-sm text-gray-800" data-testid="dialog-message">{{ d.message }}</p>
      <textarea v-if="d.kind === 'prompt'" v-model="d.value" rows="3" class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900" data-testid="dialog-input" />
      <div class="flex justify-end gap-2">
        <button v-if="d.kind !== 'notice'" type="button" class="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50" data-testid="dialog-cancel" @click="dismiss(d)">{{ $t('common.cancel') }}</button>
        <button type="submit" class="rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700" data-testid="dialog-ok">{{ d.kind === 'notice' ? $t('common.close') : $t('common.confirm') }}</button>
      </div>
    </form>
  </PopUp>
</template>

<script setup>
import PopUp from './PopUp.vue'
import { answerDialog, dialogs } from '@/shared/dialogs'

const accept = (d) => answerDialog(d.id, d.kind === 'confirm' ? true : d.kind === 'prompt' ? d.value : undefined)
const dismiss = (d) => answerDialog(d.id, d.kind === 'confirm' ? false : d.kind === 'prompt' ? null : undefined)
</script>
