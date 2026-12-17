<template>
  <WorkspaceLayout active="listings">
    <div class="space-y-6">
      <WorkspaceNav active="listings" :title="$t('seller.title')" :subtitle="$t('seller.subtitle')" />
      <ReturnPolicyCard />
      <div class="flex justify-end">
        <router-link :to="localized('/workspace/marketplace/listings/new')" class="btn btn-primary" data-testid="new-listing">{{ $t('seller.newListing') }}</router-link>
      </div>

      <p v-if="notice" class="rounded-xl bg-green-50 px-4 py-3 text-sm font-medium text-green-800" data-testid="notice">{{ notice }}</p>
      <p v-if="error" class="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" data-testid="error">{{ error }}</p>

      <div v-if="loading" class="h-64 animate-pulse rounded-2xl bg-white" />

      <div v-else-if="!rows.length" class="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
        <span class="material-icons !text-5xl text-gray-300" aria-hidden="true">inventory_2</span>
        <p class="mt-3 font-semibold">{{ $t('seller.emptyTitle') }}</p>
        <p class="mt-1 text-sm text-gray-500">{{ $t('seller.emptyText') }}</p>
      </div>

      <template v-else>
        <!-- Stats -->
        <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div v-for="s in stats" :key="s.label" class="rounded-2xl border border-gray-200 bg-white p-4">
            <p class="text-2xl font-extrabold text-primary-800">{{ s.value }}</p>
            <p class="text-xs text-gray-500">{{ s.label }}</p>
          </div>
        </div>

        <!-- Bulk price -->
        <div v-if="selected.size" class="flex flex-wrap items-center gap-3 rounded-2xl border border-primary-200 bg-primary-50 p-4" data-testid="bulk-bar">
          <p class="text-sm font-semibold">{{ $t('seller.selectedCount', { n: selected.size }) }}</p>
          <!-- The inputs open in a pop-up (docs/BOUNDARIES.md, rule 4); a failure shows inside it (rule 5). -->
          <PopUpForm :label="$t('seller.changePrices')" :title="$t('seller.changePrices')" testid="bulk-price" button-class="btn btn-primary btn-sm" size="sm" :disabled="busy" :closeable="!busy" @open="openBulk">
            <template #default="{ close }">
              <form class="space-y-3" @submit.prevent="applyBulk(close)">
                <p class="text-sm font-semibold">{{ $t('seller.selectedCount', { n: selected.size }) }}</p>
                <div class="flex flex-wrap items-center gap-3">
                  <input v-model.number="bulk.percent" type="number" step="0.5" :placeholder="$t('seller.percentChange')" :aria-label="$t('seller.percentChange')" class="w-32 rounded-lg border border-gray-300 px-3 py-1.5 text-sm" data-testid="bulk-percent" />
                  <span class="text-xs text-gray-500">{{ $t('common.or') }}</span>
                  <input v-model.number="bulk.unitPrice" type="number" min="1" :placeholder="$t('seller.newPrice')" :aria-label="$t('seller.newPrice')" class="w-32 rounded-lg border border-gray-300 px-3 py-1.5 text-sm" data-testid="bulk-unit-price" />
                </div>
                <p v-if="bulkError" class="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert" data-testid="bulk-error">{{ bulkError }}</p>
                <button type="submit" class="btn btn-primary btn-sm" :disabled="busy || (!bulk.percent && !bulk.unitPrice)" data-testid="bulk-apply">{{ $t('seller.applyPrices') }}</button>
              </form>
            </template>
          </PopUpForm>
          <button type="button" class="text-xs font-semibold text-gray-600 hover:underline" @click="selected = new Set()">{{ $t('admin.reservations.clearSelection') }}</button>
        </div>

        <!-- Phone: stacked cards -->
        <ul class="space-y-3 md:hidden" data-testid="listing-cards">
          <li v-for="l in rows" :key="l.id" class="rounded-2xl border border-gray-200 bg-white p-4">
            <div class="flex items-start gap-3">
              <input type="checkbox" class="mt-1" :checked="selected.has(l.id)" @change="toggleOne(l.id)" />
              <div class="h-14 w-16 shrink-0 overflow-hidden rounded-lg bg-gray-100"><img v-if="l.images?.[0]" :src="thumbUrl(l.images[0].imageUrl, 320)" :alt="l.title" class="h-full w-full object-cover" /></div>
              <div class="min-w-0 flex-1">
                <router-link :to="localized(`/workspace/marketplace/listings/${l.id}`)" class="block font-semibold leading-snug hover:underline">{{ l.title }}</router-link>
                <p class="text-xs text-gray-500">{{ (locale === 'am' && l.categoryNameAm) || l.categoryNameEn }}</p>
                <p class="mt-1 text-sm font-semibold text-primary-800">{{ priceLabel(l, $t) }}</p>
              </div>
            </div>
            <div class="mt-3 flex flex-wrap items-center justify-between gap-2">
              <span class="rounded-full px-2 py-0.5 text-[11px] font-bold" :class="statusCls(l.status)">{{ $t(`seller.status.${l.status}`) }}</span>
              <span class="text-xs text-gray-500">{{ $t('market.sellerStats', { views: l.viewCount, enquiries: l.enquiryCount }) }}</span>
            </div>
            <div class="mt-3 flex flex-wrap gap-2">
              <button v-if="l.status === 'PUBLISHED' || l.status === 'PENDING_REVIEW'" type="button" class="btn btn-outline btn-sm" :disabled="busy" @click="pause(l)">{{ $t('seller.pause') }}</button>
              <button v-else-if="l.status !== 'ARCHIVED'" type="button" class="btn btn-primary btn-sm" :disabled="busy" @click="publish(l)">{{ $t('seller.publish') }}</button>
              <router-link v-if="l.status === 'PUBLISHED'" :to="localized(`/workspace/listings/${l.slug}`)" class="btn btn-outline btn-sm">{{ $t('seller.view') }}</router-link>
              <button v-if="l.status !== 'ARCHIVED'" type="button" class="ms-auto rounded-full px-2 py-1.5 text-xs text-gray-500 hover:text-red-600" :disabled="busy" @click="archive(l)">{{ $t('seller.archive') }}</button>
            </div>
          </li>
        </ul>

        <div class="hidden overflow-x-auto rounded-2xl border border-gray-200 bg-white md:block">
          <table class="w-full min-w-[720px] text-sm">
            <thead class="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th class="p-3 text-left"><input type="checkbox" :checked="allSelected" :aria-label="$t('seller.selectAll')" @change="toggleAll" /></th>
                <th class="p-3 text-left">{{ $t('seller.colListing') }}</th>
                <th class="p-3 text-left">{{ $t('seller.colCategory') }}</th>
                <th class="p-3 text-left">{{ $t('seller.colPrice') }}</th>
                <th class="p-3 text-left">{{ $t('seller.colStatus') }}</th>
                <th class="p-3 text-left">{{ $t('seller.colStats') }}</th>
                <th class="p-3"></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="l in rows" :key="l.id" class="border-t border-gray-100" :data-testid="`row-${l.id}`">
                <td class="p-3"><input type="checkbox" :checked="selected.has(l.id)" @change="toggleOne(l.id)" /></td>
                <td class="p-3">
                  <div class="flex items-center gap-3">
                    <div class="h-12 w-14 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                      <img v-if="l.images?.[0]" :src="thumbUrl(l.images[0].imageUrl, 320)" :alt="l.title" class="h-full w-full object-cover" />
                    </div>
                    <div class="min-w-0">
                      <router-link :to="localized(`/workspace/marketplace/listings/${l.id}`)" class="block truncate font-semibold hover:underline">{{ l.title }}</router-link>
                      <p class="text-xs text-gray-500">{{ l.kind === 'SERVICE' ? $t('market.service') : $t('market.product') }}<span v-if="l.brand"> · {{ l.brand }}</span></p>
                    </div>
                  </div>
                </td>
                <td class="p-3 text-gray-700">{{ (locale === 'am' && l.categoryNameAm) || l.categoryNameEn }}</td>
                <td class="p-3 font-semibold text-primary-800">{{ priceLabel(l, $t) }}</td>
                <td class="p-3"><span class="rounded-full px-2 py-0.5 text-[11px] font-bold" :class="statusCls(l.status)">{{ $t(`seller.status.${l.status}`) }}</span></td>
                <td class="p-3 text-xs text-gray-500">{{ $t('market.sellerStats', { views: l.viewCount, enquiries: l.enquiryCount }) }}</td>
                <td class="p-3 text-right">
                  <div class="flex justify-end gap-1">
                    <button v-if="l.status === 'PUBLISHED' || l.status === 'PENDING_REVIEW'" type="button" class="btn btn-outline btn-sm" :disabled="busy" @click="pause(l)">{{ $t('seller.pause') }}</button>
                    <button v-else-if="l.status !== 'ARCHIVED'" type="button" class="btn btn-primary btn-sm" :disabled="busy" :data-testid="`publish-${l.id}`" @click="publish(l)">{{ $t('seller.publish') }}</button>
                    <router-link v-if="l.status === 'PUBLISHED'" :to="localized(`/workspace/listings/${l.slug}`)" class="btn btn-outline btn-sm">{{ $t('seller.view') }}</router-link>
                    <button v-if="l.status !== 'ARCHIVED'" type="button" class="rounded-full px-2 py-1 text-xs text-gray-500 hover:text-red-600" :aria-label="$t('seller.archive')" :disabled="busy" @click="archive(l)">✕</button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
    </div>
  </WorkspaceLayout>
