<template>
  <AdminLayout>
    <div class="space-y-6">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 class="text-2xl font-bold text-admin-fg sm:text-3xl">Ledger</h1>
          <p class="mt-2 text-sm text-admin-subtle">Every movement of money, as a transaction with matching debit and credit entries. Each one says what it was for and which property, listing or tender it concerns. Nothing here can be edited or deleted; a wrong transaction is reversed.</p>
        </div>
      </div>

      <p v-if="error" class="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert" data-testid="ledger-error">{{ error }}</p>

      <!-- Opened from a property, a listing or a tender: that record's money only -->
      <section v-if="record" class="rounded-xl border border-admin-accent/40 bg-admin-surface p-4" data-testid="ledger-record">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wide text-admin-subtle">{{ $tr(record.typeTitle) }}</p>
            <h2 class="text-lg font-bold text-admin-fg">{{ record.label || $tr('This record') }}</h2>
            <p class="text-sm text-admin-subtle">{{ record.operations.length }} <span>sale(s) or deal(s) in the ledger</span></p>
          </div>
          <router-link to="/admin/ledger" class="rounded-lg border border-admin-line/30 px-3 py-1.5 text-sm font-semibold text-admin-fg" data-testid="ledger-record-clear">Show the whole ledger</router-link>
        </div>
        <ul v-if="record.operations.length" class="mt-3 flex flex-wrap gap-2">
          <li v-for="op in record.operations" :key="op.id"><button type="button" class="rounded-full border border-admin-line/30 px-3 py-1 text-xs font-semibold text-admin-fg hover:bg-admin-line/10" :data-testid="`ledger-record-op-${op.reference}`" @click="showOperation(op.id)">{{ op.reference || $tr(op.kindTitle) }}</button></li>
        </ul>
        <DataTable v-if="record.totals.length" class="mt-3" :columns="recordColumns" :rows="record.totals" :row-id="purposeKey" :searchable="false">
          <template #cell-purpose="{ row }"><span class="font-semibold text-admin-fg">{{ $tr(row.purposeTitle) }}</span></template>
          <template #cell-account="{ row }"><span class="text-admin-subtle">{{ row.accountNumber }} · {{ $tr(row.accountTitle) }}</span></template>
          <template #cell-net="{ row }"><span class="font-semibold text-admin-fg">{{ formatPrice(row.net, row.currency) }}</span></template>
        </DataTable>
      </section>

      <div class="flex flex-wrap gap-2" role="tablist">
        <button v-for="tabItem in TABS" :key="tabItem.key" type="button" role="tab" :aria-selected="tab === tabItem.key" class="rounded-full border px-4 py-1.5 text-sm font-semibold" :class="tab === tabItem.key ? 'border-admin-accent bg-admin-accent text-admin-accent-fg' : 'border-admin-line/30 text-admin-fg hover:bg-admin-line/10'" :data-testid="`ledger-tab-${tabItem.key}`" @click="open(tabItem.key)">{{ $tr(tabItem.label) }}</button>
      </div>

      <!-- Transactions -->
      <section v-if="tab === 'transactions'" class="rounded-xl border border-admin-line/20 bg-admin-surface p-4" data-testid="ledger-transactions">
        <!-- The server searches and filters every page, so those controls sit in the table's toolbar. -->
        <DataTable
          :columns="transactionColumns"
          :rows="transactions"
          :loading="loading"
          :empty-text="$tr('No transactions match.')"
          :row-test-id="(t) => `ledger-row-${t.referenceNumber}`"
          :searchable="false"
          server
          :page="page"
          :total="total"
          :server-fields="NEWEST_FIRST"
          min-width="860px"
          clickable
          @query="(q) => go(q.page, q.size)"
          @row-click="(t) => show(t.id)"
        >
          <template #toolbar>
            <form class="flex flex-wrap items-end gap-3" novalidate @submit.prevent="search">
              <label class="text-xs text-admin-subtle">Search
                <input v-model="filter.q" type="search" class="mt-1 block w-56 rounded-lg border border-admin-line/30 bg-transparent px-3 py-1.5 text-sm text-admin-fg" placeholder="Reference, order number or name" data-testid="ledger-q" />
              </label>
              <label class="text-xs text-admin-subtle">Purpose
                <select v-model="filter.purpose" class="mt-1 block rounded-lg border border-admin-line/30 bg-admin-surface px-3 py-1.5 text-sm text-admin-fg" data-testid="ledger-purpose">
                  <option value="">All purposes</option>
                  <option v-for="p in PURPOSES" :key="p.value" :value="p.value">{{ $tr(p.title) }}</option>
                </select>
              </label>
              <label class="text-xs text-admin-subtle">Type
                <select v-model="filter.type" class="mt-1 block rounded-lg border border-admin-line/30 bg-admin-surface px-3 py-1.5 text-sm text-admin-fg" data-testid="ledger-type">
                  <option value="">All types</option>
                  <option v-for="t in types" :key="t.name" :value="t.name">{{ $tr(t.title) }}</option>
                </select>
              </label>
              <label class="text-xs text-admin-subtle">Paid through
                <select v-model="filter.channel" class="mt-1 block rounded-lg border border-admin-line/30 bg-admin-surface px-3 py-1.5 text-sm text-admin-fg">
                  <option value="">Any</option>
                  <option v-for="c in CHANNELS" :key="c.value" :value="c.value">{{ $tr(c.title) }}</option>
                </select>
              </label>
              <label class="text-xs text-admin-subtle">From
                <input v-model="filter.from" type="date" class="mt-1 block rounded-lg border border-admin-line/30 bg-transparent px-3 py-1.5 text-sm text-admin-fg" />
              </label>
              <label class="text-xs text-admin-subtle">To
                <input v-model="filter.to" type="date" class="mt-1 block rounded-lg border border-admin-line/30 bg-transparent px-3 py-1.5 text-sm text-admin-fg" />
              </label>
              <button type="submit" class="rounded-lg bg-admin-accent px-4 py-1.5 text-sm font-semibold text-admin-accent-fg" data-testid="ledger-search">Show</button>
            </form>
          </template>
          <template #cell-transactionDate="{ row }"><span class="text-admin-subtle">{{ day(row.transactionDate) }}</span></template>
          <template #cell-referenceNumber="{ row }"><span class="font-mono text-xs text-admin-fg">{{ row.referenceNumber }}</span></template>
          <template #cell-type="{ row }"><span class="text-admin-fg">{{ $tr(row.typeTitle) }}</span><span v-if="row.relationship === 'REVERSING'" class="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">Reversal</span><span v-else-if="row.reversedById" class="ml-2 rounded-full bg-gray-200 px-2 py-0.5 text-[11px] font-semibold text-gray-700">Reversed</span></template>
          <template #cell-purpose="{ row }"><span class="text-admin-fg">{{ $tr(row.purposeTitle) }}</span></template>
          <template #cell-orderReference="{ row }"><span class="text-admin-subtle">{{ row.orderReference || '—' }}</span></template>
          <template #cell-subject="{ row }"><span class="text-admin-subtle">{{ subject(row) }}</span></template>
          <template #cell-parties="{ row }"><span class="text-admin-subtle">{{ parties(row) || '—' }}</span></template>
          <template #cell-amount="{ row }"><span class="font-semibold text-admin-fg">{{ formatPrice(row.amount, row.currency) }}</span></template>
        </DataTable>
      </section>

      <!-- By purpose -->
      <section v-if="tab === 'purposes'" class="rounded-xl border border-admin-line/20 bg-admin-surface p-4" data-testid="ledger-purposes">
        <p class="text-sm text-admin-subtle">What was recorded for each purpose, on each account it touched.</p>
        <DataTable class="mt-3" :columns="purposeColumns" :rows="purposes" :loading="loading" :empty-text="$tr('Nothing recorded yet.')" :row-id="purposeKey" :row-test-id="(p) => `purpose-${p.purpose}-${p.accountCode}`">
          <template #cell-purpose="{ row }"><span class="font-semibold text-admin-fg">{{ $tr(row.purposeTitle) }}</span></template>
          <template #cell-account="{ row }"><span class="text-admin-subtle">{{ row.accountNumber }} · {{ $tr(row.accountTitle) }}</span></template>
          <template #cell-debit="{ row }"><span class="text-admin-fg">{{ formatPrice(row.debit, row.currency) }}</span></template>
          <template #cell-credit="{ row }"><span class="text-admin-fg">{{ formatPrice(row.credit, row.currency) }}</span></template>
          <template #cell-net="{ row }"><span class="font-semibold text-admin-fg">{{ formatPrice(row.net, row.currency) }}</span></template>
        </DataTable>
      </section>

      <!-- Accounts -->
      <section v-if="tab === 'accounts'" class="rounded-xl border border-admin-line/20 bg-admin-surface p-4" data-testid="ledger-accounts">
        <p class="text-sm text-admin-subtle">Each account and what it holds now. Open one to see its entries.</p>
        <DataTable class="mt-3" :columns="accountColumns" :rows="accounts" :loading="loading" :empty-text="$tr('No accounts yet.')" :row-test-id="(a) => `account-${a.id}`" clickable @row-click="openStatement">
          <template #cell-account="{ row }"><span class="text-admin-fg">{{ row.accountNumber }} · {{ $tr(row.accountTitle) }}</span></template>
          <template #cell-category="{ row }"><span class="text-admin-subtle">{{ $tr(CATEGORIES[row.category]) }}</span></template>
          <template #cell-owner="{ row }"><span class="text-admin-subtle">{{ ownerOf(row) }}</span></template>
          <template #cell-balance="{ row }"><span class="font-semibold text-admin-fg">{{ formatPrice(row.balance, row.currency) }}</span></template>
        </DataTable>
      </section>

      <!-- Trial balance -->
      <section v-if="tab === 'trial'" class="space-y-4" data-testid="ledger-trial">
        <p v-if="!loading && !trial.length" class="rounded-xl border border-admin-line/20 bg-admin-surface p-4 text-sm text-admin-subtle">Nothing recorded yet.</p>
        <div v-for="tb in trial" :key="tb.currency" class="rounded-xl border border-admin-line/20 bg-admin-surface p-4">
          <div class="flex items-center justify-between">
            <h2 class="text-lg font-bold text-admin-fg">{{ tb.currency }}</h2>
            <span class="rounded-full px-2.5 py-0.5 text-xs font-semibold" :class="tb.balanced ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'" data-testid="trial-state">{{ $tr(tb.balanced ? 'Debits equal credits' : 'Out of balance') }}</span>
          </div>
          <!-- A statement, not a list to look through: no search, so the rows always add up to the totals under them. -->
          <DataTable class="mt-3" :columns="trialColumns" :rows="tb.rows" :row-id="(r) => r.accountCode" :searchable="false" :page-size="100">
            <template #cell-account="{ row }"><span class="text-admin-fg">{{ row.accountNumber }} · {{ $tr(row.accountTitle) }}</span></template>
            <template #cell-category="{ row }"><span class="text-admin-subtle">{{ $tr(CATEGORIES[row.category]) }}</span></template>
            <template #cell-debit="{ row }"><span class="text-admin-fg">{{ row.debit ? formatPrice(row.debit, tb.currency) : '' }}</span></template>
            <template #cell-credit="{ row }"><span class="text-admin-fg">{{ row.credit ? formatPrice(row.credit, tb.currency) : '' }}</span></template>
          </DataTable>
          <p class="mt-3 flex flex-wrap justify-end gap-x-6 gap-y-1 px-4 text-sm font-bold text-admin-fg" data-testid="trial-totals">
            <span>Total</span>
            <span><span class="font-normal text-admin-subtle">Debit</span> {{ formatPrice(tb.totalDebit, tb.currency) }}</span>
            <span><span class="font-normal text-admin-subtle">Credit</span> {{ formatPrice(tb.totalCredit, tb.currency) }}</span>
          </p>
          <!-- Commitments and waivers: a value, no money. Not in the totals above. -->
          <div v-if="tb.memoRows.length" class="mt-4 border-t border-admin-line/20 pt-3" data-testid="trial-memo">
            <h3 class="text-sm font-bold text-admin-fg">Commitments and waivers</h3>
            <p class="text-xs text-admin-subtle">Tender awards, approved loans, waived deposits and complimentary packages. No money moved, so they are kept out of the totals.</p>
            <ul class="mt-2 text-sm">
              <li v-for="r in tb.memoRows" :key="r.accountCode" class="flex justify-between py-1 text-admin-fg"><span>{{ r.accountNumber }} · {{ $tr(r.accountTitle) }}</span><span>{{ formatPrice(r.debit || r.credit, tb.currency) }}</span></li>
            </ul>
          </div>
        </div>
      </section>

      <LedgerPayouts v-if="tab === 'payouts'" @approvals="open('journal')" />
      <LedgerFinanceEntries v-if="tab === 'journal'" ref="journal" @open="show" @decided="reloadRecord" />
      <LedgerIntegrity v-if="tab === 'integrity'" @repaired="reloadRecord" />
    </div>

    <!-- One transaction, with its debit and credit entries -->
    <PopUp v-if="detail" tone="admin" size="xl" :title="detail.referenceNumber" testid="ledger-detail" @close="closeDetail">
      <p class="text-sm text-admin-fg">{{ $tr(detail.typeTitle) }} · {{ $tr(detail.purposeTitle) }}</p>
      <p class="mt-1 text-xs text-admin-subtle">{{ detail.description }}</p>
      <dl class="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-3">
        <div><dt class="text-xs text-admin-subtle">Date</dt><dd class="text-admin-fg">{{ dayTime(detail.transactionDate) }}</dd></div>
        <div><dt class="text-xs text-admin-subtle">Amount</dt><dd class="font-semibold text-admin-fg">{{ formatPrice(detail.amount, detail.currency) }}</dd></div>
        <div><dt class="text-xs text-admin-subtle">Order</dt><dd class="text-admin-fg">{{ detail.orderReference || '—' }}</dd></div>
        <div><dt class="text-xs text-admin-subtle">From</dt><dd class="text-admin-fg">{{ detail.payerName || '—' }}</dd></div>
        <div><dt class="text-xs text-admin-subtle">To</dt><dd class="text-admin-fg">{{ detail.payeeName || '—' }}</dd></div>
        <div><dt class="text-xs text-admin-subtle">Paid through</dt><dd class="text-admin-fg">{{ detail.channel ? $tr(channelTitle(detail.channel)) : '—' }}<span v-if="detail.provider"> · {{ detail.provider }}</span></dd></div>
        <div class="col-span-2 sm:col-span-3"><dt class="text-xs text-admin-subtle">Outside reference</dt><dd class="break-all text-admin-fg">{{ detail.externalReference || '—' }}</dd></div>
      </dl>

      <div class="mt-3 flex flex-wrap items-center gap-2 text-xs" data-testid="ledger-links">
        <span v-for="l in detail.links" :key="l.type + l.refId" class="rounded-full border border-admin-line/30 px-2.5 py-1 text-admin-fg"><span class="text-admin-subtle">{{ $tr(l.typeTitle) }}:</span> {{ l.label || '—' }}<span v-if="l.amount"> · {{ formatPrice(l.amount, detail.currency) }}</span></span>
        <button type="button" class="font-semibold text-admin-nav hover:underline" data-testid="ledger-open-operation" @click="showOperation(detail.operationId)">Everything about this sale</button>
      </div>
      <p v-if="detail.baseAmount" class="mt-2 text-xs text-admin-subtle"><span>Stood for</span> {{ formatPrice(detail.baseAmount, detail.baseCurrency || 'ETB') }}<span v-if="detail.exchangeRate"> · <span>rate</span> {{ detail.exchangeRate }}</span></p>
      <p v-if="detail.goodsVatAmount" class="mt-1 text-xs text-admin-subtle"><span>Includes the seller's VAT of</span> {{ formatPrice(detail.goodsVatAmount, detail.currency) }}</p>

      <div class="mt-4" data-testid="ledger-items">
        <DataTable :columns="itemColumns" :rows="detail.items || []" :searchable="false">
          <template #cell-account="{ row }"><span class="text-admin-fg">{{ row.accountNumber }} · {{ $tr(row.accountTitle) }}</span><span v-if="row.ownerName" class="block text-xs text-admin-subtle">{{ row.ownerName }}</span></template>
          <template #cell-purpose="{ row }"><span class="text-admin-subtle">{{ $tr(row.purposeTitle) }}</span></template>
          <template #cell-debit="{ row }"><span class="text-admin-fg">{{ row.debitAmount ? formatPrice(row.debitAmount, detail.currency) : '' }}</span></template>
          <template #cell-credit="{ row }"><span class="text-admin-fg">{{ row.creditAmount ? formatPrice(row.creditAmount, detail.currency) : '' }}</span></template>
          <template #cell-balanceAfter="{ row }"><span class="text-admin-subtle">{{ formatPrice(row.balanceAfter, detail.currency) }}</span></template>
        </DataTable>
      </div>

      <p v-if="detail.relationship === 'REVERSING'" class="mt-3 text-xs text-admin-subtle">This transaction reverses an earlier one. <button type="button" class="font-semibold text-admin-nav hover:underline" @click="show(detail.relatedTransactionId!)">Open it</button></p>
      <p v-else-if="detail.reversedById" class="mt-3 text-xs text-admin-subtle">This transaction was reversed. <button type="button" class="font-semibold text-admin-nav hover:underline" @click="show(detail.reversedById!)">Open the reversal</button></p>
      <form v-else class="mt-4 border-t border-admin-line/20 pt-4" novalidate @submit.prevent="reverse">
        <label for="reverse-reason" class="block text-sm font-medium text-admin-fg">Ask to reverse this transaction</label>
        <p class="text-xs text-admin-subtle">A second person approves it under Finance entries. The reversal mirrors this transaction and corrects the books only; the order or payment it came from is not changed.</p>
        <div class="mt-2 flex flex-wrap gap-2">
          <input id="reverse-reason" v-model="reverseReason" type="text" maxlength="300" class="min-w-0 flex-1 rounded-lg border border-admin-line/30 bg-transparent px-3 py-1.5 text-sm text-admin-fg" placeholder="Why it is being reversed" data-testid="reverse-reason" />
          <button type="submit" class="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-60" :disabled="busy || !reverseReason.trim()" data-testid="reverse-confirm">Send for approval</button>
        </div>
        <p v-if="reverseSent" class="mt-2 text-xs font-semibold text-green-700" role="status" data-testid="reverse-sent">Sent. It is waiting under Finance entries.</p>
      </form>
      <p v-if="detailError" class="mt-3 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert" data-testid="ledger-detail-error">{{ detailError }}</p>
    </PopUp>

    <!-- A sale or deal: what it concerns and every transaction recorded for it -->
    <PopUp v-if="operation" tone="admin" size="xl" :title="operation.reference || $tr(operation.kindTitle)" testid="ledger-operation" @close="operation = null">
      <p class="text-sm text-admin-fg">{{ $tr(operation.kindTitle) }}<span v-if="operation.title"> · {{ operation.title }}</span></p>
      <p class="mt-1 text-xs text-admin-subtle">{{ [operation.buyerName, operation.sellerName].filter(Boolean).join(' → ') }}</p>
      <div v-if="operation.links.length" class="mt-3 flex flex-wrap gap-2 text-xs">
        <span v-for="l in operation.links" :key="l.type + l.refId" class="rounded-full border border-admin-line/30 px-2.5 py-1 text-admin-fg"><span class="text-admin-subtle">{{ $tr(l.typeTitle) }}:</span> {{ l.label || '—' }}<span v-if="l.amount"> · {{ formatPrice(l.amount, operation.transactions?.[0]?.currency || 'ETB') }}</span></span>
      </div>
      <div class="mt-4" data-testid="ledger-operation-transactions">
        <DataTable :columns="operationColumns" :rows="operation.transactions || []" :searchable="false" clickable @row-click="(t) => show(t.id)">
          <template #cell-transactionDate="{ row }"><span class="text-admin-subtle">{{ day(row.transactionDate) }}</span></template>
          <template #cell-referenceNumber="{ row }"><span class="font-mono text-xs text-admin-fg">{{ row.referenceNumber }}</span></template>
          <template #cell-type="{ row }"><span class="text-admin-fg">{{ $tr(row.typeTitle) }}</span></template>
          <template #cell-purpose="{ row }"><span class="text-admin-subtle">{{ $tr(row.purposeTitle) }}</span></template>
          <template #cell-amount="{ row }"><span class="font-semibold text-admin-fg">{{ formatPrice(row.amount, row.currency) }}</span></template>
        </DataTable>
      </div>
    </PopUp>

    <!-- One account's entries -->
    <PopUp v-if="statementOf" tone="admin" size="xl" :title="`${statementOf.accountNumber} · ${$tr(statementOf.accountTitle)}`" testid="ledger-statement" @close="statementOf = null">
      <p class="text-sm text-admin-subtle">{{ statementOf.ownerName || $tr('Platform') }} · {{ formatPrice(statementOf.balance, statementOf.currency) }}</p>
      <p v-if="statementError" class="mt-3 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{{ statementError }}</p>
      <DataTable class="mt-3" :columns="statementColumns" :rows="statement" :loading="statementLoading" :searchable="false" server :page="statementPage" :total="statementTotal" :page-size="100" :server-fields="NEWEST_FIRST" @query="(q) => loadStatement(q.page, q.size)">
        <template #cell-transactionDate="{ row }"><span class="text-admin-subtle">{{ row.transactionDate ? day(row.transactionDate) : '' }}</span></template>
        <template #cell-referenceNumber="{ row }"><span class="font-mono text-xs text-admin-fg">{{ row.referenceNumber }}<span v-if="row.orderReference" class="block font-sans text-admin-subtle">{{ row.orderReference }}</span></span></template>
        <template #cell-purpose="{ row }"><span class="text-admin-subtle">{{ $tr(row.purposeTitle) }}</span></template>
        <template #cell-debit="{ row }"><span class="text-admin-fg">{{ row.debitAmount ? formatPrice(row.debitAmount, statementOf.currency) : '' }}</span></template>
        <template #cell-credit="{ row }"><span class="text-admin-fg">{{ row.creditAmount ? formatPrice(row.creditAmount, statementOf.currency) : '' }}</span></template>
        <template #cell-balanceAfter="{ row }"><span class="text-admin-subtle">{{ formatPrice(row.balanceAfter, statementOf.currency) }}</span></template>
      </DataTable>
    </PopUp>
  </AdminLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import AdminLayout from '@/features/admin/components/AdminLayout.vue'
