<template>
  <AdminLayout>
    <div class="space-y-6">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 class="text-2xl sm:text-3xl font-bold text-admin-fg">{{ $t('admin.market.title') }}</h1>
          <p class="mt-2 text-sm text-admin-subtle">{{ $t('admin.market.subtitle') }}</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <router-link to="/admin/marketplace/listings/new" class="rounded-full bg-gold-400 px-4 py-2 text-sm font-bold text-primary-950" data-testid="new-listing">{{ $t('admin.market.newListing') }}</router-link>
          <button v-if="samplePresent === false" type="button" class="rounded-full border border-admin-line/20 px-4 py-2 text-sm font-semibold text-admin-muted disabled:opacity-50" :disabled="sampleBusy" data-testid="sample-add" @click="sampleSeed">{{ $t('admin.market.sampleAdd') }}</button>
          <button v-if="samplePresent === true && developerPresent === false" type="button" class="rounded-full border border-admin-line/20 px-4 py-2 text-sm font-semibold text-admin-muted disabled:opacity-50" :disabled="sampleBusy" data-testid="sample-developer" @click="sampleDeveloper">{{ $t('admin.market.sampleDeveloper') }}</button>
          <button v-if="samplePresent === true" type="button" class="rounded-full border border-red-300/40 px-4 py-2 text-sm font-semibold text-red-300 disabled:opacity-50" :disabled="sampleBusy" data-testid="sample-remove" @click="sampleRemove">{{ $t('admin.market.sampleRemove') }}</button>
          <div class="flex gap-2" role="tablist">
          <button v-for="tab in ['listings', 'orders', 'tenders', 'categories']" :key="tab" type="button" role="tab" :aria-selected="activeTab === tab" class="rounded-full px-4 py-2 text-sm font-semibold" :class="activeTab === tab ? 'bg-admin-nav text-white' : 'border border-admin-line/20 text-admin-muted'" :data-testid="`tab-${tab}`" @click="activeTab = tab">{{ $t(`admin.market.tab.${tab}`) }}</button>
          </div>
        </div>
      </div>

      <p v-if="error" class="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{{ error }}</p>
      <p v-if="notice" class="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-800" role="status">{{ notice }}</p>

      <!-- Listings moderation -->
      <section v-show="activeTab === 'listings'" class="space-y-4">
        <AdminDataTable :columns="columns" :rows="rows" :loading="loading" :empty-text="$t('admin.market.empty')" :row-test-id="(r) => `listing-${r.id}`" :page="page" :total-pages="totalPages" min-width="64rem" @page="loadListings" :searchable="false">
          <template #toolbar>
            <div class="flex flex-wrap items-center gap-2">
            <select v-model="status" class="rounded-lg border border-admin-line/20 bg-admin-sunken/40 px-3 py-2 text-sm text-admin-fg" data-testid="status-filter" @change="loadListings(0)">
            <option value="PENDING_REVIEW">{{ $t('seller.status.PENDING_REVIEW') }}</option>
            <option value="PUBLISHED">{{ $t('seller.status.PUBLISHED') }}</option>
            <option value="PAUSED">{{ $t('seller.status.PAUSED') }}</option>
            <option value="DRAFT">{{ $t('seller.status.DRAFT') }}</option>
            <option value="ARCHIVED">{{ $t('seller.status.ARCHIVED') }}</option>
            <option value="">{{ $t('filters.all') }}</option>
            </select>
            <input v-model.trim="q" type="search" :placeholder="$t('common.search')" class="rounded-lg border border-admin-line/20 bg-admin-sunken/40 px-3 py-2 text-sm text-admin-fg" @keyup.enter="loadListings(0)" />
            <button type="button" class="rounded-lg bg-admin-nav px-3 py-2 text-xs font-semibold text-white" @click="loadListings(0)">{{ $t('common.search') }}</button>
            </div>
          </template>
          <template #cell-title="{ row }">
            <div class="flex items-center gap-3">
              <div class="h-10 w-12 shrink-0 overflow-hidden rounded bg-admin-sunken/60"><img v-if="row.images?.[0]" :src="mediaUrl(row.images[0].imageUrl)" :alt="row.title" class="h-full w-full object-cover" /></div>
              <div class="min-w-0">
                <p class="truncate font-medium text-admin-fg">{{ row.title }}</p>
                <p class="text-xs text-admin-subtle">{{ row.categoryNameEn }} · {{ row.kind }}</p>
              </div>
            </div>
          </template>
          <template #cell-seller="{ row }">
            <router-link :to="`/admin/organizations?view=${row.seller.id}`" class="text-admin-fg hover:underline">{{ row.seller.name }}</router-link>
            <p class="text-xs text-admin-subtle">{{ row.seller.type }} · {{ row.seller.verificationLevel }}</p>
          </template>
          <template #cell-price="{ row }">{{ priceLabel(row, $t) }}</template>
          <template #cell-status="{ row }">
            <span class="rounded-full px-2 py-0.5 text-[11px] font-bold" :class="statusCls(row.status)">{{ $t(`seller.status.${row.status}`) }}</span>
            <span v-if="row.featured" class="ms-1 rounded-full bg-gold-400/30 px-2 py-0.5 text-[11px] font-bold text-admin-fg">★</span>
          </template>
          <template #cell-actions="{ row }">
            <div class="flex flex-wrap gap-1">
              <button v-if="row.status !== 'PUBLISHED'" type="button" class="rounded-lg bg-gold-400 px-2.5 py-1 text-xs font-semibold text-primary-950" :data-testid="`approve-${row.id}`" @click="approve(row)">{{ $t('admin.market.approve') }}</button>
              <button v-if="row.status === 'PENDING_REVIEW'" type="button" class="rounded-lg border border-admin-line/20 px-2.5 py-1 text-xs font-semibold text-admin-muted" @click="reject(row)">{{ $t('admin.market.reject') }}</button>
              <button type="button" class="rounded-lg border border-admin-line/20 px-2.5 py-1 text-xs font-semibold text-admin-muted" @click="feature(row)">{{ row.featured ? $t('admin.market.unfeature') : $t('admin.market.feature') }}</button>
              <router-link :to="`/admin/marketplace/listings/${row.id}`" class="rounded-lg border border-admin-line/20 px-2.5 py-1 text-xs font-semibold text-admin-muted">{{ $t('common.edit') }}</router-link>
              <router-link v-if="row.status === 'PUBLISHED'" :to="`/admin/view/listings/${row.slug}`" class="rounded-lg border border-admin-line/20 px-2.5 py-1 text-xs font-semibold text-admin-muted">{{ $t('seller.view') }}</router-link>
            </div>
          </template>
        </AdminDataTable>
      </section>

      <!-- Orders -->
      <section v-show="activeTab === 'orders'" class="space-y-4" data-testid="orders-tab">
        <AdminDataTable :columns="orderColumns" :rows="orderRows" :loading="ordersLoading" :empty-text="$t('orders.boardEmpty')" :row-test-id="(r) => `order-${r.id}`" :page="orderPage" :total-pages="orderTotalPages" min-width="64rem" @page="loadOrders" :searchable="false">
          <template #toolbar>
            <div class="flex flex-wrap items-center gap-2">
            <select v-model="orderStatus" class="rounded-lg border border-admin-line/20 bg-admin-sunken/40 px-3 py-2 text-sm text-admin-fg" data-testid="order-status-filter" @change="loadOrders(0)">
            <option value="">{{ $t('filters.all') }}</option>
            <option v-for="st in orderStatuses" :key="st" :value="st">{{ $t(`orders.status.${st}`) }}</option>
            </select>
            <input v-model.trim="orderQ" type="search" :placeholder="$t('common.search')" class="rounded-lg border border-admin-line/20 bg-admin-sunken/40 px-3 py-2 text-sm text-admin-fg" @keyup.enter="loadOrders(0)" />
            <button type="button" class="rounded-lg bg-admin-nav px-3 py-2 text-xs font-semibold text-white" @click="loadOrders(0)">{{ $t('common.search') }}</button>
            </div>
          </template>
          <template #cell-order="{ row }">
            <router-link :to="`/admin/marketplace/orders/${row.id}`" class="font-medium text-admin-fg hover:underline">{{ row.orderNumber }}</router-link>
            <p class="text-xs text-admin-subtle">{{ new Date(row.createdAt).toLocaleDateString() }} · {{ row.items[0]?.quantity }} {{ row.items[0]?.unit || '' }} {{ row.items[0]?.title }}</p>
          </template>
          <template #cell-parties="{ row }">
            <p class="text-admin-fg">{{ row.seller.name }}</p>
            <p class="text-xs text-admin-subtle">{{ row.buyer?.name || row.buyer?.email }}</p>
          </template>
          <template #cell-total="{ row }">{{ money(row.total, row.currency) }}</template>
          <template #cell-payment="{ row }">{{ $t(`orders.method.${row.paymentMethod}`) }}<p class="text-xs text-admin-subtle">{{ $t(`orders.payment.${row.paymentStatus}`) }}</p></template>
          <template #cell-status="{ row }"><span class="rounded-full bg-admin-sunken/60 px-2 py-0.5 text-[11px] font-bold text-admin-fg">{{ $t(`orders.status.${row.status}`) }}</span></template>
          <template #cell-actions="{ row }">
            <div class="flex flex-wrap gap-1">
              <button v-if="row.actions.includes('confirmPayment')" type="button" class="rounded-lg bg-gold-400 px-2.5 py-1 text-xs font-semibold text-primary-950" @click="confirmOrderPayment(row)">{{ $t('orders.confirmPayment') }}</button>
              <button v-if="row.actions.includes('adminCancel')" type="button" class="rounded-lg border border-admin-line/20 px-2.5 py-1 text-xs font-semibold text-admin-muted" @click="cancelOrder(row)">{{ $t('orders.cancel') }}</button>
            </div>
          </template>
        </AdminDataTable>
      </section>

      <!-- Tenders -->
      <section v-show="activeTab === 'tenders'" class="space-y-4" data-testid="tenders-tab">
        <AdminDataTable :columns="tenderColumns" :rows="tenderRows" :loading="tendersLoading" :empty-text="$t('tender.boardEmpty')" :row-test-id="(r) => `tender-${r.id}`" :page="tenderPage" :total-pages="tenderTotalPages" min-width="64rem" @page="loadTenders" :searchable="false">
          <template #toolbar>
            <div class="flex flex-wrap items-center gap-2">
            <select v-model="tenderStatus" class="rounded-lg border border-admin-line/20 bg-admin-sunken/40 px-3 py-2 text-sm text-admin-fg" data-testid="tender-status-filter" @change="loadTenders(0)">
            <option value="">{{ $t('filters.all') }}</option>
            <option v-for="st in tenderStatuses" :key="st" :value="st">{{ $t(`tender.status.${st}`) }}</option>
            </select>
            <input v-model.trim="tenderQ" type="search" :placeholder="$t('common.search')" class="rounded-lg border border-admin-line/20 bg-admin-sunken/40 px-3 py-2 text-sm text-admin-fg" @keyup.enter="loadTenders(0)" />
            <button type="button" class="rounded-lg bg-admin-nav px-3 py-2 text-xs font-semibold text-white" @click="loadTenders(0)">{{ $t('common.search') }}</button>
            </div>
          </template>
          <template #cell-tender="{ row }">
            <p class="font-medium text-admin-fg">{{ row.reference }} · {{ row.title }}</p>
            <p class="text-xs text-admin-subtle">{{ row.categoryNameEn }} · {{ $t(`tender.visibility${row.visibility === 'PUBLIC' ? 'Public' : 'Invited'}`) }}</p>
          </template>
          <template #cell-developer="{ row }">
            <router-link :to="`/admin/organizations?view=${row.developer.id}`" class="text-admin-fg hover:underline">{{ row.developer.name }}</router-link>
          </template>
          <template #cell-deadline="{ row }">{{ row.submissionDeadline ? new Date(row.submissionDeadline).toLocaleString() : '—' }}</template>
          <template #cell-counts="{ row }">{{ row.invitationCount }} / {{ row.bidCount }}</template>
          <template #cell-status="{ row }"><span class="rounded-full bg-admin-sunken/60 px-2 py-0.5 text-[11px] font-bold text-admin-fg"><span v-if="row.bidCount === 0 && (row.status === 'CLOSED' || row.status === 'UNDER_EVALUATION')">Closed, no bids</span><span v-else>{{ $t(`tender.status.${row.status}`) }}</span></span></template>
          <template #cell-actions="{ row }">
            <div class="flex flex-wrap gap-1">
              <router-link v-if="row.status !== 'DRAFT'" :to="`/admin/view/tenders/${row.reference}`" class="rounded-lg border border-admin-line/20 px-2.5 py-1 text-xs font-semibold text-admin-muted">{{ $t('seller.view') }}</router-link>
              <button v-if="row.status !== 'AWARDED' && row.status !== 'CANCELLED'" type="button" class="rounded-lg border border-admin-line/20 px-2.5 py-1 text-xs font-semibold text-admin-muted" @click="cancelTender(row)">{{ $t('tender.cancelTender') }}</button>
            </div>
          </template>
        </AdminDataTable>
      </section>

      <!-- Categories -->
      <section v-show="activeTab === 'categories'" class="space-y-4">
        <div class="flex justify-end">
          <button type="button" class="rounded-lg bg-admin-nav px-3 py-2 text-xs font-semibold text-white" data-testid="cat-new" @click="newCategory">{{ $t('admin.market.newCategory') }}</button>
        </div>
        <!-- Adding and editing a category happen in a pop-up, not in a form above a long list. -->
        <PopUp v-if="catOpen" tone="admin" size="lg" :title="editing ? $t('admin.market.editCategory') : $t('admin.market.newCategory')" :close-label="$t('common.close')" testid="cat-popup" @close="resetCat">
          <div class="grid gap-3 sm:grid-cols-3">
            <select v-model="catForm.parentId" class="rounded-lg border border-admin-line/20 bg-admin-sunken/40 px-3 py-2 text-sm text-admin-fg">
              <option value="">{{ $t('admin.market.topLevel') }}</option>
              <option v-for="g in cats" :key="g.id" :value="g.id">{{ g.nameEn }}</option>
            </select>
            <input v-model.trim="catForm.nameEn" :placeholder="$t('admin.market.nameEn')" class="rounded-lg border border-admin-line/20 bg-admin-sunken/40 px-3 py-2 text-sm text-admin-fg" data-testid="cat-name" />
            <input v-model.trim="catForm.nameAm" :placeholder="$t('admin.market.nameAm')" class="rounded-lg border border-admin-line/20 bg-admin-sunken/40 px-3 py-2 text-sm text-admin-fg" />
            <select v-model="catForm.kind" class="rounded-lg border border-admin-line/20 bg-admin-sunken/40 px-3 py-2 text-sm text-admin-fg">
              <option value="PRODUCT">{{ $t('market.product') }}</option>
              <option value="SERVICE">{{ $t('market.service') }}</option>
            </select>
            <input v-model.trim="catForm.baseUnit" :placeholder="$t('admin.market.baseUnit')" class="rounded-lg border border-admin-line/20 bg-admin-sunken/40 px-3 py-2 text-sm text-admin-fg" />
            <input v-model.trim="catForm.allowedOrgTypesText" :placeholder="$t('admin.market.allowedTypes')" class="rounded-lg border border-admin-line/20 bg-admin-sunken/40 px-3 py-2 text-sm text-admin-fg" />
            <label class="inline-flex items-center gap-2 text-sm text-admin-muted"><input v-model="catForm.tenderable" type="checkbox" /> {{ $t('admin.market.tenderable') }}</label>
            <label class="inline-flex items-center gap-2 text-sm text-admin-muted"><input v-model="catForm.active" type="checkbox" /> {{ $t('admin.market.active') }}</label>
          </div>
          <label class="mt-3 block">
            <span class="text-xs text-admin-subtle">{{ $t('admin.market.schemaHint') }}</span>
            <textarea v-model="catForm.attributesJson" rows="5" class="mt-1 w-full rounded-lg border border-admin-line/20 bg-admin-sunken/40 px-3 py-2 font-mono text-xs text-admin-fg" spellcheck="false" />
          </label>
          <div class="mt-3 flex gap-2">
            <button type="button" class="rounded-lg bg-admin-nav px-3 py-2 text-xs font-semibold text-white" data-testid="cat-save" @click="saveCategory">{{ $t('admin.outreach.save') }}</button>
            <button type="button" class="rounded-lg border border-admin-line/20 px-3 py-2 text-xs font-semibold text-admin-muted" @click="resetCat">{{ $t('common.cancel') }}</button>
          </div>
          <p v-if="error" class="mt-3 text-sm text-red-500" role="alert">{{ error }}</p>
        </PopUp>

        <div v-for="g in cats" :key="g.id" class="rounded-xl border border-admin-line/10 bg-admin-surface">
          <div class="flex items-center justify-between px-4 py-3">
            <p class="font-bold text-admin-fg">{{ g.nameEn }} <span class="text-xs font-normal text-admin-subtle">{{ g.nameAm }} · {{ g.kind }} · {{ g.publishedCount }}</span></p>
            <button type="button" class="text-xs font-semibold text-admin-muted hover:underline" @click="editCategory(g)">{{ $t('common.edit') }}</button>
          </div>
          <div v-for="c in g.children" :key="c.id" class="flex items-center justify-between border-t border-admin-line/10 px-4 py-2 text-sm">
            <p class="text-admin-fg" :class="{ 'line-through opacity-60': !c.active }">{{ c.nameEn }} <span class="text-xs text-admin-subtle">{{ c.nameAm }} · {{ c.baseUnit || '—' }} · {{ c.allowedOrgTypes.join(', ') }} · {{ c.attributes.length }} attrs · {{ c.publishedCount }}</span></p>
            <div class="flex gap-2">
              <button type="button" class="text-xs font-semibold text-admin-muted hover:underline" @click="editCategory(c)">{{ $t('common.edit') }}</button>
              <button v-if="!c.publishedCount" type="button" class="text-xs font-semibold text-red-500 hover:underline" @click="deleteCategory(c)">{{ $t('common.delete') }}</button>
            </div>
          </div>
        </div>
      </section>
    </div>
  </AdminLayout>
