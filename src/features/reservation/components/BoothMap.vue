<template>
  <div class="booth-map min-w-0 max-w-full">
    <div class="mb-2 flex items-center justify-between gap-2 sm:hidden">
      <p class="text-[11px] text-gray-500">{{ $t('booth.scrollHint') }}</p>
      <div class="flex gap-1">
        <button type="button" class="rounded-md border border-gray-300 px-2 py-0.5 text-sm font-bold text-gray-700" :aria-label="$t('booth.zoomOut')" @click="zoom = Math.max(1, zoom - 0.5)">−</button>
        <button type="button" class="rounded-md border border-gray-300 px-2 py-0.5 text-sm font-bold text-gray-700" :aria-label="$t('booth.zoomIn')" @click="zoom = Math.min(3, zoom + 0.5)">+</button>
      </div>
    </div>
    <div class="booth-map__scroll">
    <svg :viewBox="`0 0 ${W} ${H}`" class="booth-map__svg h-auto w-full select-none" :style="svgStyle" role="img" :aria-label="$t('booth.mapAria')">
      <!-- hall -->
      <rect x="0" y="0" :width="W" :height="H" rx="10" fill="#faf9fd" stroke="#d9d2ea" />
      <!-- fixtures -->
      <g font-family="Roboto, Helvetica, Arial, sans-serif" font-size="9" fill="#5b4b85" text-anchor="middle">
        <rect :x="pad" :y="pad" :width="topW" :height="topH" fill="#efeaf8" stroke="#d9d2ea" />
        <text :x="pad + topW / 2" :y="pad + topH / 2 + 3" font-weight="700">{{ $t('booth.entrance') }}</text>
        <rect :x="pad" :y="pad + topH + 6" :width="sideW" :height="leftFeatureH" fill="#efeaf8" stroke="#d9d2ea" />
        <text :x="pad + sideW / 2" :y="pad + topH + 6 + leftFeatureH / 2 + 3">{{ $t('booth.featureArea') }}</text>
        <rect :x="pad" :y="H - pad - stageH" :width="sideW" :height="stageH" fill="#2e1065" />
        <text :x="pad + sideW / 2" :y="H - pad - stageH / 2 + 3" fill="#fde047" font-weight="700">{{ $t('booth.stage') }}</text>
        <rect :x="W - pad - sideW" :y="pad + topH + 6" :width="sideW" :height="aidH" fill="#fff1f2" stroke="#fecdd3" />
        <text :x="W - pad - sideW / 2" :y="pad + topH + 6 + aidH / 2 + 3" fill="#be123c" font-weight="700">{{ $t('booth.firstAid') }}</text>
        <rect :x="W - pad - sideW" :y="H - pad - stageH" :width="sideW" :height="stageH" fill="#efeaf8" stroke="#d9d2ea" />
        <text :x="W - pad - sideW / 2" :y="H - pad - stageH / 2 + 3">{{ $t('booth.cafeteria') }}</text>
        <text :x="W / 2" :y="H - 4" font-size="8" fill="#8b7fb0">{{ $t('booth.vipEntrance') }}</text>
        <text v-for="b in blockLabels" :key="b.label" :x="b.x" :y="gridY + gridH + 11" font-weight="800" fill="#6d28d9">{{ b.label }}</text>
      </g>
      <!-- booths -->
      <defs>
        <pattern id="booth-ineligible" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill="#f3f4f6" />
          <line x1="0" y1="0" x2="0" y2="6" stroke="#d1d5db" stroke-width="2" />
        </pattern>
      </defs>
      <g v-for="b in placed" :key="b.code" :class="['booth', b.status.toLowerCase(), { selected: isSelected(b.code), pickable: canPick(b), ineligible: !eligible(b) }]" :tabindex="canPick(b) ? 0 : -1" role="button" :aria-pressed="isSelected(b.code)" :aria-disabled="selectable && !canPick(b)" :aria-label="`${b.code} ${$t('booth.status.' + b.status)}${eligible(b) ? '' : ' · ' + $t('booth.notForPackage')}`" @click="toggle(b)" @keydown.enter.prevent="toggle(b)" @keydown.space.prevent="toggle(b)">
        <title>{{ b.code }} · {{ $t('booth.type.' + b.boothType) }} · {{ $t('booth.status.' + b.status) }}{{ price(b) ? ' · ' + price(b).toLocaleString() + ' ETB' : '' }}{{ selectable && !eligible(b) ? ' · ' + $t('booth.notForPackage') : selectable && overBudget(b) ? ' · ' + $t('booth.overBudget') : '' }}</title>
        <rect :x="b.x" :y="b.y" :width="b.w" :height="b.h" rx="2" :fill="fill(b)" :stroke="stroke(b)" :stroke-width="strokeWidth(b)" />
        <text :x="b.x + b.w / 2" :y="b.y + b.h / 2 + 3" font-size="7.5" font-family="Roboto, Helvetica, Arial, sans-serif" font-weight="600" text-anchor="middle" :fill="textFill(b)">{{ b.code }}</text>
      </g>
    </svg>
    </div>
    <div class="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-gray-600">
      <span class="inline-flex items-center gap-1"><i class="inline-block h-3 w-3 rounded-sm bg-amber-300"></i>{{ $t('booth.status.HELD') }}</span>
      <span class="inline-flex items-center gap-1"><i class="inline-block h-3 w-3 rounded-sm bg-gray-400"></i>{{ $t('booth.status.SOLD') }}</span>
      <span v-if="selectable" class="inline-flex items-center gap-1"><i class="inline-block h-3 w-3 rounded-sm bg-primary-600"></i>{{ $t('booth.selectedLegend') }}</span>
      <span v-if="selectable && allowedTypes" class="inline-flex items-center gap-1"><i class="inline-block h-3 w-3 rounded-sm" style="background: repeating-linear-gradient(45deg,#f3f4f6,#f3f4f6 2px,#d1d5db 2px,#d1d5db 4px)"></i>{{ $t('booth.notForPackage') }}</span>
      <span class="inline-flex items-center gap-1"><i class="inline-block h-3 w-3 rounded-sm border border-violet-300 bg-white"></i>{{ $t('booth.type.STANDARD') }}</span>
      <span class="inline-flex items-center gap-1"><i class="inline-block h-3 w-3 rounded-sm border-2 border-sky-600 bg-sky-100"></i>{{ $t('booth.type.CORNER') }}</span>
      <span class="inline-flex items-center gap-1"><i class="inline-block h-3 w-3 rounded-sm border-2 border-amber-600 bg-orange-50"></i>{{ $t('booth.type.PREMIUM') }}</span>
    </div>
    <div v-if="priceLegend.length" class="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-gray-600" data-testid="price-legend">
      <span v-for="p in priceLegend" :key="p.type" class="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2 py-0.5 font-semibold text-primary-800">{{ $t(`booth.type.${p.type}`) }} · {{ p.price.toLocaleString() }} ETB</span>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  /** [{ code, block, col, row, boothType, status }] */
  booths: { type: Array, default: () => [] },
  selectable: { type: Boolean, default: false },
  selected: { type: Array, default: () => [] },
  maxSelect: { type: Number, default: 0 },
  /** Admin mode: any booth is clickable, selection rules do not apply. */
  adminPick: { type: Boolean, default: false },
  /** Booth types the current package may take; null = no restriction. */
  allowedTypes: { type: Array, default: null },
  /** Package price: the picked booths may not be worth more than this (0 = no cap). */
  budget: { type: Number, default: 0 },
  /** Admin multi-select: clicks toggle booths in `selected` with no package rules. */
  multi: { type: Boolean, default: false },
  /** Booth codes the viewer's own reservation holds: pickable even though the plan shows them held. */
  own: { type: Array, default: () => [] }
})
const zoom = ref(1)
const svgStyle = computed(() => (zoom.value > 1 ? { width: `${zoom.value * 100}%`, minWidth: `${600 * zoom.value}px` } : {}))
const emit = defineEmits(['update:selected', 'pick'])

