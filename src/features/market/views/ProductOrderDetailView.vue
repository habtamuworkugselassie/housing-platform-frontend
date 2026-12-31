<template>
  <!-- An admin reads the order inside the admin portal; buyer and seller inside the workspace. -->
  <component :is="props.admin ? AdminLayout : WorkspaceLayout" v-bind="props.admin ? {} : { active: 'myOrders' }">
    <div class="min-h-screen bg-violet-50 py-8 px-4 text-gray-900 sm:px-6">
      <div class="mx-auto max-w-5xl space-y-5">
        <router-link :to="localized(backPath)" class="inline-flex items-center gap-1 text-sm font-medium text-gray-600 hover:text-primary-700">← {{ $t(backLabel) }}</router-link>

        <div v-if="loading" class="h-64 animate-pulse rounded-2xl bg-white" />
        <p v-else-if="error && !order" class="rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{{ error }}</p>

        <template v-else-if="order">
          <div v-if="justCreated" class="rounded-2xl border border-green-200 bg-green-50 p-5" role="status" data-testid="created-banner">
            <p class="font-semibold text-green-800">{{ $t('orders.createdTitle', { number: order.orderNumber }) }}</p>
            <p class="text-sm text-green-700">{{ $t('orders.createdText') }}</p>
          </div>
          <p v-if="notice" class="rounded-2xl bg-green-50 px-4 py-3 text-sm font-medium text-green-800" role="status">{{ notice }}</p>

          <div class="grid gap-5 lg:grid-cols-3">
            <div class="min-w-0 space-y-5 lg:col-span-2">
              <section class="rounded-2xl border border-gray-200 bg-white p-5">
                <div class="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ order.orderNumber }}</p>
                    <h1 class="mt-1 text-2xl font-extrabold tracking-tight">{{ order.items[0]?.title }}</h1>
                    <p v-if="order.projectId" class="text-sm font-semibold text-primary-700" data-testid="order-project"><router-link :to="localized(`/workspace/construction/projects/${order.projectId}/orders`)" class="hover:underline">{{ $t('projectOrders.forProject', { name: order.projectName || '' }) }}</router-link></p>
                    <p class="text-sm text-gray-500">{{ $t(seller ? 'orders.buyer' : 'orders.seller') }}: {{ seller ? order.buyer?.name || order.buyer?.email : order.seller.name }}</p>
                  </div>
                  <div class="flex flex-col items-end gap-1">
                    <OrderStatusBadge :status="order.status" />
                    <span class="text-[11px] font-semibold text-gray-500">{{ $t(`orders.method.${order.paymentMethod}`) }} · {{ $t(`orders.payment.${order.paymentStatus}`) }}</span>
                  </div>
                </div>
                <!-- The lines of this order, in the shared table (a handful of rows: no search box). -->
                <div class="mt-4">
                  <DataTable tone="plain" :searchable="false" :columns="itemColumns" :rows="order.items">
                    <template #cell-title="{ row: i }"><router-link v-if="i.listingSlug" :to="localized(props.admin ? `/marketplace/listings/${i.listingSlug}` : `/workspace/listings/${i.listingSlug}`)" class="font-semibold hover:underline">{{ i.title }}</router-link><span v-else class="font-semibold">{{ i.title }}</span></template>
                    <template #cell-quantity="{ row: i }">{{ i.quantity }} {{ i.unit || '' }}</template>
                    <template #cell-unitPrice="{ row: i }">{{ money(i.unitPrice, order.currency) }}</template>
                    <template #cell-lineTotal="{ row: i }"><span class="font-semibold">{{ money(i.lineTotal, order.currency) }}</span></template>
                  </DataTable>
                </div>
                <p v-if="order.rejectReason" class="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{{ $t('orders.rejectedReason', { reason: order.rejectReason }) }}</p>
                <p v-if="order.cancelReason" class="mt-3 rounded-lg bg-gray-100 px-3 py-2 text-sm text-gray-700">{{ $t('orders.cancelledReason', { reason: order.cancelReason }) }}</p>
                <p v-if="order.sellerNote" class="mt-3 rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-800">{{ $t('orders.sellerNote') }}: {{ order.sellerNote }}</p>
              </section>

              <!-- A cancelled order says who cancelled it. -->
              <p v-if="order.status === 'CANCELLED' && order.cancelledBy" class="rounded-xl bg-gray-100 px-4 py-3 text-sm font-semibold text-gray-800" data-testid="cancelled-by">{{ $t(`sales.cancelledBy.${order.cancelledBy}`) }}</p>

              <!-- Where a return stands, for both sides -->
              <section v-if="order.returnStatus" class="rounded-2xl border border-gray-200 bg-white p-5" data-testid="return-card">
                <h2 class="font-bold">{{ $t('sales.return.title') }}</h2>
                <p class="mt-2 text-sm font-semibold">{{ $t(`sales.return.state.${order.returnStatus}`) }}</p>
                <p class="mt-2 text-xs uppercase tracking-wide text-gray-500">{{ $t('sales.return.buyerReason') }}</p>
                <p class="whitespace-pre-line text-sm text-gray-700">{{ order.returnReason }}</p>
                <template v-if="order.returnDecisionNote">
                  <p class="mt-2 text-xs uppercase tracking-wide text-gray-500">{{ $t('sales.return.sellerNote') }}</p>
                  <p class="whitespace-pre-line text-sm text-gray-700">{{ order.returnDecisionNote }}</p>
                </template>
              </section>
              <p v-else-if="!seller && !admin && delivered && order.returnPermitted === false" class="rounded-xl bg-gray-50 px-4 py-3 text-xs text-gray-600" data-testid="no-returns">{{ $t('sales.return.noReturns') }}</p>

              <RefundCard
                v-if="order.refundStatus && order.refundStatus !== 'NONE'"
                :state="order.refundStatus"
                :refund-amount="order.refundAmount"
                :retained-amount="order.retainedAmount"
                :currency="order.currency"
                :reference="order.refundReference"
                :account="order.refundAccount"
                :can-set-account="!seller && !admin && !readOnly"
                :save-account="saveRefundAccount"
              />
              <RefundCard v-else-if="order.status === 'CANCELLED' && Number(order.retainedAmount) > 0" state="FORFEITED" :refund-amount="0" :retained-amount="order.retainedAmount" :currency="order.currency" />

              <OrderActionBar :order="order" :admin="admin" @updated="onUpdated" />

              <DisputeCard
                v-if="delivered || order.disputeStatus"
                :status="order.disputeStatus"
                :reason="order.disputeReason"
                :opened-by="order.disputeOpenedBy"
                :resolution="order.disputeResolution"
                :can-open="order.actions?.includes('openDispute') && !readOnly"
                :open="openDispute"
              />

              <section class="rounded-2xl border border-gray-200 bg-white p-5">
                <h2 class="font-bold">{{ $t('orders.sectionDelivery') }}</h2>
                <dl class="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                  <div><dt class="text-xs text-gray-500">{{ $t('orders.deliveryAddress') }}</dt><dd class="font-semibold">{{ order.deliveryAddress || '—' }}<span v-if="order.deliveryRegion">, {{ order.deliveryRegion }}</span></dd></div>
                  <div><dt class="text-xs text-gray-500">{{ $t('orders.contactPhone') }}</dt><dd class="font-semibold">{{ order.contactPhone || '—' }}</dd></div>
                  <div v-if="order.notes" class="sm:col-span-2"><dt class="text-xs text-gray-500">{{ $t('orders.notes') }}</dt><dd class="whitespace-pre-line">{{ order.notes }}</dd></div>
                </dl>
              </section>

              <section class="rounded-2xl border border-gray-200 bg-white p-5">
                <h2 class="font-bold">{{ $t('orders.timeline') }}</h2>
                <ol class="mt-3 space-y-2 text-sm">
                  <li v-for="(h, i) in order.history" :key="i" class="flex items-start gap-3">
                    <span class="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-primary-500" aria-hidden="true" />
                    <div>
                      <p class="font-semibold">{{ $t(`orders.status.${h.status}`) }} <span class="text-xs font-normal text-gray-500">{{ new Date(h.at).toLocaleString() }}</span></p>
                      <p v-if="h.note" class="text-xs text-gray-600">{{ h.note }}</p>
                    </div>
                  </li>
                </ol>
              </section>
            </div>

            <aside class="min-w-0 space-y-4 lg:sticky lg:top-24 lg:self-start">
              <div class="rounded-2xl border border-gray-200 bg-white p-5">
                <h2 class="font-bold">{{ $t('orders.summary') }}</h2>
                <div class="mt-3"><OrderTotals :order="order" /></div>
                <p v-if="order.paidAt" class="mt-3 text-xs text-green-700">{{ $t('orders.paidOn', { date: new Date(order.paidAt).toLocaleDateString(), ref: order.paymentReference || '' }) }}</p>
              </div>
              <div v-if="order.buyer && (seller || admin)" class="rounded-2xl border border-gray-200 bg-white p-5 text-sm">
                <h2 class="font-bold">{{ $t('orders.buyer') }}</h2>
                <p class="mt-2 font-semibold">{{ order.buyer.name || '—' }}</p>
                <p v-if="order.buyer.organizationName" class="text-gray-600">{{ order.buyer.organizationName }}</p>
                <p><a :href="`mailto:${order.buyer.email}`" class="text-primary-700 hover:underline">{{ order.buyer.email }}</a></p>
                <p><a :href="`tel:${order.contactPhone}`" class="text-primary-700 hover:underline">{{ order.contactPhone }}</a></p>
              </div>
            </aside>
          </div>
        </template>
      </div>
    </div>
  </component>