import DataTable from '@/shared/components/DataTable.vue'
import PopUp from '@/shared/components/PopUp.vue'
import { tr } from '@/i18n/autoText'
import { formatPrice } from '@/shared/utils'
import LedgerFinanceEntries from './LedgerFinanceEntries.vue'
import LedgerIntegrity from './LedgerIntegrity.vue'
import LedgerPayouts from './LedgerPayouts.vue'
import { ledgerApi, PURPOSES } from './ledger.api'
import type { LedgerAccount, LedgerFilter, LedgerItem, LedgerOperation, LedgerTransaction, LedgerType, LinkSummary, PurposeSummary, TrialBalance } from './ledger.api'

type Tab = 'transactions' | 'purposes' | 'accounts' | 'trial' | 'payouts' | 'journal' | 'integrity'
const TABS: { key: Tab; label: string }[] = [
  { key: 'transactions', label: 'Transactions' },
  { key: 'purposes', label: 'By purpose' },
  { key: 'accounts', label: 'Accounts' },
  { key: 'trial', label: 'Trial balance' },
  { key: 'payouts', label: 'Payouts to sellers' },
  { key: 'journal', label: 'Finance entries' },
  { key: 'integrity', label: 'Integrity' }
]
const CHANNELS = [
  { value: 'GATEWAY', title: 'Payment provider' },
  { value: 'BANK_TRANSFER', title: 'Bank transfer' },
  { value: 'DIRECT_TO_SELLER', title: 'Paid to the seller directly' }
]
const CATEGORIES: Record<string, string> = { ASSET: 'Asset', LIABILITY: 'Liability', INCOME: 'Income', EXPENSE: 'Expense', EQUITY: 'Equity', MEMO: 'Memo' }
const channelTitle = (c: string) => CHANNELS.find((x) => x.value === c)?.title || c

