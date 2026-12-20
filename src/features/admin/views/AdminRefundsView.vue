<template>
  <AdminLayout>
    <div class="space-y-6">
      <div>
        <h1 class="text-2xl font-bold text-admin-fg sm:text-3xl">{{ $t('sales.admin.title') }}</h1>
        <p class="mt-2 text-sm text-admin-subtle">{{ $t('sales.admin.subtitle') }}</p>
      </div>

      <p v-if="isAdmin" class="text-xs text-admin-subtle" data-testid="terms-link">{{ $t('admin.settings.movedTerms') }} <router-link to="/admin/settings?tab=sales" class="font-semibold text-admin-nav hover:underline">{{ $t('admin.settings.open') }}</router-link></p>
      <p v-if="error" class="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{{ error }}</p>

      <!-- Refunds to send -->
      <section class="rounded-xl border border-admin-line/20 bg-admin-surface p-4" data-testid="refunds">
        <h2 class="text-lg font-bold text-admin-fg">{{ $t('sales.admin.refunds.title') }} <span v-if="refunds.length" class="ml-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">{{ refunds.length }}</span></h2>
        <!-- The shared table (shared/components/DataTable.vue): the whole list is loaded. -->
        <DataTable class="mt-3" :columns="refundColumns" :rows="refunds" :loading="loading" :empty-text="$t('sales.admin.refunds.empty')" :row-id="key" :row-test-id="(r) => `refund-${r.orderNumber}`" storage-key="admin-refunds" min-width="56rem">
          <template #cell-orderNumber="{ row }">
            <router-link v-if="isAdmin" :to="orderLink(row.kind, row.orderId)" class="font-semibold text-admin-fg hover:underline">{{ row.orderNumber }}</router-link>
            <span v-else class="font-semibold text-admin-fg">{{ row.orderNumber }}</span>
          </template>
          <template #cell-refundAccount="{ row }"><span class="font-semibold text-admin-fg">{{ row.refundAccount || $t('sales.admin.refunds.noAccount') }}</span></template>
          <template #cell-amount="{ row }"><span class="text-base font-bold text-admin-fg">{{ formatPrice(row.amount, row.currency) }}</span></template>
          <template #cell-actions="{ row }">
            <div class="flex flex-wrap items-center justify-end gap-2">
              <input v-model="references[key(row)]" type="text" maxlength="255" class="w-56 rounded-lg border border-admin-line/30 bg-transparent px-3 py-1.5 text-sm text-admin-fg" :placeholder="$t('sales.admin.refunds.reference')" :aria-label="$t('sales.admin.refunds.reference')" />
              <button type="button" class="rounded-lg bg-admin-accent px-3 py-1.5 text-sm font-semibold text-admin-accent-fg disabled:opacity-60" :disabled="busy || !(references[key(row)] || '').trim()" data-testid="refund-sent" @click="markSent(row)">{{ $t('sales.admin.refunds.markSent') }}</button>
            </div>
          </template>
        </DataTable>
      </section>

      <!-- Disputes to decide -->
      <section v-if="isAdmin" class="rounded-xl border border-admin-line/20 bg-admin-surface p-4" data-testid="disputes">
        <h2 class="text-lg font-bold text-admin-fg">{{ $t('sales.admin.disputes.title') }} <span v-if="disputes.length" class="ml-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">{{ disputes.length }}</span></h2>
        <DataTable class="mt-3" :columns="disputeColumns" :rows="disputes" :loading="loading" :empty-text="$t('sales.admin.disputes.empty')" :row-id="(d) => d.kind + d.orderId" :row-test-id="(d) => `dispute-${d.orderNumber}`" storage-key="admin-disputes" min-width="56rem">
          <template #cell-orderNumber="{ row }">
            <router-link :to="orderLink(row.kind, row.orderId)" class="font-semibold text-admin-fg hover:underline">{{ row.orderNumber }}</router-link>
          </template>
          <template #cell-reason="{ row }"><p class="min-w-[16rem] whitespace-pre-line text-sm text-admin-fg">{{ row.reason }}</p></template>
          <!-- The decision is written in a pop-up; a failure is shown there. -->
          <template #cell-actions="{ row }">
            <PopUpForm :label="$t('sales.admin.disputes.resolve')" :title="`${$t('sales.admin.disputes.resolve')} · ${row.orderNumber}`" testid="dispute-resolve" tone="admin" size="md" button-class="rounded-lg bg-admin-accent px-3 py-1.5 text-sm font-semibold text-admin-accent-fg disabled:opacity-60" :disabled="busy" :closeable="!busy" @open="resolveError = null" @close="resolveError = null">
              <template #default="{ close }">
                <form class="text-left" novalidate @submit.prevent="resolve(row, close)">
                  <textarea v-model="resolutions[row.orderId]" rows="3" maxlength="2000" class="w-full rounded-lg border border-admin-line/30 bg-transparent px-3 py-2 text-sm text-admin-fg" :placeholder="$t('sales.admin.disputes.resolution')" :aria-label="$t('sales.admin.disputes.resolution')" />
                  <div class="mt-2 flex flex-wrap items-center gap-2">
                    <label v-if="row.kind === 'MARKET_ORDER'" class="text-xs text-admin-subtle">{{ $t('sales.admin.disputes.refund') }}
                      <input v-model.number="disputeRefunds[row.orderId]" type="number" min="0" step="1" class="ml-2 w-32 rounded-lg border border-admin-line/30 bg-transparent px-3 py-1.5 text-sm text-admin-fg" />
                    </label>
                    <button type="submit" class="rounded-lg bg-admin-accent px-3 py-1.5 text-sm font-semibold text-admin-accent-fg disabled:opacity-60" :disabled="busy || !(resolutions[row.orderId] || '').trim()" data-testid="dispute-resolve">{{ $t('sales.admin.disputes.resolve') }}</button>
                  </div>
                  <p v-if="resolveError" class="mt-2 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert" data-testid="dispute-resolve-error">{{ resolveError }}</p>
                </form>
              </template>
            </PopUpForm>
          </template>
        </DataTable>
      </section>
    </div>
  </AdminLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { formatPrice } from '@/shared/utils'
