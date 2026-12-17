<template>
  <div class="min-h-screen bg-violet-50 py-8 px-4 text-gray-900 sm:px-6">
    <div class="mx-auto max-w-5xl">
      <PageHeader :eyebrow="$t('marketplace.eyebrow')" :title="$t('orders.createTitle')" :subtitle="$t('orders.createSubtitle')" />

      <div v-if="loading" class="h-64 animate-pulse rounded-2xl bg-white" />
      <div v-else-if="error && !listing" class="rounded-2xl border border-gray-200 bg-white p-10 text-center">
        <p class="font-semibold">{{ error }}</p>
        <router-link :to="localized('/marketplace/products')" class="mt-4 inline-block text-sm font-semibold text-primary-700 hover:underline">{{ $t('market.backToMarket') }}</router-link>
      </div>

      <div v-else-if="listing && !auth.isAuthenticated" class="mx-auto max-w-lg rounded-2xl border border-gray-200 bg-white p-5 sm:p-6" data-testid="order-account">
        <p class="mb-4 text-sm text-gray-600">{{ $t('accountSheet.orderIntro', { title: listing.title }) }}</p>
        <PurchaseAccountStep :title="$t('accountSheet.title')" :subtitle="$t('accountSheet.subtitleOrder')" @authenticated="onAuthenticated" />
      </div>
      <form v-else-if="listing" class="grid gap-6 lg:grid-cols-3" data-testid="order-form" @submit.prevent="submit">
        <div class="min-w-0 space-y-5 lg:col-span-2">
          <section class="rounded-2xl border border-gray-200 bg-white p-5">
            <h2 class="font-bold">{{ $t('orders.sectionItem') }}</h2>
            <div class="mt-3 flex items-center gap-4">
              <div class="h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-gray-100">
                <img v-if="listing.images?.[0]" :src="thumbUrl(listing.images[0].imageUrl, 320)" :alt="listing.title" class="h-full w-full object-cover" />
              </div>
              <div class="min-w-0 flex-1">
                <router-link :to="localized(`/marketplace/listings/${listing.slug}`)" class="block truncate font-semibold hover:underline">{{ listing.title }}</router-link>
                <p class="text-sm text-gray-500">{{ listing.seller.name }}</p>
                <p class="mt-1 text-sm font-semibold text-primary-800">{{ money(listing.unitPrice, listing.currency) }}<span v-if="listing.unit" class="font-normal text-gray-500"> / {{ listing.unit }}</span> <span class="text-xs font-normal text-gray-500">{{ listing.vatInclusive ? $t('market.vatIncl') : $t('market.vatExcl') }}</span></p>
              </div>
            </div>
            <label class="mt-4 block text-sm">
              <span class="font-semibold text-gray-700">{{ $t('orders.quantity') }}</span>
              <div class="mt-1 flex max-w-xs rounded-lg border border-gray-300">
                <input v-model.number="form.quantity" type="number" :min="listing.minOrderQty || 0.01" :max="listing.stockQty || undefined" step="any" required class="w-full rounded-l-lg px-3 py-2 text-sm" data-testid="qty" />
                <span v-if="listing.unit" class="flex items-center rounded-r-lg bg-gray-50 px-3 text-xs text-gray-500">{{ listing.unit }}</span>
              </div>
              <span class="mt-1 block text-xs text-gray-500">
                <span v-if="listing.minOrderQty">{{ $t('market.minOrder') }}: {{ listing.minOrderQty }} {{ listing.unit }}. </span>
                <span v-if="listing.stockQty != null">{{ $t('market.inStockQty', { n: Math.round(listing.stockQty), unit: listing.unit || '' }) }}</span>
              </span>
            </label>
          </section>

          <section class="rounded-2xl border border-gray-200 bg-white p-5">
            <h2 class="font-bold">{{ $t('orders.sectionDelivery') }}</h2>
            <div class="mt-3 grid gap-3 sm:grid-cols-2">
              <label class="block text-sm sm:col-span-2">
                <span class="font-semibold text-gray-700">{{ $t('orders.deliveryAddress') }}</span>
                <input v-model="form.deliveryAddress" type="text" required class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" data-testid="address" />
              </label>
              <label class="block text-sm">
                <span class="font-semibold text-gray-700">{{ $t('quotes.deliveryRegion') }}</span>
                <input v-model="form.deliveryRegion" type="text" list="regions" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
                <datalist id="regions"><option v-for="r in listing.deliveryAreas" :key="r" :value="r" /></datalist>
              </label>
              <label class="block text-sm">
                <span class="font-semibold text-gray-700">{{ $t('orders.contactPhone') }}</span>
                <input v-model="form.contactPhone" type="tel" required class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" data-testid="phone" />
              </label>
              <label class="block text-sm">
                <span class="font-semibold text-gray-700">{{ $t('orders.contactEmail') }}</span>
                <input v-model="form.contactEmail" type="email" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              </label>
              <label class="block text-sm sm:col-span-2">
                <span class="font-semibold text-gray-700">{{ $t('orders.notes') }}</span>
                <textarea v-model="form.notes" rows="2" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              </label>
            </div>
          </section>

          <section class="rounded-2xl border border-gray-200 bg-white p-5">
            <h2 class="font-bold">{{ $t('orders.sectionPayment') }}</h2>
            <div class="mt-3 grid gap-2 sm:grid-cols-3">
              <label v-for="m in methods" :key="m" class="flex cursor-pointer items-start gap-2 rounded-xl border p-3 text-sm" :class="form.paymentMethod === m ? 'border-primary-500 bg-primary-50' : 'border-gray-200'">
                <input v-model="form.paymentMethod" type="radio" :value="m" class="mt-0.5" :data-testid="`method-${m}`" />
                <span>
                  <span class="block font-semibold">{{ $t(`orders.method.${m}`) }}</span>
                  <span class="block text-xs text-gray-500">{{ $t(`orders.methodHelp.${m}`) }}</span>
                </span>
              </label>
            </div>
          </section>
        </div>

        <aside class="min-w-0 space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div class="rounded-2xl border border-gray-200 bg-white p-5">
            <h2 class="font-bold">{{ $t('orders.summary') }}</h2>
            <dl class="mt-3 space-y-1 text-sm">
              <div class="flex justify-between"><dt class="text-gray-600">{{ form.quantity || 0 }} × {{ money(listing.unitPrice, listing.currency) }}</dt><dd class="font-semibold">{{ money(goods, listing.currency) }}</dd></div>
              <div v-if="!listing.vatInclusive" class="flex justify-between text-xs text-gray-500"><dt>{{ $t('orders.vatAdded') }}</dt><dd>{{ money(goods * 0.15, listing.currency) }}</dd></div>
              <div class="flex justify-between border-t border-gray-200 pt-2 text-base"><dt class="font-bold">{{ $t('orders.estimatedTotal') }}</dt><dd class="font-extrabold text-primary-800" data-testid="estimate">{{ money(estimate, listing.currency) }}</dd></div>
            </dl>
            <p class="mt-2 text-xs text-gray-500">{{ $t('orders.feeNote') }}</p>
            <p v-if="error" class="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700" role="alert">{{ error }}</p>
            <button type="submit" class="mt-4 w-full btn btn-primary" :disabled="busy || !form.quantity" data-testid="place-order"><span class="material-icons" aria-hidden="true">shopping_cart_checkout</span>{{ busy ? $t('common.saving') : $t('orders.placeOrder') }}</button>
            <p class="mt-2 text-center text-[11px] text-gray-500">{{ $t('orders.placeNote') }}</p>
          </div>
        </aside>
      </form>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import PageHeader from '@/shared/components/PageHeader.vue'