const route = useRoute()

const tab = ref<Tab>('transactions')
const loading = ref(false)
const busy = ref(false)
const error = ref<string | null>(null)

const filter = reactive<LedgerFilter>({ q: '', purpose: '', type: '', channel: '', from: '', to: '' })
const types = ref<LedgerType[]>([])
const transactions = ref<LedgerTransaction[]>([])
const page = ref(0)
const totalPages = ref(0)
const total = ref(0)
const purposes = ref<PurposeSummary[]>([])
const accounts = ref<LedgerAccount[]>([])
const trial = ref<TrialBalance[]>([])

const detail = ref<LedgerTransaction | null>(null)
const detailError = ref<string | null>(null)
const reverseReason = ref('')
const reverseSent = ref(false)
const operation = ref<LedgerOperation | null>(null)
/** Set when the ledger was opened from a property, a listing or a tender. */
const record = ref<LinkSummary | null>(null)
const journal = ref<InstanceType<typeof LedgerFinanceEntries> | null>(null)
const statementOf = ref<LedgerAccount | null>(null)
const statement = ref<LedgerItem[]>([])
const statementError = ref<string | null>(null)
const statementLoading = ref(false)
const statementPage = ref(0)
const statementPages = ref(0)
const statementTotal = ref(0)

const message = (e: any, fallback: string) => e?.response?.data?.message || fallback
const day = (iso: string) => new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
const dayTime = (iso: string) => new Date(iso).toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })

