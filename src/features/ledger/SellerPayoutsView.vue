<template>
  <WorkspaceLayout active="payouts">
    <div class="space-y-5">
      <WorkspaceNav active="payouts" :title="$tr('Payouts')" :subtitle="$tr('What Ethio Build Connect holds for you from your sales, and what it has paid you.')" />
      <div v-if="loading" class="h-48 animate-pulse rounded-2xl bg-white" />
      <p v-else-if="error" class="rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert" data-testid="payouts-error">{{ error }}</p>
      <template v-else-if="data">
        <div class="grid gap-3 sm:grid-cols-3" data-testid="payout-balances">
          <template v-for="b in balances" :key="b.currency">
            <div class="rounded-2xl border border-gray-200 bg-white p-4" :data-testid="`owed-${b.currency}`">
              <p class="text-xs text-gray-500">{{ $tr(b.owed < 0 ? 'You owe Ethio Build Connect' : 'Owed to you') }}</p>
              <p class="text-2xl font-extrabold" :class="b.owed < 0 ? 'text-red-700' : 'text-primary-800'">{{ formatPrice(Math.abs(b.owed), b.currency) }}</p>
              <p v-if="b.owed < 0" class="mt-1 text-xs text-gray-600">The service fee on sales your buyers paid straight to you.</p>
              <p v-else-if="b.heldBySeller > 0" class="mt-1 text-xs text-gray-600"><span>After</span> {{ formatPrice(b.heldBySeller, b.currency) }} <span>buyers paid straight to you for sales still open.</span></p>
            </div>
            <div class="rounded-2xl border border-gray-200 bg-white p-4">
              <p class="text-xs text-gray-500">On its way</p>
              <p class="text-2xl font-extrabold text-gray-900">{{ formatPrice(b.onItsWay, b.currency) }}</p>
              <p class="mt-1 text-xs text-gray-600">Payouts being checked by Ethio Build Connect.</p>
            </div>
            <div class="rounded-2xl border border-gray-200 bg-white p-4">
              <p class="text-xs text-gray-500">Paid out so far</p>
              <p class="text-2xl font-extrabold text-gray-900">{{ formatPrice(b.paidOut, b.currency) }}</p>
            </div>
          </template>
        </div>

        <div class="rounded-2xl border border-gray-200 bg-white p-5" data-testid="payout-account">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 class="font-bold text-gray-900">Where you are paid</h2>
              <template v-if="data.account">
                <p class="mt-1 text-sm text-gray-900">{{ data.account.bankName }}<span v-if="data.account.branch" class="text-gray-600"> · {{ data.account.branch }}</span></p>
                <p v-if="data.account.accountName" class="text-sm text-gray-800">{{ data.account.accountName }}</p>
                <p class="font-mono text-sm text-gray-900">{{ data.account.accountNumber }}</p>
              </template>
              <p v-else class="mt-1 text-sm text-amber-700">Give your bank account so Ethio Build Connect can pay you.</p>
              <p class="mt-2 max-w-xl text-xs text-gray-500">Buyers who choose to pay you directly by bank transfer are shown this account too.</p>
            </div>
            <button v-if="!readOnly" type="button" class="btn btn-outline btn-sm" data-testid="payout-account-edit" @click="openAccount">{{ $tr(data.account ? 'Change' : 'Add bank account') }}</button>
          </div>
        </div>

        <div class="rounded-2xl border border-gray-200 bg-white p-5">
          <h2 class="font-bold text-gray-900">Sales and payouts</h2>
          <div class="mt-2" data-testid="payout-lines">
            <DataTable tone="plain" :columns="lineColumns" :rows="data.lines" :empty-text="$tr('Nothing yet. A sale appears here when it is completed.')" :row-test-id="(l) => `payout-line-${l.type}`" min-width="640px">
              <template #cell-date="{ row }"><span class="text-gray-700">{{ day(row.date) }}</span></template>
              <template #cell-what="{ row }"><div class="text-gray-900">{{ $tr(row.title) }}<p class="text-xs text-gray-500">{{ lineDetail(row) }}</p></div></template>
              <template #cell-added="{ row }"><span class="text-green-700">{{ row.added ? formatPrice(row.added, row.currency) : '' }}</span></template>
              <template #cell-taken="{ row }"><span class="text-gray-900">{{ row.taken ? formatPrice(row.taken, row.currency) : '' }}</span></template>
              <template #cell-balanceAfter="{ row }"><span class="font-semibold text-gray-900">{{ formatPrice(row.balanceAfter, row.currency) }}</span></template>
            </DataTable>
          </div>
        </div>
      </template>
    </div>

    <PopUp v-if="editing" size="md" :title="$tr('Where you are paid')" :closeable="!busy" testid="payout-account-form" @close="editing = false">
      <form class="space-y-3" novalidate @submit.prevent="saveAccount">
        <label class="block text-xs font-medium text-gray-700">Bank
          <input v-model="form.bankName" type="text" maxlength="120" class="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2 text-sm" data-testid="account-bank" />
        </label>
        <label class="block text-xs font-medium text-gray-700">Account holder's name
          <input v-model="form.accountName" type="text" maxlength="160" class="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2 text-sm" data-testid="account-name" />
        </label>
        <label class="block text-xs font-medium text-gray-700">Account number
          <input v-model="form.accountNumber" type="text" inputmode="numeric" maxlength="64" class="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2 text-sm" data-testid="account-number" />
        </label>
        <label class="block text-xs font-medium text-gray-700">Branch
          <input v-model="form.branch" type="text" maxlength="120" class="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2 text-sm" />
        </label>
        <p v-if="formError" class="text-xs text-red-600" role="alert" data-testid="account-error">{{ formError }}</p>
        <div class="flex justify-end gap-2">
          <button type="button" class="btn btn-outline btn-sm" :disabled="busy" @click="editing = false">Cancel</button>
          <button type="submit" class="btn btn-primary btn-sm" :disabled="busy || !form.bankName.trim() || !form.accountNumber.trim()" data-testid="account-save">Save</button>
        </div>
      </form>
    </PopUp>
  </WorkspaceLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import WorkspaceNav from '@/features/workspace/components/WorkspaceNav.vue'
