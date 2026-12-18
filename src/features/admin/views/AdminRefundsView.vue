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
        <p v-if="!loading && !refunds.length" class="mt-3 text-sm text-admin-subtle">{{ $t('sales.admin.refunds.empty') }}</p>
        <ul v-else class="mt-3 divide-y divide-admin-line/10">
          <li v-for="r in refunds" :key="r.kind + r.orderId + (r.paymentId || '')" class="py-3" :data-testid="`refund-${r.orderNumber}`">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div class="min-w-0">
                <router-link v-if="isAdmin" :to="orderLink(r.kind, r.orderId)" class="font-semibold text-admin-fg hover:underline">{{ r.orderNumber }}</router-link>
                <span v-else class="font-semibold text-admin-fg">{{ r.orderNumber }}</span>
                <p class="text-xs text-admin-subtle">{{ $t(`sales.admin.refunds.kinds.${r.kind}`) }} · {{ r.buyerContact || '—' }}</p>
                <p class="mt-1 text-xs text-admin-subtle">{{ $t('sales.admin.refunds.account') }}: <span class="font-semibold text-admin-fg">{{ r.refundAccount || $t('sales.admin.refunds.noAccount') }}</span></p>
              </div>
              <p class="text-lg font-bold text-admin-fg">{{ formatPrice(r.amount, r.currency) }}</p>
            </div>
            <div class="mt-2 flex flex-wrap items-center gap-2">
              <input v-model="references[key(r)]" type="text" maxlength="255" class="w-56 rounded-lg border border-admin-line/30 bg-transparent px-3 py-1.5 text-sm text-admin-fg" :placeholder="$t('sales.admin.refunds.reference')" :aria-label="$t('sales.admin.refunds.reference')" />
              <button type="button" class="rounded-lg bg-admin-accent px-3 py-1.5 text-sm font-semibold text-admin-accent-fg disabled:opacity-60" :disabled="busy || !(references[key(r)] || '').trim()" data-testid="refund-sent" @click="markSent(r)">{{ $t('sales.admin.refunds.markSent') }}</button>
            </div>
          </li>
        </ul>
      </section>

      <!-- Disputes to decide -->
      <section v-if="isAdmin" class="rounded-xl border border-admin-line/20 bg-admin-surface p-4" data-testid="disputes">
        <h2 class="text-lg font-bold text-admin-fg">{{ $t('sales.admin.disputes.title') }} <span v-if="disputes.length" class="ml-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">{{ disputes.length }}</span></h2>
        <p v-if="!loading && !disputes.length" class="mt-3 text-sm text-admin-subtle">{{ $t('sales.admin.disputes.empty') }}</p>
        <ul v-else class="mt-3 divide-y divide-admin-line/10">
          <li v-for="d in disputes" :key="d.kind + d.orderId" class="py-3" :data-testid="`dispute-${d.orderNumber}`">
            <router-link :to="orderLink(d.kind, d.orderId)" class="font-semibold text-admin-fg hover:underline">{{ d.orderNumber }}</router-link>
            <p class="text-xs text-admin-subtle">{{ $t(`sales.admin.disputes.kinds.${d.kind}`) }} · {{ $t('sales.admin.disputes.openedBy', { who: $t(`sales.party.${d.openedBy}`) }) }}</p>
            <p class="mt-1 whitespace-pre-line text-sm text-admin-fg">{{ d.reason }}</p>
            <!-- The decision is written in a pop-up; a failure is shown there. -->
            <div class="mt-2">
              <PopUpForm :label="$t('sales.admin.disputes.resolve')" :title="`${$t('sales.admin.disputes.resolve')} · ${d.orderNumber}`" testid="dispute-resolve" tone="admin" size="md" button-class="rounded-lg bg-admin-accent px-3 py-1.5 text-sm font-semibold text-admin-accent-fg disabled:opacity-60" :disabled="busy" :closeable="!busy" @open="resolveError = null" @close="resolveError = null">
                <template #default="{ close }">
                  <form novalidate @submit.prevent="resolve(d, close)">
                    <textarea v-model="resolutions[d.orderId]" rows="3" maxlength="2000" class="w-full rounded-lg border border-admin-line/30 bg-transparent px-3 py-2 text-sm text-admin-fg" :placeholder="$t('sales.admin.disputes.resolution')" :aria-label="$t('sales.admin.disputes.resolution')" />
                    <div class="mt-2 flex flex-wrap items-center gap-2">
                      <label v-if="d.kind === 'MARKET_ORDER'" class="text-xs text-admin-subtle">{{ $t('sales.admin.disputes.refund') }}
                        <input v-model.number="disputeRefunds[d.orderId]" type="number" min="0" step="1" class="ml-2 w-32 rounded-lg border border-admin-line/30 bg-transparent px-3 py-1.5 text-sm text-admin-fg" />
                      </label>
                      <button type="submit" class="rounded-lg bg-admin-accent px-3 py-1.5 text-sm font-semibold text-admin-accent-fg disabled:opacity-60" :disabled="busy || !(resolutions[d.orderId] || '').trim()" data-testid="dispute-resolve">{{ $t('sales.admin.disputes.resolve') }}</button>
                    </div>
                    <p v-if="resolveError" class="mt-2 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert" data-testid="dispute-resolve-error">{{ resolveError }}</p>
                  </form>
                </template>
              </PopUpForm>
            </div>
          </li>
        </ul>
      </section>
    </div>
  </AdminLayout>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { formatPrice } from '@/shared/utils'
import AdminLayout from '../components/AdminLayout.vue'
import { salesAdminApi, type OpenDispute, type RefundOwed } from '@/features/sales/sales.api'
import PopUpForm from '@/shared/components/PopUpForm.vue'
import { useAuthStore } from '@/features/auth'

// A finance admin sends refunds. Deciding a dispute, and reading the order behind a refund, are
// for platform admins: the server refuses a finance admin both.
const isAdmin = useAuthStore().isAdmin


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