</template>

<script setup>
import { confirmDialog, promptDialog } from '@/shared/dialogs'
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AdminLayout from '../components/AdminLayout.vue'
import PopUp from '@/shared/components/PopUp.vue'
import AdminDataTable from '@/shared/components/DataTable.vue'
import { mediaUrl } from '@/shared/api/client'
import { adminMarketApi, adminOrderApi, adminSampleApi, priceLabel, money } from '@/features/market/api/market.api'
import { adminTenderApi } from '@/features/market/api/tender.api'

const { t } = useI18n()
const activeTab = ref('listings')
const status = ref('PENDING_REVIEW')
const q = ref('')
const rows = ref([])
const loading = ref(false)
const page = ref(0)
const totalPages = ref(0)
const error = ref('')
const notice = ref('')
const cats = ref([])
const editing = ref(null)
const catOpen = ref(false)
const orderStatuses = ['PLACED', 'ACCEPTED', 'PAID', 'DISPATCHED', 'DELIVERED', 'COMPLETED', 'REJECTED', 'CANCELLED']
const orderStatus = ref('')
const orderQ = ref('')
const orderRows = ref([])
const ordersLoading = ref(false)
const orderPage = ref(0)
const orderTotalPages = ref(0)
const samplePresent = ref(null)
const sampleBusy = ref(false)
const developerPresent = ref(null)
async function sampleStatus() {
  try {
    samplePresent.value = await adminSampleApi.present()
    developerPresent.value = samplePresent.value ? await adminSampleApi.developerPresent() : null
  } catch {
    samplePresent.value = null
  }
}
async function sampleDeveloper() {
  if (!await confirmDialog(t('admin.market.sampleDeveloperConfirm'))) return
  sampleBusy.value = true
  error.value = ''
  try {
    const r = await adminSampleApi.seedDeveloper()
    notice.value = t('admin.market.sampleDeveloperAdded', { projects: r.projects, orders: r.orders })
    developerPresent.value = true
    loadOrders(0)
    loadTenders(0)
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    sampleBusy.value = false
  }
}
async function sampleSeed() {
  if (!await confirmDialog(t('admin.market.sampleConfirmAdd'))) return
  sampleBusy.value = true
  error.value = ''
  try {
    const r = await adminSampleApi.seed()
    notice.value = t('admin.market.sampleAdded', { orgs: r.organizations, listings: r.listings, tenders: r.tenders })
    samplePresent.value = true
    developerPresent.value = true
    loadListings(0)
    loadOrders(0)
    loadTenders(0)
    loadCategories()
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    sampleBusy.value = false
  }
}
async function sampleRemove() {
  if (!await confirmDialog(t('admin.market.sampleConfirmRemove'))) return
  sampleBusy.value = true
  error.value = ''
  try {
    await adminSampleApi.remove()
    notice.value = t('admin.market.sampleRemoved')
    samplePresent.value = false
    developerPresent.value = null
    loadListings(0)
    loadOrders(0)
    loadTenders(0)
    loadCategories()
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    sampleBusy.value = false
  }
}
const tenderStatuses = ['DRAFT', 'OPEN', 'CLOSED', 'UNDER_EVALUATION', 'AWARDED', 'CANCELLED']
const tenderStatus = ref('')
const tenderQ = ref('')
const tenderRows = ref([])
const tendersLoading = ref(false)
const tenderPage = ref(0)
const tenderTotalPages = ref(0)
const tenderColumns = computed(() => [
  { key: 'tender', label: t('tender.boardTitle') },
  { key: 'developer', label: t('tender.summaryDevelopers') },
  { key: 'deadline', label: t('tender.deadline') },
  { key: 'counts', label: `${t('tender.invitedCount')} / ${t('tender.bids')}` },
  { key: 'status', label: t('seller.colStatus') },
  { key: 'actions', label: '' }
])
async function loadTenders(p = 0) {
  tendersLoading.value = true
  error.value = ''
  try {
    const res = await adminTenderApi.list({ status: tenderStatus.value || undefined, q: tenderQ.value || undefined, page: p, size: 25 })
    if (!res.content.length && p > 0) return await loadTenders(p - 1)
    tenderRows.value = res.content
    tenderPage.value = res.number
    tenderTotalPages.value = res.totalPages
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    tendersLoading.value = false
  }
}
async function cancelTender(row) {
  const reason = await promptDialog(t('tender.cancelReason'))
  if (reason === null) return
  try {
    const u = await adminTenderApi.cancel(row.id, reason || undefined)
    const i = tenderRows.value.findIndex((r) => r.id === u.id)
    if (i >= 0) tenderRows.value[i] = u
    // Under a status filter the tender no longer belongs in the list: read the page again.
    if (tenderStatus.value && u.status !== tenderStatus.value) await loadTenders(tenderPage.value)
    notice.value = t('tender.updated')
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  }
}
const orderColumns = computed(() => [
  { key: 'order', label: t('orders.order') },
  { key: 'parties', label: t('orders.sellerBuyer') },
  { key: 'total', label: t('orders.total') },
  { key: 'payment', label: t('orders.paymentLabel') },
  { key: 'status', label: t('seller.colStatus') },
  { key: 'actions', label: '' }
])
async function loadOrders(p = 0) {
  ordersLoading.value = true
  error.value = ''
  try {
    const res = await adminOrderApi.list({ status: orderStatus.value || undefined, q: orderQ.value || undefined, page: p, size: 25 })
    if (!res.content.length && p > 0) return await loadOrders(p - 1)
    orderRows.value = res.content
    orderPage.value = res.number
    orderTotalPages.value = res.totalPages
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    ordersLoading.value = false
  }
}
/** Shows the changed order; under a status filter it no longer matches, the page is read again. */
async function replaceOrder(o) {
  const i = orderRows.value.findIndex((r) => r.id === o.id)
  if (i >= 0) orderRows.value[i] = o
  if (orderStatus.value && o.status !== orderStatus.value) await loadOrders(orderPage.value)
}
async function confirmOrderPayment(row) {
  const ref = await promptDialog(t('orders.transferRefHint'))
  if (ref === null) return
  try {
    await replaceOrder(await adminOrderApi.confirmPayment(row.id, ref || undefined))
    notice.value = t('orders.updated')
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  }
}
async function cancelOrder(row) {
  const reason = await promptDialog(t('orders.confirmCancel'))
  if (reason === null) return
  try {
    await replaceOrder(await adminOrderApi.cancel(row.id, reason || undefined))
    notice.value = t('orders.updated')
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  }
}
const catForm = reactive({ parentId: '', nameEn: '', nameAm: '', kind: 'PRODUCT', baseUnit: '', allowedOrgTypesText: 'SUPPLIER', tenderable: false, active: true, attributesJson: '[]' })

