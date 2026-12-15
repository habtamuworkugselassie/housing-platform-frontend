<template>
  <!-- Entries finance makes by hand. One person prepares, a different person approves; only then is it posted. -->
  <section class="rounded-xl border border-admin-line/20 bg-admin-surface p-4" data-testid="ledger-journal">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <p class="max-w-2xl text-sm text-admin-subtle">Money the platform cannot see for itself: a provider's payout to the bank, a payout to a seller, VAT paid over, a payment received offline, a correction. One person prepares an entry and a different person approves it before it is posted.</p>
      <button type="button" class="rounded-lg bg-admin-accent px-3 py-1.5 text-sm font-semibold text-admin-accent-fg" data-testid="journal-new" @click="openForm">New entry</button>
    </div>

    <div class="mt-3 flex flex-wrap gap-2">
      <button v-for="s in STATUSES" :key="s.value" type="button" class="rounded-full border px-3 py-1 text-xs font-semibold" :class="status === s.value ? 'border-admin-accent bg-admin-accent text-admin-accent-fg' : 'border-admin-line/30 text-admin-fg'" :data-testid="`journal-status-${s.value || 'all'}`" @click="show(s.value)">{{ $tr(s.title) }}</button>
    </div>

    <p v-if="error" class="mt-3 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{{ error }}</p>
    <p v-if="!loading && !entries.length" class="mt-4 text-sm text-admin-subtle" data-testid="journal-empty">Nothing here.</p>
    <ul v-else class="mt-3 divide-y divide-admin-line/10">
      <li v-for="e in entries" :key="e.id" class="py-3" :data-testid="`journal-${e.id}`">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <p class="font-semibold text-admin-fg">{{ $tr(e.kindTitle) }}<span v-if="e.partyName || e.provider"> · {{ e.partyName || e.provider }}</span></p>
            <p class="text-xs text-admin-subtle">
              <span v-if="e.operationReference">{{ e.operationReference }} · </span>
              <span v-if="e.externalReference">{{ e.externalReference }} · </span>
              <span>Prepared by</span> {{ e.preparedByName || $tr('the system') }}, {{ day(e.preparedAt) }}
            </p>
            <p v-if="e.note" class="mt-1 text-sm text-admin-fg">{{ e.note }}</p>
            <ul v-if="e.lines.length" class="mt-1 text-xs text-admin-subtle">
              <li v-for="(l, i) in e.lines" :key="i">{{ l.accountCode }} · {{ l.debit ? `${$tr('Debit')} ${formatPrice(l.debit, e.currency || 'ETB')}` : `${$tr('Credit')} ${formatPrice(l.credit || 0, e.currency || 'ETB')}` }}</li>
            </ul>
            <p v-if="e.status !== 'PENDING'" class="mt-1 text-xs text-admin-subtle">
              {{ $tr(STATUS_TITLE[e.status]) }}<span v-if="e.decidedByName"> · {{ e.decidedByName }}</span><span v-if="e.decisionNote"> · {{ e.decisionNote }}</span><span v-if="e.postedReference"> · <button type="button" class="font-mono font-semibold text-admin-nav hover:underline" @click="$emit('open', e.postedTransactionId!)">{{ e.postedReference }}</button></span>
            </p>
          </div>
          <div class="text-right">
            <p v-if="e.amount != null" class="text-lg font-bold text-admin-fg">{{ formatPrice(e.amount, e.currency || 'ETB') }}</p>
            <p v-if="e.feeAmount" class="text-xs text-admin-subtle"><span>Charges</span> {{ formatPrice(e.feeAmount, e.currency || 'ETB') }}</p>
          </div>
        </div>
        <div v-if="e.status === 'PENDING'" class="mt-2 flex flex-wrap items-center gap-2">
          <template v-if="e.mine">
            <span class="text-xs text-admin-subtle">Waiting for a second person to approve.</span>
            <button type="button" class="rounded-lg border border-admin-line/30 px-3 py-1 text-xs font-semibold text-admin-fg disabled:opacity-60" :disabled="busy" data-testid="journal-cancel" @click="decide(e, 'cancel')">Withdraw</button>
          </template>
          <template v-else>
            <input v-model="notes[e.id]" type="text" maxlength="1000" class="w-64 rounded-lg border border-admin-line/30 bg-transparent px-3 py-1.5 text-sm text-admin-fg" placeholder="Note, or the reason for rejecting" data-testid="journal-note" />
            <button type="button" class="rounded-lg bg-admin-accent px-3 py-1.5 text-sm font-semibold text-admin-accent-fg disabled:opacity-60" :disabled="busy" data-testid="journal-approve" @click="decide(e, 'approve')">Approve and post</button>
            <button type="button" class="rounded-lg border border-red-300 px-3 py-1.5 text-sm font-semibold text-red-700 disabled:opacity-60" :disabled="busy || !(notes[e.id] || '').trim()" data-testid="journal-reject" @click="decide(e, 'reject')">Reject</button>
          </template>
        </div>
        <p v-if="rowError[e.id]" class="mt-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700" role="alert" data-testid="journal-row-error">{{ rowError[e.id] }}</p>
      </li>
    </ul>

    <PopUp v-if="formOpen" tone="admin" size="lg" :title="$tr('New entry')" :closeable="!busy" testid="journal-form" @close="formOpen = false">
      <form class="space-y-3" novalidate @submit.prevent="prepare">
        <label class="block text-xs text-admin-subtle">What happened
          <select v-model="form.kind" class="mt-1 block w-full rounded-lg border border-admin-line/30 bg-admin-surface px-3 py-2 text-sm text-admin-fg" data-testid="journal-kind">
            <option v-for="k in JOURNAL_KINDS" :key="k.value" :value="k.value">{{ $tr(k.title) }}</option>
          </select>
        </label>

        <template v-if="form.kind !== 'MANUAL_JOURNAL'">
          <div class="grid gap-3 sm:grid-cols-2">
            <label class="block text-xs text-admin-subtle">Amount
              <input v-model.number="form.amount" type="number" min="0" step="0.01" class="mt-1 block w-full rounded-lg border border-admin-line/30 bg-transparent px-3 py-2 text-sm text-admin-fg" data-testid="journal-amount" />
            </label>
            <label class="block text-xs text-admin-subtle">Currency
              <select v-model="form.currency" class="mt-1 block w-full rounded-lg border border-admin-line/30 bg-admin-surface px-3 py-2 text-sm text-admin-fg"><option>ETB</option><option>USD</option></select>
            </label>
          </div>
          <div v-if="form.kind === 'PROVIDER_SETTLEMENT'" class="grid gap-3 sm:grid-cols-2">
            <label class="block text-xs text-admin-subtle">Provider
              <input v-model="form.provider" type="text" class="mt-1 block w-full rounded-lg border border-admin-line/30 bg-transparent px-3 py-2 text-sm text-admin-fg" data-testid="journal-provider" />
            </label>
            <label class="block text-xs text-admin-subtle">Kept by the provider (inside the amount)
              <input v-model.number="form.feeAmount" type="number" min="0" step="0.01" class="mt-1 block w-full rounded-lg border border-admin-line/30 bg-transparent px-3 py-2 text-sm text-admin-fg" data-testid="journal-fee" />
            </label>
          </div>
          <label v-if="form.kind === 'SELLER_PAYOUT' || form.kind === 'RETAINED_RELEASED'" class="block text-xs text-admin-subtle">{{ $tr(form.kind === 'SELLER_PAYOUT' ? 'Seller paid out to' : 'Seller it goes to (leave empty when the platform keeps it)') }}
            <select v-model="form.partyId" class="mt-1 block w-full rounded-lg border border-admin-line/30 bg-admin-surface px-3 py-2 text-sm text-admin-fg" data-testid="journal-party">
              <option value="">—</option>
              <option v-for="a in sellers" :key="a.id" :value="a.ownerKey">{{ a.ownerName }} · {{ formatPrice(a.balance, a.currency) }}</option>
            </select>
          </label>
          <div class="grid gap-3 sm:grid-cols-2">
            <label class="block text-xs text-admin-subtle">Bank or provider reference
              <input v-model="form.externalReference" type="text" maxlength="255" class="mt-1 block w-full rounded-lg border border-admin-line/30 bg-transparent px-3 py-2 text-sm text-admin-fg" data-testid="journal-reference" />
            </label>
            <label class="block text-xs text-admin-subtle">Date
              <input v-model="form.occurredOn" type="date" class="mt-1 block w-full rounded-lg border border-admin-line/30 bg-transparent px-3 py-2 text-sm text-admin-fg" />
            </label>
          </div>
        </template>

        <template v-else>
          <p class="text-xs text-admin-subtle">Debits must equal credits.</p>
          <div v-for="(l, i) in form.lines" :key="i" class="grid grid-cols-[1fr_7rem_7rem_auto] items-end gap-2" :data-testid="`journal-line-${i}`">
            <label class="block text-xs text-admin-subtle">Account
              <select v-model="l.accountCode" class="mt-1 block w-full rounded-lg border border-admin-line/30 bg-admin-surface px-2 py-2 text-sm text-admin-fg">
                <option v-for="c in ACCOUNT_CODES" :key="c.code" :value="c.code">{{ c.number }} · {{ $tr(c.title) }}</option>
              </select>
            </label>
            <label class="block text-xs text-admin-subtle">Debit<input v-model.number="l.debit" type="number" min="0" step="0.01" class="mt-1 block w-full rounded-lg border border-admin-line/30 bg-transparent px-2 py-2 text-sm text-admin-fg" /></label>
            <label class="block text-xs text-admin-subtle">Credit<input v-model.number="l.credit" type="number" min="0" step="0.01" class="mt-1 block w-full rounded-lg border border-admin-line/30 bg-transparent px-2 py-2 text-sm text-admin-fg" /></label>
            <button v-if="form.lines.length > 2" type="button" class="pb-2 text-lg text-admin-subtle" :aria-label="$tr('Remove line')" @click="form.lines.splice(i, 1)">×</button><span v-else />
          </div>
          <div class="flex items-center justify-between text-xs text-admin-subtle">
            <button type="button" class="font-semibold text-admin-nav hover:underline" @click="form.lines.push({ accountCode: 'ADJUSTMENTS', debit: null, credit: null })">Add a line</button>
            <span :class="balanced ? '' : 'font-semibold text-red-600'" data-testid="journal-balance"><span>Debits</span> {{ totalDebit }} · <span>Credits</span> {{ totalCredit }}</span>
          </div>
        </template>

        <label class="block text-xs text-admin-subtle">Note
          <textarea v-model="form.note" rows="2" maxlength="1000" class="mt-1 block w-full rounded-lg border border-admin-line/30 bg-transparent px-3 py-2 text-sm text-admin-fg" data-testid="journal-form-note" />
        </label>
        <p v-if="formError" class="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert" data-testid="journal-form-error">{{ formError }}</p>
        <div class="flex justify-end gap-2">
          <button type="button" class="rounded-lg border border-admin-line/30 px-4 py-2 text-sm font-semibold text-admin-fg" :disabled="busy" @click="formOpen = false">Cancel</button>
          <button type="submit" class="rounded-lg bg-admin-accent px-4 py-2 text-sm font-semibold text-admin-accent-fg disabled:opacity-60" :disabled="busy" data-testid="journal-prepare">Send for approval</button>
        </div>
      </form>
    </PopUp>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import PopUp from '@/shared/components/PopUp.vue'