import { thumbUrl } from '@/shared/api/client'
import { useAuthStore } from '@/features/auth'
import { useDynamicSeo } from '@/shared/composables/useDynamicSeo'
import PurchaseAccountStep from '@/features/purchase/components/PurchaseAccountStep.vue'
import { marketApi, orderApi, canOrderNow, money } from '../api/market.api'

const route = useRoute()
const router = useRouter()
const { t, locale } = useI18n()
const auth = useAuthStore()
const listing = ref(null)
const loading = ref(true)
const busy = ref(false)
const error = ref('')
const methods = ['ONLINE', 'BANK_TRANSFER', 'ON_DELIVERY']
const form = reactive({ quantity: null, deliveryAddress: '', deliveryRegion: '', contactPhone: auth.user?.phoneNumber || '', contactEmail: auth.user?.email || '', notes: '', paymentMethod: 'ONLINE' })

useDynamicSeo(computed(() => ({ title: `${t('orders.createTitle')} - Ethio Build Connect`, description: t('orders.createSubtitle'), pagePath: route.path })))

const goods = computed(() => (listing.value?.unitPrice || 0) * (form.quantity || 0))
const estimate = computed(() => (listing.value?.vatInclusive ? goods.value : goods.value * 1.15))

function localized(p) {
  return `${locale.value === 'am' ? '/am' : ''}${p}`
}
function onAuthenticated(details) {
  if (!form.contactPhone) form.contactPhone = details?.phone || auth.user?.phoneNumber || ''
  if (!form.contactEmail) form.contactEmail = details?.email || auth.user?.email || ''
}
async function load() {
  loading.value = true
  try {
    const slug = String(route.query.listing || '')
    if (!slug) throw new Error('no listing')
    listing.value = await marketApi.detail(slug)
    if (!canOrderNow(listing.value)) {
      error.value = t('orders.notOrderable')
      listing.value = null
      return
    }
    const q = Number(route.query.qty)
    form.quantity = q > 0 ? q : listing.value.minOrderQty || 1
    form.deliveryRegion = listing.value.deliveryAreas?.[0] || ''
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    loading.value = false
  }
}
async function submit() {
  busy.value = true
  error.value = ''
  try {
    const o = await orderApi.place({
      listingId: listing.value.id,
      quantity: form.quantity,
      paymentMethod: form.paymentMethod,
      deliveryAddress: form.deliveryAddress,
      deliveryRegion: form.deliveryRegion || undefined,
      contactPhone: form.contactPhone,
      contactEmail: form.contactEmail || undefined,
      notes: form.notes || undefined
    })
    router.push({ path: localized(`/workspace/marketplace/my-orders/${o.id}`), query: { created: '1' } })
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    busy.value = false
  }
}
onMounted(load)
</script>
