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
        <table v-if="record.totals.length" class="mt-3 w-full text-left text-sm">
          <tbody class="divide-y divide-admin-line/10">
            <tr v-for="p in record.totals" :key="p.purpose + p.accountCode + p.currency">
              <td class="py-1.5 pr-3 font-semibold text-admin-fg">{{ $tr(p.purposeTitle) }}</td>
              <td class="py-1.5 pr-3 text-admin-subtle">{{ p.accountNumber }} · {{ $tr(p.accountTitle) }}</td>
              <td class="py-1.5 text-right font-semibold text-admin-fg">{{ formatPrice(p.net, p.currency) }}</td>
            </tr>
          </tbody>
        </table>
      </section>

      <div class="flex flex-wrap gap-2" role="tablist">
        <button v-for="tabItem in TABS" :key="tabItem.key" type="button" role="tab" :aria-selected="tab === tabItem.key" class="rounded-full border px-4 py-1.5 text-sm font-semibold" :class="tab === tabItem.key ? 'border-admin-accent bg-admin-accent text-admin-accent-fg' : 'border-admin-line/30 text-admin-fg hover:bg-admin-line/10'" :data-testid="`ledger-tab-${tabItem.key}`" @click="open(tabItem.key)">{{ $tr(tabItem.label) }}</button>
      </div>

      <!-- Transactions -->
      <section v-if="tab === 'transactions'" class="rounded-xl border border-admin-line/20 bg-admin-surface p-4" data-testid="ledger-transactions">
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

        <p v-if="!loading && !transactions.length" class="mt-4 text-sm text-admin-subtle" data-testid="ledger-empty">No transactions match.</p>
        <div v-else class="mt-4 overflow-x-auto">
          <table class="w-full min-w-[860px] text-left text-sm">
            <thead class="text-xs uppercase tracking-wide text-admin-subtle">
              <tr><th class="py-2 pr-3">Date</th><th class="py-2 pr-3">Reference</th><th class="py-2 pr-3">What happened</th><th class="py-2 pr-3">Purpose</th><th class="py-2 pr-3">Order</th><th class="py-2 pr-3">For</th><th class="py-2 pr-3">From / to</th><th class="py-2 text-right">Amount</th></tr>
            </thead>
            <tbody class="divide-y divide-admin-line/10">
              <tr v-for="t in transactions" :key="t.id" class="cursor-pointer hover:bg-admin-line/5" :data-testid="`ledger-row-${t.referenceNumber}`" @click="show(t.id)">
                <td class="whitespace-nowrap py-2 pr-3 text-admin-subtle">{{ day(t.transactionDate) }}</td>
                <td class="whitespace-nowrap py-2 pr-3 font-mono text-xs text-admin-fg">{{ t.referenceNumber }}</td>
                <td class="py-2 pr-3 text-admin-fg">{{ $tr(t.typeTitle) }}<span v-if="t.relationship === 'REVERSING'" class="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">Reversal</span><span v-else-if="t.reversedById" class="ml-2 rounded-full bg-gray-200 px-2 py-0.5 text-[11px] font-semibold text-gray-700">Reversed</span></td>
                <td class="py-2 pr-3 text-admin-fg">{{ $tr(t.purposeTitle) }}</td>
                <td class="whitespace-nowrap py-2 pr-3 text-admin-subtle">{{ t.orderReference || '—' }}</td>
                <td class="py-2 pr-3 text-admin-subtle">{{ subject(t) }}</td>
                <td class="py-2 pr-3 text-admin-subtle">{{ [t.payerName, t.payeeName].filter(Boolean).join(' → ') || '—' }}</td>
                <td class="whitespace-nowrap py-2 text-right font-semibold text-admin-fg">{{ formatPrice(t.amount, t.currency) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-if="totalPages > 1" class="mt-4 flex items-center justify-between text-sm text-admin-subtle">
          <button type="button" class="rounded-lg border border-admin-line/30 px-3 py-1 disabled:opacity-40" :disabled="page === 0" @click="go(page - 1)">Previous</button>
          <span>{{ page + 1 }} / {{ totalPages }} · {{ total }}</span>
          <button type="button" class="rounded-lg border border-admin-line/30 px-3 py-1 disabled:opacity-40" :disabled="page + 1 >= totalPages" @click="go(page + 1)">Next</button>
        </div>
      </section>

      <!-- By purpose -->
      <section v-if="tab === 'purposes'" class="rounded-xl border border-admin-line/20 bg-admin-surface p-4" data-testid="ledger-purposes">
        <p class="text-sm text-admin-subtle">What was recorded for each purpose, on each account it touched.</p>
        <p v-if="!loading && !purposes.length" class="mt-4 text-sm text-admin-subtle">Nothing recorded yet.</p>
        <table v-else class="mt-3 w-full text-left text-sm">
          <thead class="text-xs uppercase tracking-wide text-admin-subtle"><tr><th class="py-2 pr-3">Purpose</th><th class="py-2 pr-3">Account</th><th class="py-2 pr-3 text-right">Debit</th><th class="py-2 pr-3 text-right">Credit</th><th class="py-2 text-right">Net</th></tr></thead>
          <tbody class="divide-y divide-admin-line/10">
            <tr v-for="p in purposes" :key="p.purpose + p.accountCode + p.currency" :data-testid="`purpose-${p.purpose}-${p.accountCode}`">
              <td class="py-2 pr-3 font-semibold text-admin-fg">{{ $tr(p.purposeTitle) }}</td>
              <td class="py-2 pr-3 text-admin-subtle">{{ p.accountNumber }} · {{ $tr(p.accountTitle) }}</td>
              <td class="py-2 pr-3 text-right text-admin-fg">{{ formatPrice(p.debit, p.currency) }}</td>
              <td class="py-2 pr-3 text-right text-admin-fg">{{ formatPrice(p.credit, p.currency) }}</td>
              <td class="py-2 text-right font-semibold text-admin-fg">{{ formatPrice(p.net, p.currency) }}</td>
            </tr>
          </tbody>
        </table>
      </section>

      <!-- Accounts -->
      <section v-if="tab === 'accounts'" class="rounded-xl border border-admin-line/20 bg-admin-surface p-4" data-testid="ledger-accounts">
        <p class="text-sm text-admin-subtle">Each account and what it holds now. Open one to see its entries.</p>
        <p v-if="!loading && !accounts.length" class="mt-4 text-sm text-admin-subtle">No accounts yet.</p>
        <table v-else class="mt-3 w-full text-left text-sm">
          <thead class="text-xs uppercase tracking-wide text-admin-subtle"><tr><th class="py-2 pr-3">Account</th><th class="py-2 pr-3">Kind</th><th class="py-2 pr-3">Owner</th><th class="py-2 text-right">Balance</th></tr></thead>
          <tbody class="divide-y divide-admin-line/10">
            <tr v-for="a in accounts" :key="a.id" class="cursor-pointer hover:bg-admin-line/5" :data-testid="`account-${a.id}`" @click="openStatement(a)">
              <td class="py-2 pr-3 text-admin-fg">{{ a.accountNumber }} · {{ $tr(a.accountTitle) }}</td>
              <td class="py-2 pr-3 text-admin-subtle">{{ $tr(CATEGORIES[a.category]) }}</td>
              <td class="py-2 pr-3 text-admin-subtle">{{ a.ownerName || $tr(a.ownerType === 'PLATFORM' ? 'Platform' : 'Not named') }}</td>
              <td class="py-2 text-right font-semibold text-admin-fg">{{ formatPrice(a.balance, a.currency) }}</td>
            </tr>
          </tbody>
        </table>
      </section>

      <!-- Trial balance -->
      <section v-if="tab === 'trial'" class="space-y-4" data-testid="ledger-trial">
        <p v-if="!loading && !trial.length" class="rounded-xl border border-admin-line/20 bg-admin-surface p-4 text-sm text-admin-subtle">Nothing recorded yet.</p>
        <div v-for="tb in trial" :key="tb.currency" class="rounded-xl border border-admin-line/20 bg-admin-surface p-4">
          <div class="flex items-center justify-between">
            <h2 class="text-lg font-bold text-admin-fg">{{ tb.currency }}</h2>
            <span class="rounded-full px-2.5 py-0.5 text-xs font-semibold" :class="tb.balanced ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'" data-testid="trial-state">{{ $tr(tb.balanced ? 'Debits equal credits' : 'Out of balance') }}</span>
          </div>
          <table class="mt-3 w-full text-left text-sm">
            <thead class="text-xs uppercase tracking-wide text-admin-subtle"><tr><th class="py-2 pr-3">Account</th><th class="py-2 pr-3">Kind</th><th class="py-2 pr-3 text-right">Debit</th><th class="py-2 text-right">Credit</th></tr></thead>
            <tbody class="divide-y divide-admin-line/10">
              <tr v-for="r in tb.rows" :key="r.accountCode">
                <td class="py-2 pr-3 text-admin-fg">{{ r.accountNumber }} · {{ $tr(r.accountTitle) }}</td>
                <td class="py-2 pr-3 text-admin-subtle">{{ $tr(CATEGORIES[r.category]) }}</td>
                <td class="py-2 pr-3 text-right text-admin-fg">{{ r.debit ? formatPrice(r.debit, tb.currency) : '' }}</td>
                <td class="py-2 text-right text-admin-fg">{{ r.credit ? formatPrice(r.credit, tb.currency) : '' }}</td>
              </tr>
            </tbody>
            <tfoot><tr class="border-t border-admin-line/30 font-bold text-admin-fg"><td class="py-2 pr-3" colspan="2">Total</td><td class="py-2 pr-3 text-right">{{ formatPrice(tb.totalDebit, tb.currency) }}</td><td class="py-2 text-right">{{ formatPrice(tb.totalCredit, tb.currency) }}</td></tr></tfoot>
          </table>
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
      <LedgerFinanceEntries v-if="tab === 'journal'" ref="journal" @open="show" />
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

      <table class="mt-4 w-full text-left text-sm" data-testid="ledger-items">
        <thead class="text-xs uppercase tracking-wide text-admin-subtle"><tr><th class="py-2 pr-3">Account</th><th class="py-2 pr-3">Purpose</th><th class="py-2 pr-3 text-right">Debit</th><th class="py-2 pr-3 text-right">Credit</th><th class="py-2 text-right">Balance after</th></tr></thead>
        <tbody class="divide-y divide-admin-line/10">
          <tr v-for="i in detail.items || []" :key="i.id">
            <td class="py-2 pr-3 text-admin-fg">{{ i.accountNumber }} · {{ $tr(i.accountTitle) }}<span v-if="i.ownerName" class="block text-xs text-admin-subtle">{{ i.ownerName }}</span></td>
            <td class="py-2 pr-3 text-admin-subtle">{{ $tr(i.purposeTitle) }}</td>
            <td class="py-2 pr-3 text-right text-admin-fg">{{ i.debitAmount ? formatPrice(i.debitAmount, detail.currency) : '' }}</td>
            <td class="py-2 pr-3 text-right text-admin-fg">{{ i.creditAmount ? formatPrice(i.creditAmount, detail.currency) : '' }}</td>
            <td class="py-2 text-right text-admin-subtle">{{ formatPrice(i.balanceAfter, detail.currency) }}</td>
          </tr>
        </tbody>
      </table>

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
      <table class="mt-4 w-full text-left text-sm" data-testid="ledger-operation-transactions">
        <thead class="text-xs uppercase tracking-wide text-admin-subtle"><tr><th class="py-2 pr-3">Date</th><th class="py-2 pr-3">Reference</th><th class="py-2 pr-3">What happened</th><th class="py-2 pr-3">Purpose</th><th class="py-2 text-right">Amount</th></tr></thead>
        <tbody class="divide-y divide-admin-line/10">
          <tr v-for="t in operation.transactions || []" :key="t.id" class="cursor-pointer hover:bg-admin-line/5" @click="show(t.id)">
            <td class="whitespace-nowrap py-2 pr-3 text-admin-subtle">{{ day(t.transactionDate) }}</td>
            <td class="whitespace-nowrap py-2 pr-3 font-mono text-xs text-admin-fg">{{ t.referenceNumber }}</td>
            <td class="py-2 pr-3 text-admin-fg">{{ $tr(t.typeTitle) }}</td>
            <td class="py-2 pr-3 text-admin-subtle">{{ $tr(t.purposeTitle) }}</td>
            <td class="whitespace-nowrap py-2 text-right font-semibold text-admin-fg">{{ formatPrice(t.amount, t.currency) }}</td>
          </tr>
        </tbody>
      </table>
    </PopUp>

    <!-- One account's entries -->
    <PopUp v-if="statementOf" tone="admin" size="xl" :title="`${statementOf.accountNumber} · ${$tr(statementOf.accountTitle)}`" testid="ledger-statement" @close="statementOf = null">
      <p class="text-sm text-admin-subtle">{{ statementOf.ownerName || $tr('Platform') }} · {{ formatPrice(statementOf.balance, statementOf.currency) }}</p>
      <p v-if="statementError" class="mt-3 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{{ statementError }}</p>
      <table class="mt-3 w-full text-left text-sm">
        <thead class="text-xs uppercase tracking-wide text-admin-subtle"><tr><th class="py-2 pr-3">Date</th><th class="py-2 pr-3">Reference</th><th class="py-2 pr-3">Purpose</th><th class="py-2 pr-3 text-right">Debit</th><th class="py-2 pr-3 text-right">Credit</th><th class="py-2 text-right">Balance</th></tr></thead>
        <tbody class="divide-y divide-admin-line/10">
          <tr v-for="i in statement" :key="i.id">
            <td class="whitespace-nowrap py-2 pr-3 text-admin-subtle">{{ i.transactionDate ? day(i.transactionDate) : '' }}</td>
            <td class="py-2 pr-3 font-mono text-xs text-admin-fg">{{ i.referenceNumber }}<span v-if="i.orderReference" class="block font-sans text-admin-subtle">{{ i.orderReference }}</span></td>
            <td class="py-2 pr-3 text-admin-subtle">{{ $tr(i.purposeTitle) }}</td>
            <td class="py-2 pr-3 text-right text-admin-fg">{{ i.debitAmount ? formatPrice(i.debitAmount, statementOf.currency) : '' }}</td>
            <td class="py-2 pr-3 text-right text-admin-fg">{{ i.creditAmount ? formatPrice(i.creditAmount, statementOf.currency) : '' }}</td>
            <td class="py-2 text-right text-admin-subtle">{{ formatPrice(i.balanceAfter, statementOf.currency) }}</td>
          </tr>
        </tbody>
      </table>
    </PopUp>
  </AdminLayout>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import AdminLayout from '@/features/admin/components/AdminLayout.vue'
import PopUp from '@/shared/components/PopUp.vue'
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

function go(to: number) {
  return load(async () => {
    const result = await ledgerApi.transactions({ ...filter, ...linkFilter() }, to)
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

async function openStatement(account: LedgerAccount) {
  statementOf.value = account
  statement.value = []
  statementError.value = null
  try {
    statement.value = (await ledgerApi.statement(account.id, 0, 100)).content
  } catch (e) {
    statementError.value = message(e, 'Could not load the entries')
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