const columns = computed(() => [
  { key: 'title', label: t('seller.colListing') },
  { key: 'seller', label: t('admin.market.colSeller') },
  { key: 'price', label: t('seller.colPrice') },
  { key: 'status', label: t('seller.colStatus') },
  { key: 'actions', label: '' }
])

function statusCls(s) {
  return { PUBLISHED: 'bg-green-100 text-green-800', PENDING_REVIEW: 'bg-amber-100 text-amber-800', PAUSED: 'bg-gray-200 text-gray-700', DRAFT: 'bg-gray-100 text-gray-600', ARCHIVED: 'bg-red-50 text-red-700' }[s] || ''
}
function fail(e) {
  error.value = e?.response?.data?.message || t('market.loadError')
}
function replace(u) {
  const i = rows.value.findIndex((r) => r.id === u.id)
  if (i >= 0) rows.value[i] = u
}
/**
 * After a listing is approved or rejected: under a status filter it no longer matches (the list
 * opens on "Pending review") the page is read again, and so is the number of published listings
 * beside each category.
 */
async function moderated(u) {
  replace(u)
  await Promise.all([status.value && u.status !== status.value ? loadListings(page.value) : null, loadCategories()])
}

async function loadListings(p = 0) {
  loading.value = true
  error.value = ''
  try {
    const res = await adminMarketApi.listings({ status: status.value || undefined, q: q.value || undefined, page: p, size: 25 })
    if (!res.content.length && p > 0) return await loadListings(p - 1)
    rows.value = res.content
    page.value = res.number
    totalPages.value = res.totalPages
  } catch (e) {
    fail(e)
  } finally {
    loading.value = false
  }
}
async function approve(row) {
  try {
    await moderated(await adminMarketApi.approve(row.id))
    notice.value = t('admin.market.approved', { title: row.title })
  } catch (e) {
    fail(e)
  }
}
async function reject(row) {
  const reason = await promptDialog(t('admin.market.rejectReason'))
  if (reason === null) return
  try {
    await moderated(await adminMarketApi.reject(row.id, reason))
  } catch (e) {
    fail(e)
  }
}
async function feature(row) {
  try {
    replace(await adminMarketApi.feature(row.id, !row.featured))
  } catch (e) {
    fail(e)
  }
}