// Geometry (SVG units). Columns: 0 = left perimeter, 1-2 A, 3-5 B, 6-8 C, 9-10 D, 11 = right perimeter.
const W = 640
const H = 420
const pad = 8
const sideW = 74
const topH = 34
const topW = W - 2 * pad
const leftFeatureH = 70
const stageH = 70
const aidH = 48
const cell = 30
const gap = 3
const blockGap = 14
const gridY = pad + topH + 14
const gridH = 10 * cell + 9 * gap

const colX = computed(() => {
  const xs = {}
  let x = pad + sideW + 10
  xs[0] = x
  x += cell + blockGap
  for (const [cols, w] of [[[1, 2], 2], [[3, 4, 5], 3], [[6, 7, 8], 3], [[9, 10], 2]]) {
    cols.forEach((c, i) => { xs[c] = x + i * (cell + gap) })
    x += w * (cell + gap) - gap + blockGap
  }
  xs[11] = x
  return xs
})

const blockLabels = computed(() => [
  { label: 'A', x: colX.value[1] + cell + gap / 2 },
  { label: 'B', x: colX.value[4] + cell / 2 },
  { label: 'C', x: colX.value[7] + cell / 2 },
  { label: 'D', x: colX.value[9] + cell + gap / 2 }
])

const placed = computed(() =>
  props.booths.map((b) => {
    const perimeter = b.col === 0 || b.col === 11
    const slots = b.col === 0 ? 11 : 9
    const h = perimeter ? (gridH - (slots - 1) * gap) / slots : cell
    const y = perimeter ? gridY + (b.row - 1) * (h + gap) : gridY + (b.row - 1) * (cell + gap)
    return { ...b, x: colX.value[b.col] ?? 0, y, w: cell, h }
  })
)