import AdminLayout from '../components/AdminLayout.vue'
import { salesAdminApi, type OpenDispute, type RefundOwed } from '@/features/sales/sales.api'
import PopUpForm from '@/shared/components/PopUpForm.vue'
import DataTable from '@/shared/components/DataTable.vue'
import { tr } from '@/i18n/autoText'
import { useAuthStore } from '@/features/auth'

// A finance admin sends refunds. Deciding a dispute, and reading the order behind a refund, are
// for platform admins: the server refuses a finance admin both.
const isAdmin = useAuthStore().isAdmin
const { t } = useI18n()

const refunds = ref<RefundOwed[]>([])
const disputes = ref<OpenDispute[]>([])
const references = reactive<Record<string, string>>({})
const resolutions = reactive<Record<string, string>>({})
const disputeRefunds = reactive<Record<string, number | null>>({})
const loading = ref(true)
const busy = ref(false)
const error = ref<string | null>(null)

const key = (r: RefundOwed) => r.kind + r.orderId + (r.paymentId || '')
/** Admins read a property order on the order page and a marketplace order in the admin market. */
const orderLink = (kind: string, id: string) => (kind === 'MARKET_ORDER' ? `/admin/marketplace/orders/${id}` : `/admin/purchase-orders/${id}`)

const refundColumns = computed(() => [
  { key: 'orderNumber', label: tr('Order') },
  { key: 'kind', label: tr('Kind'), filter: 'select', value: (r: RefundOwed) => t(`sales.admin.refunds.kinds.${r.kind}`) },
  { key: 'buyerContact', label: tr('Buyer') },
  { key: 'refundAccount', label: t('sales.admin.refunds.account') },
  { key: 'amount', label: tr('Amount'), align: 'right', nowrap: true, value: (r: RefundOwed) => Number(r.amount) },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])
const disputeColumns = computed(() => [
  { key: 'orderNumber', label: tr('Order') },
  { key: 'kind', label: tr('Kind'), filter: 'select', value: (d: OpenDispute) => t(`sales.admin.disputes.kinds.${d.kind}`) },
  { key: 'openedBy', label: tr('Opened by'), value: (d: OpenDispute) => t(`sales.party.${d.openedBy}`) },
  { key: 'reason', label: tr('Reason') },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])

async function load() {
  loading.value = true
  error.value = null
  try {
    const [r, d] = await Promise.all([salesAdminApi.refunds(), isAdmin ? salesAdminApi.disputes() : Promise.resolve([])])
    refunds.value = r
    disputes.value = d
  } catch (e: any) {
    error.value = e?.response?.data?.message || 'Could not load'
  } finally {
    loading.value = false
  }
}

async function act(fn: () => Promise<void>) {
  busy.value = true
  error.value = null
  try {
    await fn()
    await load()
  } catch (e: any) {
    error.value = e?.response?.data?.message || 'The action could not be completed'
  } finally {
    busy.value = false
  }
}
const markSent = (r: RefundOwed) => act(() => salesAdminApi.refundSent(r, references[key(r)].trim()))
/** Deciding a dispute happens in a pop-up: it closes on success and keeps its own failure. */
const resolveError = ref<string | null>(null)
async function resolve(d: OpenDispute, close: () => void) {
  const decision = (resolutions[d.orderId] || '').trim()
  if (!decision) return
  busy.value = true
  resolveError.value = null
  try {
    await salesAdminApi.resolveDispute(d, decision, disputeRefunds[d.orderId])
  } catch (e: any) {
    resolveError.value = e?.response?.data?.message || 'The action could not be completed'
    busy.value = false
    return
  }
  busy.value = false
  close()
  await load()
}

onMounted(load)
</script>
