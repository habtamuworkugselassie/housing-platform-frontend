<template>
  <div>
    <p v-if="series.length < 2" class="text-sm text-gray-500">{{ $t('market.noHistory') }}</p>
    <template v-else>
      <svg :viewBox="`0 0 ${W} ${H}`" class="h-40 w-full" role="img" :aria-label="$t('market.tabs.priceHistory')">
        <line v-for="g in 4" :key="g" :x1="pad" :x2="W - pad" :y1="pad + ((H - 2 * pad) * (g - 1)) / 3" :y2="pad + ((H - 2 * pad) * (g - 1)) / 3" stroke="#e5e7eb" stroke-width="1" />
        <polyline :points="points" fill="none" stroke="#6d28d9" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />
        <circle v-for="(p, i) in coords" :key="i" :cx="p.x" :cy="p.y" r="3.5" fill="#6d28d9"><title>{{ p.label }}</title></circle>
      </svg>
      <div class="mt-1 flex justify-between text-[11px] text-gray-500">
        <span>{{ fmtDate(series[0].recordedAt) }}</span>
        <span>{{ $t('market.priceRange', { min: fmt(min), max: fmt(max) }) }}</span>
        <span>{{ fmtDate(series[series.length - 1].recordedAt) }}</span>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({ points: { type: Array, default: () => [] }, currency: { type: String, default: 'ETB' } })
const W = 600
const H = 160
const pad = 14

const series = computed(() =>
  [...props.points]
    .map((p) => ({ recordedAt: p.recordedAt, value: p.unitPrice ?? p.priceFrom }))
    .filter((p) => p.value != null)
    .sort((a, b) => new Date(a.recordedAt) - new Date(b.recordedAt))
)
const min = computed(() => Math.min(...series.value.map((p) => p.value)))
const max = computed(() => Math.max(...series.value.map((p) => p.value)))
const coords = computed(() => {
  const n = series.value.length
  const span = max.value - min.value || 1
  return series.value.map((p, i) => ({
    x: pad + ((W - 2 * pad) * i) / Math.max(1, n - 1),
    y: H - pad - ((H - 2 * pad) * (p.value - min.value)) / span,
    label: `${fmtDate(p.recordedAt)}: ${fmt(p.value)}`
  }))
})
const points = computed(() => coords.value.map((p) => `${p.x},${p.y}`).join(' '))

function fmt(v) {
  return `${props.currency} ${Math.round(v).toLocaleString()}`
}
function fmtDate(d) {
  return new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: '2-digit' })
}
</script>
