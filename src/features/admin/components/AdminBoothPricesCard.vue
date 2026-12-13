<template>
  <section class="rounded-xl border border-admin-line/20 bg-admin-surface p-4" data-testid="booth-prices-card">
    <p class="text-sm font-semibold text-admin-fg">{{ $t('admin.reservations.pricesByType') }}</p>
    <p class="mt-1 text-xs text-admin-subtle">{{ $t('admin.reservations.pricesHint') }}</p>
    <form class="mt-3" data-testid="price-form" @submit.prevent="savePrices">
      <div class="grid max-w-md grid-cols-3 gap-2">
        <label v-for="ty in TYPES" :key="ty" class="block text-[11px] text-admin-subtle">{{ $t(`booth.type.${ty}`) }}
          <input v-model.number="priceForm[ty]" type="number" min="0" step="1000" class="mt-1 w-full rounded-lg border border-admin-line/20 bg-transparent px-2 py-1.5 text-sm text-admin-fg" :data-testid="`price-${ty}`" />
        </label>
      </div>
      <div class="mt-3 flex flex-wrap items-center gap-2">
        <button type="submit" :disabled="busy" class="rounded-lg bg-admin-nav px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50" data-testid="price-save">{{ $t('admin.reservations.pricesApply') }}</button>
        <span v-if="notice" class="text-xs font-semibold text-emerald-600" role="status">{{ notice }}</span>
      </div>
      <p v-if="error" class="mt-2 text-xs text-red-500" role="alert">{{ error }}</p>
    </form>
  </section>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { reservationApi, type BoothType } from '@/features/reservation/api/reservation.api'

/** The price of every booth of a type (standard, corner, premium), set in one go. */
const { t } = useI18n()
const TYPES: BoothType[] = ['STANDARD', 'CORNER', 'PREMIUM']
const priceForm = reactive<Record<string, number | null | ''>>({ STANDARD: null, CORNER: null, PREMIUM: null })
const busy = ref(false)
const notice = ref('')
const error = ref<string | null>(null)

/** Shows the lowest current price of each type, as the floor plan page did. */
async function load() {
  const list = await reservationApi.adminBooths()
  for (const ty of TYPES) {
    const prices = list.filter((b) => b.boothType === ty && b.priceEtb != null).map((b) => Number(b.priceEtb))
    priceForm[ty] = prices.length ? Math.min(...prices) : null
  }
}

async function savePrices() {
  const body: Partial<Record<BoothType, number>> = {}
  for (const ty of TYPES) {
    const v = priceForm[ty]
    if (v !== null && v !== '' && !Number.isNaN(Number(v))) body[ty] = Number(v)
  }
  if (!Object.keys(body).length) return
  busy.value = true
  notice.value = ''
  error.value = null
  try {
    const changed = await reservationApi.setBoothPrices(body)
    notice.value = t('admin.reservations.pricesSaved', { n: Object.values(changed).reduce((a, b) => a + b, 0) })
    await load()
  } catch (e: any) {
    error.value = e?.response?.data?.message || 'Could not save'
  } finally {
    busy.value = false
  }
}

onMounted(() => load().catch((e: any) => (error.value = e?.response?.data?.message || 'Could not load')))
</script>