</template>

<script setup>
import { confirmDialog } from '@/shared/dialogs'
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { thumbUrl } from '@/shared/api/client'
import { sellerApi, priceLabel } from '../api/market.api'
import ReturnPolicyCard from '../components/ReturnPolicyCard.vue'
import WorkspaceNav from '@/features/workspace/components/WorkspaceNav.vue'
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import PopUpForm from '@/shared/components/PopUpForm.vue'

const { t, locale } = useI18n()
const rows = ref([])
const loading = ref(true)
const busy = ref(false)
const error = ref('')
const notice = ref('')
const selected = ref(new Set())
const bulk = reactive({ percent: null, unitPrice: null })
/** A failed bulk price change: shown inside its pop-up, not in the page banner. */
const bulkError = ref('')

const allSelected = computed(() => rows.value.length > 0 && rows.value.every((r) => selected.value.has(r.id)))
const stats = computed(() => [
  { label: t('seller.statPublished'), value: rows.value.filter((r) => r.status === 'PUBLISHED').length },
  { label: t('seller.statReview'), value: rows.value.filter((r) => r.status === 'PENDING_REVIEW').length },
  { label: t('seller.statViews'), value: rows.value.reduce((a, r) => a + (r.viewCount || 0), 0) },
  { label: t('seller.statEnquiries'), value: rows.value.reduce((a, r) => a + (r.enquiryCount || 0), 0) }
])