import { formatPrice } from '@/shared/utils'
import { JOURNAL_KINDS, ledgerApi } from './ledger.api'
import type { JournalInput, JournalKind, JournalLine, JournalRequest, JournalStatus, LedgerAccount } from './ledger.api'

defineEmits<{ open: [transactionId: string] }>()

const STATUSES: { value: JournalStatus | ''; title: string }[] = [
  { value: 'PENDING', title: 'Waiting for approval' },
  { value: 'APPROVED', title: 'Posted' },
  { value: 'REJECTED', title: 'Rejected' },
  { value: '', title: 'All' }
]
const STATUS_TITLE: Record<string, string> = { APPROVED: 'Posted', REJECTED: 'Rejected', CANCELLED: 'Withdrawn', PENDING: 'Waiting for approval' }
/** The accounts a manual entry may touch. */
const ACCOUNT_CODES = [
  { code: 'GATEWAY_CLEARING', number: 1010, title: 'Payment provider clearing' },
  { code: 'PLATFORM_BANK', number: 1020, title: 'Platform bank account' },
  { code: 'VAT_PAYABLE', number: 2040, title: 'VAT payable' },
  { code: 'CANCELLATION_RETAINED', number: 2050, title: 'Retained on cancellation' },
  { code: 'SERVICE_FEE_INCOME', number: 4010, title: 'Service fee income' },
  { code: 'SPONSORSHIP_INCOME', number: 4020, title: 'Sponsorship and booth income' },
  { code: 'CANCELLATION_INCOME', number: 4030, title: 'Cancellation income' },
  { code: 'PROVIDER_CHARGES', number: 5010, title: 'Payment provider charges' },
  { code: 'ADJUSTMENTS', number: 5090, title: 'Adjustments' }
]

