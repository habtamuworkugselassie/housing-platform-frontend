<template>
  <!-- Whether the books miss nothing and add up, and the way to bring them up to date. -->
  <section class="space-y-4" data-testid="ledger-integrity">
    <div class="rounded-xl border border-admin-line/20 bg-admin-surface p-4">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 class="text-lg font-bold text-admin-fg">Are the books complete?</h2>
          <p class="mt-1 max-w-2xl text-sm text-admin-subtle">Every order, payment and reservation is compared with the ledger, every balance with its entries, and debits with credits. This also runs every night.</p>
        </div>
        <span v-if="report" class="rounded-full px-2.5 py-0.5 text-xs font-semibold" :class="report.healthy ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'" data-testid="integrity-state">{{ $tr(report.healthy ? 'Nothing missing' : 'Needs attention') }}</span>
      </div>
      <p v-if="error" class="mt-3 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{{ error }}</p>
      <p v-if="notice" class="mt-3 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-800" role="status" data-testid="integrity-notice">{{ notice }}</p>
      <div class="mt-3 flex flex-wrap gap-2">
        <button type="button" class="rounded-lg border border-admin-line/30 px-3 py-1.5 text-sm font-semibold text-admin-fg disabled:opacity-60" :disabled="busy" data-testid="integrity-check" @click="check">Check again</button>
        <button type="button" class="rounded-lg bg-admin-accent px-3 py-1.5 text-sm font-semibold text-admin-accent-fg disabled:opacity-60" :disabled="busy" data-testid="integrity-repair" @click="repair">Record what is missing</button>
      </div>
    </div>

    <template v-if="report">
      <div class="rounded-xl border border-admin-line/20 bg-admin-surface p-4">
        <h3 class="font-bold text-admin-fg">Records against the ledger</h3>
        <DataTable class="mt-2" :columns="bookColumns" :rows="report.books" :row-id="(b) => b.name" :row-test-id="(b) => `integrity-book-${b.name}`" :searchable="false">
          <template #cell-name="{ row }"><span class="text-admin-fg">{{ $tr(row.name) }}</span></template>
          <template #cell-expected="{ row }"><span class="text-admin-fg">{{ row.expected }}</span></template>
          <template #cell-recorded="{ row }"><span class="text-admin-fg">{{ row.recorded }}</span></template>
          <template #cell-gaps="{ row }"><span class="font-semibold" :class="row.gaps.length ? 'text-red-600' : 'text-admin-fg'">{{ row.gaps.length }}</span></template>
        </DataTable>
        <!-- What is missing or differs, one row per fact: read only, the buttons above bring the books up to date. -->
        <DataTable
          v-if="gaps.length"
          class="mt-3"
          :columns="gapColumns"
          :rows="gaps"
          :row-id="(g) => g.idempotencyKey"
          :row-test-id="(g) => `integrity-gap-${g.idempotencyKey}`"
          storage-key="admin-ledger-integrity-gaps"
          data-testid="integrity-gaps"
        >
          <template #cell-orderReference="{ row }"><span class="text-admin-fg">{{ row.orderReference || '—' }}</span></template>
          <template #cell-amount="{ row }">{{ formatPrice(row.amount, row.currency) }}</template>
          <template #cell-recordedAmount="{ row }">
            <span v-if="row.recordedAmount == null">not recorded</span>
            <span v-else>{{ formatPrice(row.recordedAmount, row.currency) }}</span>
          </template>
        </DataTable>
      </div>

      <div class="rounded-xl border border-admin-line/20 bg-admin-surface p-4 text-sm">
        <h3 class="font-bold text-admin-fg">The books themselves</h3>
        <ul class="mt-2 space-y-1 text-admin-fg">
          <li data-testid="integrity-trial">{{ $tr(report.trialBalanced ? 'Debits equal credits.' : 'Debits do not equal credits.') }}</li>
          <li>{{ $tr(report.unbalancedTransactions.length ? 'Some transactions do not balance:' : 'Every transaction balances.') }} <span v-if="report.unbalancedTransactions.length" class="font-mono text-xs">{{ report.unbalancedTransactions.join(', ') }}</span></li>
          <li>{{ $tr(report.accountMismatches.length ? 'Some balances differ from their entries:' : 'Every balance matches its entries.') }}</li>
          <li v-for="m in report.accountMismatches" :key="m.accountId" class="pl-4 text-admin-subtle">{{ m.account }}<span v-if="m.owner"> · {{ m.owner }}</span>: {{ m.stored }} / {{ m.computed }}</li>
        </ul>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import DataTable from '@/shared/components/DataTable.vue'
import { formatPrice } from '@/shared/utils'
import { tr, trf } from '@/i18n/autoText'
import { ledgerApi } from './ledger.api'
import type { FactGap, IntegrityReport } from './ledger.api'

const emit = defineEmits<{ repaired: [] }>()
const report = ref<IntegrityReport | null>(null)
const busy = ref(false)
const error = ref<string | null>(null)
const notice = ref<string | null>(null)
const gaps = computed(() => (report.value?.books || []).flatMap((b) => b.gaps))
const bookColumns = computed(() => [
  { key: 'name', label: tr('Where the money comes from'), value: (b: { name: string }) => tr(b.name) },
  { key: 'expected', label: tr('Should be recorded'), align: 'right' },
  { key: 'recorded', label: tr('Recorded'), align: 'right' },
  { key: 'gaps', label: tr('Missing or different'), align: 'right', value: (b: { gaps: unknown[] }) => b.gaps.length }
])
const gapColumns = computed(() => [
  { key: 'orderReference', label: tr('Order') },
  { key: 'type', label: tr('Type') },
  { key: 'amount', label: tr('Amount'), align: 'right', nowrap: true, value: (g: FactGap) => Number(g.amount) },
  { key: 'recordedAmount', label: tr('Recorded'), align: 'right', nowrap: true, value: (g: FactGap) => (g.recordedAmount == null ? null : Number(g.recordedAmount)) }
])
const message = (e: any, fallback: string) => e?.response?.data?.message || fallback

async function check() {
  busy.value = true
  error.value = null
  try {
    report.value = await ledgerApi.integrity()
  } catch (e) {
    error.value = message(e, 'Could not check the books')
  } finally {
    busy.value = false
  }
}

async function repair() {
  busy.value = true
  error.value = null
  notice.value = null
  try {
    const r = await ledgerApi.repair()
    notice.value = trf('{{recorded}} missing fact(s) recorded. {{open}} still need a person to look at them.', { recorded: r.recorded, open: r.stillOpen })
    report.value = await ledgerApi.integrity()
    emit('repaired')
  } catch (e) {
    error.value = message(e, 'Could not record what is missing')
  } finally {
    busy.value = false
  }
}

onMounted(check)
</script>