function localized(p) {
  return `${locale.value === 'am' ? '/am' : ''}${p}`
}
function statusCls(s) {
  return { PUBLISHED: 'bg-green-100 text-green-800', PENDING_REVIEW: 'bg-amber-100 text-amber-800', PAUSED: 'bg-gray-200 text-gray-700', DRAFT: 'bg-gray-100 text-gray-600', ARCHIVED: 'bg-red-50 text-red-700' }[s] || ''
}
function fail(e) {
  error.value = e?.response?.data?.message || t('market.loadError')
}
function replace(updated) {
  const i = rows.value.findIndex((r) => r.id === updated.id)
  if (i >= 0) rows.value[i] = updated
}
function toggleOne(id) {
  const s = new Set(selected.value)
  s.has(id) ? s.delete(id) : s.add(id)
  selected.value = s
}
function toggleAll() {
  selected.value = allSelected.value ? new Set() : new Set(rows.value.map((r) => r.id))
}
async function load() {
  loading.value = true
  error.value = ''
  try {
    rows.value = await sellerApi.listings()
  } catch (e) {
    if (e?.response?.status === 403) error.value = e.response.data?.message || t('seller.notSeller')
    else fail(e)
  } finally {
    loading.value = false
  }
}
async function publish(l) {
  busy.value = true
  error.value = ''
  try {
    const u = await sellerApi.publish(l.id)
    replace(u)
    notice.value = u.status === 'PUBLISHED' ? t('seller.published') : t('seller.sentForReview')
  } catch (e) {
    fail(e)
  } finally {
    busy.value = false
  }
}
async function pause(l) {
  busy.value = true
  try {
    replace(await sellerApi.pause(l.id))
    notice.value = t('seller.paused')
  } catch (e) {
    fail(e)
  } finally {
    busy.value = false
  }
}
async function archive(l) {
  if (!await confirmDialog(t('seller.confirmArchive', { title: l.title }))) return
  busy.value = true
  try {
    await sellerApi.archive(l.id)
    rows.value = rows.value.filter((r) => r.id !== l.id)
  } catch (e) {
    fail(e)
  } finally {
    busy.value = false
  }
}
function openBulk() {
  bulkError.value = ''
  bulk.percent = null
  bulk.unitPrice = null
}
async function applyBulk(close) {
  busy.value = true
  error.value = ''
  bulkError.value = ''
  let n
  try {
    n = await sellerApi.bulkPrice([...selected.value], bulk.percent ? { percent: bulk.percent } : { unitPrice: bulk.unitPrice })
  } catch (e) {
    // Stays in the pop-up, which stays open.
    bulkError.value = e?.response?.data?.message || t('market.loadError')
    busy.value = false
    return
  }
  // Saved: the pop-up closes and the page says so. (load reports its own failure on the page.)
  notice.value = t('seller.pricesUpdated', { n })
  bulk.percent = null
  bulk.unitPrice = null
  if (typeof close === 'function') close()
  selected.value = new Set()
  await load()
  busy.value = false
}
onMounted(load)
</script>