</template>

<script setup>
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import AdminLayout from '@/features/admin/components/AdminLayout.vue'
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { orderApi, sellerOrderApi, money } from '../api/market.api'
import OrderStatusBadge from '../components/OrderStatusBadge.vue'
import DataTable from '@/shared/components/DataTable.vue'
import OrderTotals from '../components/OrderTotals.vue'
import OrderActionBar from '../components/OrderActionBar.vue'
import RefundCard from '@/shared/components/sales/RefundCard.vue'
import DisputeCard from '@/shared/components/sales/DisputeCard.vue'
import { pendingJoinRequest } from '@/features/workspace/pendingMembership'

// Waiting for the company admin's approval: shown, nothing can be changed.
const readOnly = computed(() => !!pendingJoinRequest.value)
const props = defineProps({ seller: { type: Boolean, default: false }, admin: { type: Boolean, default: false } })
const route = useRoute()
const { t, locale } = useI18n()
// The lines of the order; `value` is what a column is sorted by (amounts as numbers).
const itemColumns = computed(() => [
  { key: 'title', label: t('orders.item') },
  { key: 'quantity', label: t('orders.quantity'), align: 'right', value: (i) => Number(i.quantity ?? 0) },
  { key: 'unitPrice', label: t('orders.unitPrice'), align: 'right', value: (i) => Number(i.unitPrice ?? 0) },
  { key: 'lineTotal', label: t('orders.lineTotal'), align: 'right', value: (i) => Number(i.lineTotal ?? 0) }
])
const order = ref(null)
const loading = ref(true)
const error = ref('')
const notice = ref('')
const justCreated = computed(() => route.query.created === '1')
const backPath = computed(() => (props.admin ? '/admin/marketplace' : props.seller ? '/workspace/marketplace/orders' : '/workspace/marketplace/my-orders'))
const backLabel = computed(() => (props.admin ? 'admin.market.title' : props.seller ? 'orders.sellerBoard' : 'orders.myOrders'))

function localized(p) {
  return `${locale.value === 'am' ? '/am' : ''}${p}`
}
const delivered = computed(() => order.value?.status === 'DELIVERED' || order.value?.status === 'COMPLETED')
async function saveRefundAccount(account) {
  order.value = await orderApi.setRefundAccount(order.value.id, account)
}
async function openDispute(reason) {
  order.value = await orderApi.openDispute(order.value.id, reason)
}
function onUpdated(o) {
  order.value = o
  notice.value = t('orders.updated')
}
async function load() {
  loading.value = true
  try {
    const id = String(route.params.id)
    if (route.query.payment === 'return' && !props.seller) {
      order.value = await orderApi.confirmPayment(id)
      if (order.value.paymentStatus === 'PAID') notice.value = t('orders.paymentReceived')
    } else {
      order.value = props.seller ? await sellerOrderApi.one(id) : await orderApi.one(id)
    }
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    loading.value = false
  }
}
onMounted(load)
</script>
