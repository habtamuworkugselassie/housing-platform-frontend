<template>
  <!-- A buyer says whose bank account their transfer goes to, and sees that account. -->
  <div class="space-y-2" data-testid="transfer-recipient">
    <p class="text-xs font-medium text-gray-700">Where are you sending the money?</p>
    <div class="grid gap-2 sm:grid-cols-2" role="radiogroup">
      <button v-for="o in options" :key="o.value" type="button" role="radio" :aria-checked="modelValue === o.value" :disabled="o.disabled" class="rounded-xl border px-3 py-2 text-left text-sm disabled:opacity-50" :class="modelValue === o.value ? 'border-primary-500 bg-primary-50 ring-1 ring-primary-300' : 'border-gray-200'" :data-testid="`paid-to-${o.value}`" @click="$emit('update:modelValue', o.value)">
        <span class="block font-semibold text-gray-900">{{ $tr(o.title) }}</span>
        <span class="block text-xs text-gray-600">{{ $tr(o.text) }}</span>
      </button>
    </div>
    <div v-if="account" class="rounded-xl border border-gray-200 bg-gray-50 p-3 text-sm" data-testid="transfer-account">
      <p class="text-xs font-medium uppercase tracking-wide text-gray-500">Transfer to</p>
      <p class="mt-1 font-semibold text-gray-900">{{ account.bankName }}<span v-if="account.branch" class="font-normal text-gray-600"> · {{ account.branch }}</span></p>
      <p v-if="account.accountName" class="text-gray-800">{{ account.accountName }}</p>
      <p class="font-mono text-gray-900">{{ account.accountNumber }}</p>
      <p v-if="reference" class="mt-2 text-xs text-gray-600"><span>Quote this reference:</span> <strong class="font-mono">{{ reference }}</strong></p>
    </div>
    <p v-else-if="modelValue === 'SELLER'" class="rounded-lg bg-amber-50 p-3 text-xs text-amber-800" data-testid="transfer-no-seller-account">The seller has not given their bank account here yet. Ask them for it, then report the transfer with its receipt.</p>
    <p v-else class="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">Ethio Build Connect has no bank account set up for transfers yet.</p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

export type TransferRecipient = 'SELLER' | 'PLATFORM'
export interface TransferAccount { bankName: string; accountName?: string | null; accountNumber: string; branch?: string | null }

/**
 * A transfer goes to the seller unless the buyer says it went to the platform's account. The
 * seller confirms the first, the platform the second, and the ledger records which it was.
 */
const props = defineProps<{ modelValue: TransferRecipient; sellerAccount?: TransferAccount | null; platformAccount?: TransferAccount | null; reference?: string | null }>()
defineEmits<{ 'update:modelValue': [value: TransferRecipient] }>()

const options = computed(() => [
  { value: 'SELLER' as const, title: 'To the seller', text: 'Straight to the seller, who confirms it.', disabled: false },
  { value: 'PLATFORM' as const, title: 'To Ethio Build Connect', text: 'Held for the seller and confirmed by Ethio Build Connect.', disabled: !props.platformAccount }
])
const account = computed(() => (props.modelValue === 'PLATFORM' ? props.platformAccount : props.sellerAccount) || null)
</script>