async function load(what: () => Promise<void>) {
  loading.value = true
  error.value = null
  try {
    await what()
  } catch (e) {
    error.value = message(e, 'Could not load the ledger')
  } finally {
    loading.value = false
  }
}

// The ledger is read in the order it was written, newest first: the server searches and filters
// the whole of it with the controls above the table, and offers no other order.
const NEWEST_FIRST = {}
const rowsPerPage = ref(25)
function go(to: number, size = rowsPerPage.value) {
  rowsPerPage.value = size
  return load(async () => {
    const result = await ledgerApi.transactions({ ...filter, ...linkFilter() }, to, size)
    transactions.value = result.content
    page.value = result.number
    totalPages.value = result.totalPages
    total.value = result.totalElements
  })
}
const search = () => go(0)

function open(next: Tab) {
  tab.value = next
  if (next === 'journal' || next === 'integrity' || next === 'payouts') return
  if (next === 'transactions') return go(page.value)
  if (next === 'purposes') return load(async () => void (purposes.value = await ledgerApi.byPurpose()))
  if (next === 'accounts') return load(async () => void (accounts.value = await ledgerApi.accounts()))
  return load(async () => void (trial.value = await ledgerApi.trialBalance()))
}

async function show(id: string) {
  detailError.value = null
  reverseReason.value = ''
  reverseSent.value = false
  try {
    detail.value = await ledgerApi.transaction(id)
  } catch (e) {
    error.value = message(e, 'Could not open the transaction')
  }
}
function closeDetail() {
  detail.value = null
}