async function loadCategories() {
  try {
    cats.value = await adminMarketApi.categories()
  } catch (e) {
    fail(e)
  }
}
function resetCat() {
  editing.value = null
  catOpen.value = false
  Object.assign(catForm, { parentId: '', nameEn: '', nameAm: '', kind: 'PRODUCT', baseUnit: '', allowedOrgTypesText: 'SUPPLIER', tenderable: false, active: true, attributesJson: '[]' })
}
function editCategory(c) {
  editing.value = c
  Object.assign(catForm, {
    parentId: c.parentId || '',
    nameEn: c.nameEn,
    nameAm: c.nameAm || '',
    kind: c.kind,
    baseUnit: c.baseUnit || '',
    allowedOrgTypesText: c.allowedOrgTypes.join(','),
    tenderable: c.tenderable,
    active: c.active,
    attributesJson: JSON.stringify(c.attributes || [], null, 2)
  })
  catOpen.value = true
}
function newCategory() {
  resetCat()
  error.value = ''
  catOpen.value = true
}
async function saveCategory() {
  error.value = ''
  let attributes
  try {
    attributes = JSON.parse(catForm.attributesJson || '[]')
  } catch {
    error.value = t('admin.market.badSchema')
    return
  }
  const body = {
    parentId: catForm.parentId || null,
    nameEn: catForm.nameEn,
    nameAm: catForm.nameAm,
    kind: catForm.kind,
    baseUnit: catForm.baseUnit,
    allowedOrgTypes: catForm.allowedOrgTypesText.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean),
    tenderable: catForm.tenderable,
    active: catForm.active,
    attributes
  }
  try {
    if (editing.value) await adminMarketApi.updateCategory(editing.value.id, body)
    else await adminMarketApi.createCategory(body)
    notice.value = t('admin.market.categorySaved')
    resetCat()
    await loadCategories()
  } catch (e) {
    fail(e)
  }
}
async function deleteCategory(c) {
  if (!await confirmDialog(t('admin.market.confirmDelete', { name: c.nameEn }))) return
  try {
    await adminMarketApi.deleteCategory(c.id)
    await loadCategories()
  } catch (e) {
    fail(e)
  }
}

onMounted(() => {
  loadListings(0)
  loadOrders(0)
  loadTenders(0)
  loadCategories()
  sampleStatus()
})
</script>