const status = ref<JournalStatus | ''>('PENDING')
const entries = ref<JournalRequest[]>([])
const loading = ref(false)
const busy = ref(false)
const error = ref<string | null>(null)
const notes = reactive<Record<string, string>>({})
const rowError = reactive<Record<string, string>>({})

const formOpen = ref(false)
const formError = ref<string | null>(null)
const sellers = ref<LedgerAccount[]>([])
const blank = () => ({ kind: 'PROVIDER_SETTLEMENT' as JournalKind, amount: null as number | null, currency: 'ETB', feeAmount: null as number | null, provider: 'CHAPA', partyId: '', externalReference: '', occurredOn: '', note: '', lines: [{ accountCode: 'ADJUSTMENTS', debit: null, credit: null }, { accountCode: 'PLATFORM_BANK', debit: null, credit: null }] as JournalLine[] })
const form = reactive(blank())

const totalDebit = computed(() => form.lines.reduce((sum, l) => sum + Number(l.debit || 0), 0))
const totalCredit = computed(() => form.lines.reduce((sum, l) => sum + Number(l.credit || 0), 0))
const balanced = computed(() => totalDebit.value === totalCredit.value && totalDebit.value > 0)

const message = (e: any, fallback: string) => e?.response?.data?.message || fallback
const day = (iso: string) => new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })

async function show(next: JournalStatus | '') {
  status.value = next
  loading.value = true
  error.value = null
  try {
    entries.value = await ledgerApi.journal(next || undefined)
  } catch (e) {
    error.value = message(e, 'Could not load the entries')
  } finally {
    loading.value = false
  }
}

async function decide(entry: JournalRequest, what: 'approve' | 'reject' | 'cancel') {
  busy.value = true
  delete rowError[entry.id]
  try {
    const note = (notes[entry.id] || '').trim()
    if (what === 'approve') await ledgerApi.approve(entry.id, note || undefined)
    else if (what === 'reject') await ledgerApi.reject(entry.id, note)
    else await ledgerApi.cancel(entry.id)
    await show(status.value)
  } catch (e) {
    // Shown on the entry it happened on.
    rowError[entry.id] = message(e, 'Could not save the decision')
  } finally {
    busy.value = false
  }
}

async function openForm() {
  Object.assign(form, blank())
  formError.value = null
  formOpen.value = true
  try {
    sellers.value = (await ledgerApi.accounts()).filter((a) => a.accountCode === 'SELLER_PAYABLE')
  } catch {
    sellers.value = []
  }
}

async function prepare() {
  busy.value = true
  formError.value = null
  try {
    const seller = sellers.value.find((a) => a.ownerKey === form.partyId)
    const input: JournalInput = { kind: form.kind, currency: form.currency, note: form.note.trim() || undefined }
    if (form.kind === 'MANUAL_JOURNAL') {
      input.lines = form.lines.map((l) => ({ accountCode: l.accountCode, debit: l.debit || null, credit: l.credit || null }))
    } else {
      input.amount = form.amount
      input.externalReference = form.externalReference.trim() || undefined
      input.occurredOn = form.occurredOn || undefined
      if (form.kind === 'PROVIDER_SETTLEMENT') {
        input.provider = form.provider.trim()
        input.feeAmount = form.feeAmount || null
      }
      if (seller) {
        input.partyType = 'ORGANIZATION'
        input.partyId = seller.ownerKey
        input.partyName = seller.ownerName || undefined
      }
    }
    await ledgerApi.prepare(input)
    formOpen.value = false
    await show('PENDING')
  } catch (e) {
    formError.value = message(e, 'Could not prepare the entry')
  } finally {
    busy.value = false
  }
}

onMounted(() => show('PENDING'))
defineExpose({ reload: () => show(status.value) })
</script>