/** A reversal is a finance entry: it is posted once a second person approves it. */
async function reverse() {
  if (!detail.value) return
  busy.value = true
  detailError.value = null
  try {
    await ledgerApi.prepare({ kind: 'REVERSAL', targetTransactionId: detail.value.id, note: reverseReason.value.trim() })
    reverseReason.value = ''
    reverseSent.value = true
    // Asked from the finance entries: the request joins the list behind this pop-up.
    journal.value?.reload()
  } catch (e) {
    detailError.value = message(e, 'Could not ask for the reversal')
  } finally {
    busy.value = false
  }
}

async function showOperation(id: string) {
  try {
    operation.value = await ledgerApi.operation(id)
  } catch (e) {
    error.value = message(e, 'Could not open the sale')
  }
}

/** What a transaction is for, in a few words: the record its sale concerns. */
function subject(t: LedgerTransaction) {
  const first = t.links.find((l) => l.label)
  const more = t.links.filter((l) => l.label).length - 1
  return first ? first.label + (more > 0 ? ` +${more}` : '') : t.operationTitle || '—'
}

/** Who paid whom. */
const parties = (t: LedgerTransaction) => [t.payerName, t.payeeName].filter(Boolean).join(' → ')
const ownerOf = (a: LedgerAccount) => a.ownerName || tr(a.ownerType === 'PLATFORM' ? 'Platform' : 'Not named')
const purposeKey = (p: PurposeSummary) => p.purpose + p.accountCode + p.currency
const accountName = (r: { accountNumber: number | string; accountTitle: string }) => `${r.accountNumber} · ${tr(r.accountTitle)}`

