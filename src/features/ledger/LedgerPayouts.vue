<template>
  <!-- What sellers are owed, read from the ledger, and paying it out. -->
  <section class="rounded-xl border border-admin-line/20 bg-admin-surface p-4" data-testid="ledger-payouts">
    <p class="max-w-3xl text-sm text-admin-subtle">Money Ethio Build Connect holds for sellers: sales paid online or to the platform's bank account, less the service fee. Send a seller's money from the bank first, then record it here with the bank's reference. A different person approves it before it is posted.</p>
    <p v-if="error" class="mt-3 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{{ error }}</p>
    <p v-if="notice" class="mt-3 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-800" role="status" data-testid="payout-notice">{{ notice }} <button type="button" class="font-semibold underline" @click="$emit('approvals')">Open finance entries</button></p>
    <DataTable class="mt-3" :columns="columns" :rows="rows" :loading="loading" :empty-text="$tr('No seller is owed anything.')" :row-id="(p) => p.ownerId + p.currency" :row-test-id="(p) => `payable-${p.ownerId}`" min-width="760px">
      <template #cell-seller="{ row }">
        <div class="text-admin-fg">
          <p class="font-semibold">{{ row.ownerName || row.ownerId }}</p>
          <p v-if="row.lastPayoutAt" class="text-xs text-admin-subtle"><span>Last paid</span> {{ formatPrice(row.lastPayoutAmount || 0, row.currency) }}, {{ day(row.lastPayoutAt) }}</p>
          <p v-if="row.heldBySeller > 0" class="text-xs text-admin-subtle"><span>Holds buyers' money for open sales:</span> {{ formatPrice(row.heldBySeller, row.currency) }}</p>
        </div>
      </template>
      <template #cell-owed="{ row }">
        <div class="font-semibold" :class="row.owed < 0 ? 'text-red-600' : 'text-admin-fg'">
          {{ formatPrice(Math.abs(row.owed), row.currency) }}
          <p v-if="row.owed < 0" class="text-xs font-normal" data-testid="owes-platform">Owes the platform</p>
        </div>
      </template>
      <template #cell-awaitingApproval="{ row }"><span class="text-admin-fg">{{ row.awaitingApproval ? formatPrice(row.awaitingApproval, row.currency) : '—' }}</span></template>
      <template #cell-available="{ row }"><span class="font-bold text-admin-fg">{{ formatPrice(row.available, row.currency) }}</span></template>
      <template #cell-account="{ row }">
        <div class="text-xs text-admin-fg">
          <template v-if="row.account">{{ row.account.bankName }} · <span class="font-mono">{{ row.account.accountNumber }}</span><p v-if="row.account.accountName" class="text-admin-subtle">{{ row.account.accountName }}</p></template>
          <span v-else class="text-admin-subtle">No bank account given yet</span>
        </div>
      </template>
      <template #cell-actions="{ row }"><button v-if="row.available > 0" type="button" class="rounded-lg bg-admin-accent px-3 py-1.5 text-xs font-semibold text-admin-accent-fg" :data-testid="`pay-${row.ownerId}`" @click="openForm(row)">Record a payout</button></template>
    </DataTable>

    <PopUp v-if="paying" tone="admin" size="md" :title="$tr('Record a payout')" :closeable="!busy" testid="payout-form" @close="paying = null">
      <form class="space-y-3" novalidate @submit.prevent="prepare">
        <div class="rounded-lg border border-admin-line/20 p-3 text-sm text-admin-fg">
          <p class="font-semibold">{{ paying.ownerName }}</p>
          <p class="text-xs text-admin-subtle"><span>Can be paid out:</span> {{ formatPrice(paying.available, paying.currency) }}</p>
          <template v-if="paying.account">
            <p class="mt-2">{{ paying.account.bankName }}<span v-if="paying.account.branch"> · {{ paying.account.branch }}</span></p>
            <p v-if="paying.account.accountName">{{ paying.account.accountName }}</p>
            <p class="font-mono">{{ paying.account.accountNumber }}</p>
            <p v-if="paying.account.updatedAt" class="mt-1 text-xs" :class="changedLately(paying.account.updatedAt) ? 'font-semibold text-amber-600' : 'text-admin-subtle'" data-testid="payout-account-changed"><span>Account last changed</span> {{ day(paying.account.updatedAt) }}<span v-if="changedLately(paying.account.updatedAt)">. <span>Check with the seller before sending.</span></span></p>
          </template>
          <p v-else class="mt-2 text-xs text-amber-600">The seller has not given a bank account. Ask them for one before sending money.</p>
        </div>
        <div class="grid gap-3 sm:grid-cols-2">
          <label class="block text-xs text-admin-subtle">Amount sent
            <input v-model.number="form.amount" type="number" min="0" step="0.01" class="mt-1 block w-full rounded-lg border border-admin-line/30 bg-transparent px-3 py-2 text-sm text-admin-fg" data-testid="payout-amount" />
          </label>
          <label class="block text-xs text-admin-subtle">Date sent
            <input v-model="form.occurredOn" type="date" class="mt-1 block w-full rounded-lg border border-admin-line/30 bg-transparent px-3 py-2 text-sm text-admin-fg" />
          </label>
        </div>
        <label class="block text-xs text-admin-subtle">Bank reference of the transfer
          <input v-model="form.externalReference" type="text" maxlength="255" class="mt-1 block w-full rounded-lg border border-admin-line/30 bg-transparent px-3 py-2 text-sm text-admin-fg" data-testid="payout-reference" />
        </label>
        <label class="block text-xs text-admin-subtle">Note
          <textarea v-model="form.note" rows="2" maxlength="1000" class="mt-1 block w-full rounded-lg border border-admin-line/30 bg-transparent px-3 py-2 text-sm text-admin-fg" />
        </label>
        <p v-if="formError" class="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert" data-testid="payout-form-error">{{ formError }}</p>
        <div class="flex justify-end gap-2">
          <button type="button" class="rounded-lg border border-admin-line/30 px-4 py-2 text-sm font-semibold text-admin-fg" :disabled="busy" @click="paying = null">Cancel</button>
          <button type="submit" class="rounded-lg bg-admin-accent px-4 py-2 text-sm font-semibold text-admin-accent-fg disabled:opacity-60" :disabled="busy || !form.amount || !form.externalReference.trim()" data-testid="payout-prepare">Send for approval</button>
        </div>
      </form>
    </PopUp>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import DataTable from '@/shared/components/DataTable.vue'
