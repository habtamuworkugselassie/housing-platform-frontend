<template>
  <div class="booth-map min-w-0 max-w-full">
    <div v-if="readonly && hasExhibitors" class="mb-3" data-testid="booth-find">
      <label class="relative block">
        <span class="sr-only">{{ $t('booth.findCompany') }}</span>
        <MagnifyingGlassIcon class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input v-model="search" type="search" :placeholder="$t('booth.findPlaceholder')" class="w-full rounded-full border border-gray-300 py-2 pl-9 pr-3 text-sm focus:border-primary-500 focus:ring-primary-500" data-testid="booth-find-input" />
      </label>
      <div v-if="focused" class="mt-2 flex items-center gap-3 rounded-2xl border border-violet-200 bg-violet-50 p-3" data-testid="booth-exhibitor-card">
        <img v-if="focused.exhibitorLogoUrl" :src="focused.exhibitorLogoUrl" alt="" class="h-10 w-10 shrink-0 rounded-lg object-contain bg-white ring-1 ring-violet-100" />
        <div class="min-w-0 flex-1">
          <p class="text-[11px] font-semibold uppercase tracking-wide text-primary-700">{{ $t('booth.exhibitorHere') }} · {{ focused.code }}</p>
          <p class="truncate font-bold text-gray-900">{{ focused.exhibitorName }}</p>
          <router-link v-if="focused.exhibitorSlug" :to="companyPath({ slug: focused.exhibitorSlug })" class="text-sm font-semibold text-primary-700 hover:underline" data-testid="booth-exhibitor-link">{{ $t('booth.viewCompany') }} →</router-link>
        </div>
        <button type="button" class="shrink-0 rounded-lg p-1 text-gray-400 hover:text-gray-600" :aria-label="$t('booth.closeCard')" @click="focusedCode = ''"><XMarkIcon class="h-5 w-5" /></button>
      </div>
      <p v-else-if="query" class="mt-2 text-sm text-gray-500" data-testid="booth-find-none">{{ $t('booth.noMatch') }}</p>
    </div>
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
      <g v-for="b in placed" :key="b.code" :class="['booth', b.status.toLowerCase(), { selected: isSelected(b.code), pickable: canPick(b), ineligible: !eligible(b), named: readonly && !!b.exhibitorName, highlighted: highlighted(b) }]" :tabindex="canPick(b) || (readonly && b.exhibitorName) ? 0 : -1" role="button" :aria-pressed="isSelected(b.code)" :aria-disabled="selectable && !canPick(b)" :aria-label="`${b.code} ${$t('booth.status.' + b.status)}${b.exhibitorName ? ' · ' + b.exhibitorName : eligible(b) ? '' : ' · ' + $t('booth.notForPackage')}`" @click="toggle(b)" @keydown.enter.prevent="toggle(b)" @keydown.space.prevent="toggle(b)">
        <title>{{ b.code }} · {{ $t('booth.type.' + b.boothType) }} · {{ $t('booth.status.' + b.status) }}{{ price(b) ? ' · ' + price(b).toLocaleString() + ' ETB' : '' }}{{ b.exhibitorName ? ' · ' + b.exhibitorName : '' }}{{ selectable && !eligible(b) ? ' · ' + $t('booth.notForPackage') : selectable && overBudget(b) ? ' · ' + $t('booth.overBudget') : '' }}</title>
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
import { computed, ref, watch } from 'vue'
import { MagnifyingGlassIcon, XMarkIcon } from '@heroicons/vue/24/outline'
import { companyPath } from '@/shared/publicPaths'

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

// A visitor's read-only plan (not the reservation picker, not admin): booths that a confirmed
// exhibitor holds carry a name, so the plan can be searched and a company found on it.
const readonly = computed(() => !props.selectable && !props.adminPick)
const hasExhibitors = computed(() => props.booths.some((b) => b.exhibitorName))
const search = ref('')
const query = computed(() => search.value.trim().toLowerCase())
const matchCodes = computed(() => {
  if (!query.value) return new Set()
  return new Set(props.booths.filter((b) => (b.exhibitorName || '').toLowerCase().includes(query.value)).map((b) => b.code))
})
const focusedCode = ref('')
const focused = computed(() => props.booths.find((b) => b.code === focusedCode.value && b.exhibitorName) || null)
function highlighted(b) {
  return matchCodes.value.has(b.code) || focusedCode.value === b.code
}
/** The read-only plan's own click: open (or close) the exhibitor card for a taken booth. */
function reveal(b) {
  if (!b.exhibitorName) {
    focusedCode.value = ''
    return
  }
  focusedCode.value = focusedCode.value === b.code ? '' : b.code
}
// A search jumps straight to the one company it finds, so its card opens without a second click.
watch(query, (q) => {
  if (!q) return
  const first = props.booths.find((b) => matchCodes.value.has(b.code))
  focusedCode.value = first ? first.code : ''
})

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
  if (readonly.value) {
    reveal(b)
    return
  }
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
.booth:not(.pickable):not(.named) { cursor: default; }
.booth.named { cursor: pointer; }
.booth.named:hover rect { filter: brightness(0.95); }
.booth:focus { outline: none; }
.booth:focus rect { stroke: #4c1d95; stroke-width: 2; }
/* A searched or opened exhibitor booth: a violet ring so the company stands out on the plan. */
.booth.highlighted rect { stroke: #6d28d9; stroke-width: 2.5; }
.booth.highlighted { filter: drop-shadow(0 0 2px rgba(109, 40, 217, 0.6)); }
</style>