// What each table's columns hold. `value` is what a column is searched and sorted by when that is
// not the field itself: an amount as a number, a title in the reader's language.
const amount = (key: string, label: string, value: (r: any) => unknown, more = {}) => ({ key, label, align: 'right', value: (r: any) => Number(value(r) ?? 0), ...more })
const transactionColumns = computed(() => [
  { key: 'transactionDate', label: tr('Date'), nowrap: true },
  { key: 'referenceNumber', label: tr('Reference'), nowrap: true },
  { key: 'type', label: tr('What happened'), value: (t: LedgerTransaction) => tr(t.typeTitle) },
  { key: 'purpose', label: tr('Purpose'), value: (t: LedgerTransaction) => tr(t.purposeTitle) },
  { key: 'orderReference', label: tr('Order'), nowrap: true },
  { key: 'subject', label: tr('For'), value: subject },
  { key: 'parties', label: tr('From / to'), value: parties },
  amount('amount', tr('Amount'), (t) => t.amount, { nowrap: true })
])
/** The transactions of one sale: the same columns, without what the pop-up already says. */
const operationColumns = computed(() => transactionColumns.value.filter((c) => ['transactionDate', 'referenceNumber', 'type', 'purpose', 'amount'].includes(c.key)))
const purposeColumns = computed(() => [
  { key: 'purpose', label: tr('Purpose'), value: (p: PurposeSummary) => tr(p.purposeTitle) },
  { key: 'account', label: tr('Account'), value: accountName },
  amount('debit', tr('Debit'), (p) => p.debit),
  amount('credit', tr('Credit'), (p) => p.credit),
  amount('net', tr('Net'), (p) => p.net)
])
/** A record's own totals: what each purpose comes to. */
const recordColumns = computed(() => purposeColumns.value.filter((c) => ['purpose', 'account', 'net'].includes(c.key)))
const kind = () => ({ key: 'category', label: tr('Kind'), value: (r: { category: string }) => tr(CATEGORIES[r.category]) })
const accountColumns = computed(() => [
  { key: 'account', label: tr('Account'), value: accountName },
  { ...kind(), filter: 'select' },
  { key: 'owner', label: tr('Owner'), value: ownerOf },
  amount('balance', tr('Balance'), (a) => a.balance)
])
const trialColumns = computed(() => [{ key: 'account', label: tr('Account'), value: accountName }, kind(), amount('debit', tr('Debit'), (r) => r.debit), amount('credit', tr('Credit'), (r) => r.credit)])
const itemColumns = computed(() => [
  { key: 'account', label: tr('Account'), value: (i: LedgerItem) => `${accountName(i)} ${i.ownerName || ''}`.trim() },
  { key: 'purpose', label: tr('Purpose'), value: (i: LedgerItem) => tr(i.purposeTitle) },
  amount('debit', tr('Debit'), (i) => i.debitAmount),
  amount('credit', tr('Credit'), (i) => i.creditAmount),
  amount('balanceAfter', tr('Balance after'), (i) => i.balanceAfter)
])
const statementColumns = computed(() => [
  { key: 'transactionDate', label: tr('Date'), nowrap: true },
  { key: 'referenceNumber', label: tr('Reference'), value: (i: LedgerItem) => `${i.referenceNumber || ''} ${i.orderReference || ''}`.trim() },
  { key: 'purpose', label: tr('Purpose'), value: (i: LedgerItem) => tr(i.purposeTitle) },
  amount('debit', tr('Debit'), (i) => i.debitAmount),
  amount('credit', tr('Credit'), (i) => i.creditAmount),
  amount('balanceAfter', tr('Balance'), (i) => i.balanceAfter)
])