import PopUp from '@/shared/components/PopUp.vue'
import { formatPrice } from '@/shared/utils'
import { tr } from '@/i18n/autoText'
import { ledgerApi } from './ledger.api'
import type { Payable } from './ledger.api'

/** `approvals`: the reader wants the finance entries, where a payout waits for its second person. */
defineEmits<{ approvals: [] }>()

const rows = ref<Payable[]>([])
const loading = ref(false)
const busy = ref(false)
const error = ref<string | null>(null)
const notice = ref<string | null>(null)
const paying = ref<Payable | null>(null)
const formError = ref<string | null>(null)
const form = reactive({ amount: null as number | null, externalReference: '', occurredOn: '', note: '' })

// Amounts are sorted as numbers; the seller and the bank account are searched by what they show.
const columns = computed(() => [
  { key: 'seller', label: tr('Seller'), value: (p: Payable) => p.ownerName || p.ownerId },
  { key: 'owed', label: tr('Owed'), align: 'right', value: (p: Payable) => Number(p.owed ?? 0) },
  { key: 'awaitingApproval', label: tr('Waiting for approval'), align: 'right', value: (p: Payable) => Number(p.awaitingApproval ?? 0) },
  { key: 'available', label: tr('Can be paid out'), align: 'right', value: (p: Payable) => Number(p.available ?? 0) },
  { key: 'account', label: tr('Pay to'), value: (p: Payable) => (p.account ? [p.account.bankName, p.account.accountNumber, p.account.accountName].filter(Boolean).join(' ') : '') },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])

const message = (e: any, fallback: string) => e?.response?.data?.message || tr(fallback)
const day = (iso: string) => new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
/** A bank account changed in the last week is worth a call before money goes to it. */
const changedLately = (iso: string) => Date.now() - new Date(iso).getTime() < 7 * 24 * 60 * 60 * 1000

async function load() {
  loading.value = true
  error.value = null
  try {
    rows.value = await ledgerApi.payables()
  } catch (e) {
    error.value = message(e, 'Could not load what sellers are owed')
  } finally {
    loading.value = false
  }
}

function openForm(p: Payable) {
  Object.assign(form, { amount: p.available, externalReference: '', occurredOn: '', note: '' })
  formError.value = null
  notice.value = null
  paying.value = p
}

async function prepare() {
  if (!paying.value) return
  busy.value = true
  formError.value = null
  try {
    await ledgerApi.preparePayout({ ownerId: paying.value.ownerId, currency: paying.value.currency, amount: form.amount, externalReference: form.externalReference.trim(), occurredOn: form.occurredOn || undefined, note: form.note.trim() || undefined })
    paying.value = null
    notice.value = tr('The payout is waiting for a second person to approve it.')
    await load()
  } catch (e) {
    // Shown in the pop-up it happened in.
    formError.value = message(e, 'Could not record the payout')
  } finally {
    busy.value = false
  }
}

onMounted(load)
defineExpose({ reload: load })
</script>