import DataTable from '@/shared/components/DataTable.vue'
import PopUp from '@/shared/components/PopUp.vue'
import { formatPrice } from '@/shared/utils'
import { tr } from '@/i18n/autoText'
import { payoutsApi } from './ledger.api'
import { pendingJoinRequest } from '@/features/workspace/pendingMembership'
import type { SellerPayouts } from './ledger.api'

// Waiting for the company admin's approval: shown, nothing can be changed.
const readOnly = computed(() => !!pendingJoinRequest.value)
/** A seller's own money with the platform, read from the ledger. Nothing here is typed in but the bank account. */
const data = ref<SellerPayouts | null>(null)
const loading = ref(true)
const busy = ref(false)
const error = ref<string | null>(null)
const editing = ref(false)
const formError = ref<string | null>(null)
const form = reactive({ bankName: '', accountName: '', accountNumber: '', branch: '' })

/** A seller with no sale yet still sees the three figures, at zero. */
const balances = computed(() => (data.value?.balances.length ? data.value.balances : [{ currency: 'ETB', owed: 0, heldBySeller: 0, onItsWay: 0, paidOut: 0 }]))
const message = (e: any, fallback: string) => e?.response?.data?.message || tr(fallback)
const day = (iso: string) => new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })

type Line = SellerPayouts['lines'][number]
const lineDetail = (l: Line) => [l.detail ? tr(l.detail) : null, l.orderReference, l.externalReference].filter(Boolean).join(' · ')
const lineColumns = computed(() => [
  { key: 'date', label: tr('Date'), nowrap: true },
  { key: 'what', label: tr('What'), value: (l: Line) => `${tr(l.title)} ${lineDetail(l)}`.trim() },
  { key: 'added', label: tr('Added'), align: 'right', value: (l: Line) => Number(l.added ?? 0) },
  { key: 'taken', label: tr('Taken out'), align: 'right', value: (l: Line) => Number(l.taken ?? 0) },
  { key: 'balanceAfter', label: tr('Owed after'), align: 'right', value: (l: Line) => Number(l.balanceAfter ?? 0) }
])

async function load() {
  loading.value = true
  error.value = null
  try {
    data.value = await payoutsApi.mine()
  } catch (e) {
    error.value = message(e, 'Could not load your payouts')
  } finally {
    loading.value = false
  }
}

function openAccount() {
  const a = data.value?.account
  Object.assign(form, { bankName: a?.bankName || '', accountName: a?.accountName || '', accountNumber: a?.accountNumber || '', branch: a?.branch || '' })
  formError.value = null
  editing.value = true
}

async function saveAccount() {
  busy.value = true
  formError.value = null
  try {
    const saved = await payoutsApi.saveAccount({ bankName: form.bankName.trim(), accountName: form.accountName.trim() || undefined, accountNumber: form.accountNumber.trim(), branch: form.branch.trim() || undefined })
    if (data.value) data.value = { ...data.value, account: saved }
    editing.value = false
  } catch (e) {
    // Shown in the pop-up it happened in.
    formError.value = message(e, 'Could not save the bank account')
  } finally {
    busy.value = false
  }
}

onMounted(load)
</script>