const linkFilter = () => (route.query.linkType && route.query.linkId ? { linkType: String(route.query.linkType), linkId: String(route.query.linkId) } : {})

async function reloadRecord() {
  const link = linkFilter()
  record.value = null
  if (!link.linkType) return
  try {
    record.value = await ledgerApi.linkSummary(link.linkType, link.linkId!)
  } catch (e) {
    error.value = message(e, 'Could not load the money of this record')
  }
}

function openStatement(account: LedgerAccount) {
  statementOf.value = account
  statement.value = []
  statementPage.value = 0
  statementPages.value = 0
  statementTotal.value = 0
  return loadStatement(0)
}

/** One page of the account's entries; the table asks for the others. */
async function loadStatement(to: number, size = 100) {
  const account = statementOf.value
  if (!account) return
  statementLoading.value = true
  statementError.value = null
  try {
    const result = await ledgerApi.statement(account.id, to, size)
    // The reader may have opened another account meanwhile.
    if (statementOf.value?.id !== account.id) return
    statement.value = result.content
    statementPage.value = result.number
    statementPages.value = result.totalPages
    statementTotal.value = result.totalElements
  } catch (e) {
    statementError.value = message(e, 'Could not load the entries')
  } finally {
    statementLoading.value = false
  }
}

onMounted(async () => {
  try {
    types.value = await ledgerApi.types()
  } catch {
    types.value = []
  }
  await Promise.all([go(0), reloadRecord()])
})

// Opened for another record, or back to the whole ledger.
watch(
  () => [route.query.linkType, route.query.linkId],
  () => {
    tab.value = 'transactions'
    reloadRecord()
    go(0)
  }
)
</script>
