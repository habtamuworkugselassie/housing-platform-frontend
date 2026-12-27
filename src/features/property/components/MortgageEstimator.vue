<script setup>
/**
 * An estimate of the monthly instalment for a property, built from the bank financing offers the
 * server already returns for the listing — real interest rate, tenure and loan-to-value — so no
 * rate is invented here. The maths is the shared, authoritative helper the purchase flow uses; the
 * bank still sets the final terms, which the disclaimer says.
 */
import { computed, ref } from 'vue'
import { monthlyInstallment } from '@/features/purchase/utils/financing'
import { formatPrice } from '@/shared/utils'

const props = defineProps({
  price: { type: Number, default: 0 },
  offers: { type: Array, default: () => [] }
})

// An offer is usable for an estimate when it names a repayment rate. A zero rate is valid
// (interest-free), so test for null, not falsiness.
const usableOffers = computed(() =>
  (props.offers || []).filter((o) => o && (o.specialInterestRate ?? o.interestRate) != null)
)

const show = computed(() => props.price > 0 && usableOffers.value.length > 0)

const selectedId = ref(null)
const offer = computed(() => {
  const list = usableOffers.value
  return list.find((o) => o.id === selectedId.value) || list[0] || null
})

const rate = computed(() => Number(offer.value?.specialInterestRate ?? offer.value?.interestRate ?? 0))
const ltv = computed(() => Number(offer.value?.specialLTVRatio ?? offer.value?.maxLoanToValueRatio ?? 0.8))
const maxTenure = computed(() => Math.max(12, Number(offer.value?.maxTenureMonths) || 240))
// The most the bank will finance: the loan-to-value share of the price, capped by any absolute cap.
const maxFinanced = computed(() => {
  const byLtv = props.price * Math.min(1, Math.max(0, ltv.value))
  const cap = Number(offer.value?.maxLoanAmount)
  return cap > 0 ? Math.min(byLtv, cap) : byLtv
})
const minDownPct = computed(() =>
  props.price > 0 ? Math.min(100, Math.ceil(((props.price - maxFinanced.value) / props.price) * 100)) : 0
)

// Controls. Reset to the offer's floor whenever the selected offer changes.
const downPct = ref(0)
const tenureMonths = ref(0)
const touched = ref(false)
const effDownPct = computed(() => {
  const floor = minDownPct.value
  return touched.value ? Math.min(100, Math.max(floor, downPct.value)) : floor
})
const effTenure = computed(() => {
  const t = touched.value && tenureMonths.value ? tenureMonths.value : maxTenure.value
  return Math.min(maxTenure.value, Math.max(12, Math.round(t / 12) * 12))
})

const downPayment = computed(() => Math.round((props.price * effDownPct.value) / 100))
const financed = computed(() => Math.max(0, Math.min(maxFinanced.value, props.price - downPayment.value)))
const installment = computed(() => monthlyInstallment(financed.value, rate.value, effTenure.value))

function pickOffer(id) {
  selectedId.value = id
  touched.value = false
}
function onDown(e) {
  touched.value = true
  downPct.value = Number(e.target.value)
}
function onTenure(e) {
  touched.value = true
  tenureMonths.value = Number(e.target.value)
}
</script>

<template>
  <section
    v-if="show"
    class="rounded-2xl border border-gray-200 bg-white p-5 sm:p-8"
    data-testid="mortgage-estimator"
  >
    <p class="text-[13px] font-bold uppercase tracking-[0.12em] text-primary-600">Mortgage</p>
    <h2 class="mb-5 mt-1 text-2xl font-extrabold tracking-tight text-gray-900 sm:text-3xl">
      Estimate your monthly payment
    </h2>

    <!-- Choose the bank offer when the listing carries more than one. -->
    <div v-if="usableOffers.length > 1" class="mb-5 flex flex-wrap gap-2">
      <button
        v-for="o in usableOffers"
        :key="o.id"
        type="button"
        class="rounded-full border px-3.5 py-1.5 text-sm font-semibold transition"
        :class="o.id === offer.id ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-gray-200 bg-white text-gray-600 hover:border-primary-300'"
        @click="pickOffer(o.id)"
      >
        {{ o.creditProductName || 'Financing offer' }}
      </button>
    </div>

    <div class="grid gap-6 sm:grid-cols-2">
      <!-- Down payment -->
      <label class="block">
        <span class="flex items-baseline justify-between">
          <span class="text-sm font-semibold text-gray-700">Down payment</span>
          <span class="text-sm font-bold text-gray-900">{{ effDownPct }}%</span>
        </span>
        <input
          type="range"
          class="mt-2 w-full accent-primary-600"
          :min="minDownPct"
          max="100"
          step="1"
          :value="effDownPct"
          @input="onDown"
        />
        <span class="mt-1 block text-xs text-gray-500">{{ formatPrice(downPayment, 'ETB') }}</span>
      </label>

      <!-- Repayment period -->
      <label class="block">
        <span class="flex items-baseline justify-between">
          <span class="text-sm font-semibold text-gray-700">Repayment period</span>
          <span class="text-sm font-bold text-gray-900">{{ Math.round(effTenure / 12) }} <span>years</span></span>
        </span>
        <input
          type="range"
          class="mt-2 w-full accent-primary-600"
          min="12"
          :max="maxTenure"
          step="12"
          :value="effTenure"
          @input="onTenure"
        />
        <span class="mt-1 block text-xs text-gray-500"><span>Interest rate</span> {{ rate }}%</span>
      </label>
    </div>

    <!-- Result -->
    <div class="mt-6 rounded-2xl border border-primary-100 bg-primary-50 p-5">
      <p class="text-xs font-semibold uppercase tracking-wide text-primary-700">Estimated monthly payment</p>
      <p class="mt-1 text-3xl font-extrabold tracking-tight text-gray-900" data-testid="mortgage-monthly">
        {{ formatPrice(installment, 'ETB') }}
      </p>
      <p class="mt-1 text-sm text-gray-600">
        <span>Financed amount</span> {{ formatPrice(financed, 'ETB') }}
      </p>
    </div>

    <p class="mt-3 text-xs text-gray-500">
      This is an estimate. The bank sets the final rate and terms.
    </p>
  </section>
</template>