function isSelected(code) {
  return props.selected.includes(code)
}
function price(b) {
  return Number(b.priceEtb || 0)
}
/** Lowest price per booth type, so the map says what each kind costs without hovering. */
const priceLegend = computed(() => {
  const byType = new Map()
  for (const b of props.booths) {
    const v = price(b)
    if (!v) continue
    if (!byType.has(b.boothType) || v < byType.get(b.boothType)) byType.set(b.boothType, v)
  }
  return ['STANDARD', 'CORNER', 'PREMIUM'].filter((t) => byType.has(t)).map((t) => ({ type: t, price: byType.get(t) }))
})
function worth(codes) {
  const set = new Set(codes)
  return props.booths.filter((x) => set.has(x.code)).reduce((sum, x) => sum + price(x), 0)
}
function eligible(b) {
  if (props.allowedTypes && !props.allowedTypes.includes(b.boothType)) return false
  // A booth that alone costs more than the package is out of reach for it.
  if (props.budget > 0 && price(b) > props.budget) return false
  return true
}
/** Adding this booth would push the picked booths past the package price. */
function overBudget(b) {
  if (props.budget <= 0 || isSelected(b.code)) return false
  return worth([...props.selected, b.code]) > props.budget
}
function isOwn(b) {
  return props.own.includes(b.code)
}
function canPick(b) {
  if (props.adminPick) return true
  if (!props.selectable) return false
  // A picked booth can always be unpicked, even when the package changed underneath it.
  if (isSelected(b.code)) return true
  if (!eligible(b)) return false
  return b.status === 'AVAILABLE' || isOwn(b)
}
function toggle(b) {
  if (props.adminPick) {
    if (props.multi) {
      emit('update:selected', isSelected(b.code) ? props.selected.filter((c) => c !== b.code) : [...props.selected, b.code])
    }
    emit('pick', b)
    return
  }
  if (!canPick(b)) return
  let next = isSelected(b.code) ? props.selected.filter((c) => c !== b.code) : [...props.selected, b.code]
  if (!isSelected(b.code) && props.maxSelect > 0 && next.length > props.maxSelect) {
    // One-booth packages swap the pick instead of refusing it.
    if (props.maxSelect !== 1) return
    next = [b.code]
  }
  if (!isSelected(b.code) && props.budget > 0 && worth(next) > props.budget) return
  emit('update:selected', next)
  emit('pick', b)
}
/** Booth type is carried by the tint and outline; status by the stronger fills (held, sold, pick). */
const TYPE_STYLE = {
  STANDARD: { fill: '#ffffff', stroke: '#c4b5fd' },
  CORNER: { fill: '#e0f2fe', stroke: '#0284c7' },
  PREMIUM: { fill: '#fff7ed', stroke: '#d97706' }
}
function typeStyle(b) {
  return TYPE_STYLE[b.boothType] || TYPE_STYLE.STANDARD
}
function fill(b) {
  if (isSelected(b.code)) return '#6d28d9'
  if (props.selectable && !eligible(b) && b.status === 'AVAILABLE') return 'url(#booth-ineligible)'
  if (b.status === 'SOLD') return '#9ca3af'
  if (b.status === 'HELD' && !isOwn(b)) return '#fcd34d'
  if (b.status === 'BLOCKED') return '#e5e7eb'
  return typeStyle(b).fill
}
function stroke(b) {
  if (isSelected(b.code)) return '#4c1d95'
  return typeStyle(b).stroke
}
function strokeWidth(b) {
  if (isSelected(b.code)) return 2
  return b.boothType === 'STANDARD' ? 1 : 1.5
}
function textFill(b) {
  if (isSelected(b.code)) return '#ffffff'
  if (b.status === 'SOLD') return '#ffffff'
  if (props.selectable && !eligible(b)) return '#9ca3af'
  return '#2e1065'
}
</script>

<style scoped>
/* Phones: keep the codes legible and let the plan scroll sideways instead of shrinking. */
.booth-map { width: 100%; }
.booth-map__scroll { overflow-x: auto; -webkit-overflow-scrolling: touch; max-width: 100%; }
.booth-map__svg { min-width: 600px; }
@media (min-width: 640px) { .booth-map__svg { min-width: 0; } }
.booth.pickable { cursor: pointer; }
.booth.pickable:hover rect { filter: brightness(0.95); }
.booth:not(.pickable) { cursor: default; }
.booth:focus { outline: none; }
.booth:focus rect { stroke: #4c1d95; stroke-width: 2; }
</style>
