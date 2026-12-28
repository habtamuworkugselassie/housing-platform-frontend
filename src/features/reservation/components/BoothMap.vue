<template>
  <div class="booth-map min-w-0 max-w-full">
    <div :class="withList ? 'lg:flex lg:gap-5' : ''">
      <!-- A visitor's plan: the "who is here" list, searchable, beside the map. -->
      <aside v-if="withList" class="booth-aside mb-4 lg:mb-0 lg:w-60 lg:shrink-0" data-testid="booth-find">
        <label class="relative block">
          <span class="sr-only">{{ $t('booth.findCompany') }}</span>
          <MagnifyingGlassIcon class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input v-model="search" type="search" :placeholder="$t('booth.findPlaceholder')" class="w-full rounded-full border border-gray-300 py-2 pl-9 pr-3 text-sm focus:border-primary-500 focus:ring-primary-500" data-testid="booth-find-input" />
        </label>
        <p class="mt-3 text-[11px] font-semibold uppercase tracking-wide text-gray-500">{{ $t('booth.exhibitors') }} ({{ shownExhibitors.length }})</p>
        <ul class="booth-aside__list mt-1 space-y-0.5" data-testid="booth-exhibitor-list">
          <li v-for="e in shownExhibitors" :key="e.key">
            <button type="button" :class="['flex w-full items-center gap-2 rounded-xl p-1.5 text-left transition hover:bg-violet-50', focusedCode === e.firstCode ? 'bg-violet-100 ring-1 ring-violet-300' : '']" @click="focusBooth(e.firstCode)">
              <span class="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white ring-1 ring-gray-200">
                <img v-if="e.logoUrl" :src="e.logoUrl" alt="" class="h-full w-full object-contain" />
                <span v-else class="text-xs font-bold text-primary-700">{{ e.name.slice(0, 1) }}</span>
              </span>
              <span class="min-w-0 flex-1">
                <span class="block truncate text-sm font-semibold text-gray-900">{{ e.name }}</span>
                <span class="block truncate text-[11px] text-gray-500">{{ e.codes.join(', ') }}</span>
              </span>
            </button>
          </li>
          <li v-if="!shownExhibitors.length" class="px-1.5 py-2 text-sm text-gray-500" data-testid="booth-find-none">{{ $t('booth.noMatch') }}</li>
        </ul>
      </aside>

      <div class="booth-main min-w-0 flex-1">
        <!-- The opened exhibitor, with the link to their page. -->
        <div v-if="withList && focused" class="mb-3 flex items-center gap-3 rounded-2xl border border-violet-200 bg-violet-50 p-3" data-testid="booth-exhibitor-card">
          <span class="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white ring-1 ring-violet-100">
            <img v-if="focused.exhibitorLogoUrl" :src="focused.exhibitorLogoUrl" alt="" class="h-full w-full object-contain" />
            <span v-else class="text-base font-bold text-primary-700">{{ (focused.exhibitorName || '?').slice(0, 1) }}</span>
          </span>
          <div class="min-w-0 flex-1">
            <p class="text-[11px] font-semibold uppercase tracking-wide text-primary-700">{{ $t('booth.exhibitorHere') }} · {{ focused.code }}</p>
            <p class="truncate font-bold text-gray-900">{{ focused.exhibitorName }}</p>
            <router-link v-if="focused.exhibitorSlug" :to="companyPath({ slug: focused.exhibitorSlug })" class="text-sm font-semibold text-primary-700 hover:underline" data-testid="booth-exhibitor-link">{{ $t('booth.viewCompany') }} →</router-link>
          </div>
          <button type="button" class="shrink-0 rounded-lg p-1 text-gray-400 hover:text-gray-600" :aria-label="$t('booth.closeCard')" @click="focusedCode = ''"><XMarkIcon class="h-5 w-5" /></button>
        </div>

        <div class="mb-2 flex items-center justify-between gap-2">
          <p class="text-[11px] text-gray-500 sm:hidden">{{ zoom > 1 ? $t('booth.dragHint') : $t('booth.scrollHint') }}</p>
          <span class="hidden sm:block"></span>
          <div class="flex items-center gap-1">
            <button type="button" class="rounded-md border border-gray-300 px-2 py-0.5 text-sm font-bold text-gray-700 disabled:opacity-40" :aria-label="$t('booth.zoomOut')" :disabled="zoom <= 1" @click="setZoom(zoom - 0.5)">−</button>
            <button type="button" class="rounded-md border border-gray-300 px-2 py-0.5 text-[11px] font-semibold text-gray-600" :aria-label="$t('booth.zoomReset')" @click="setZoom(1)">{{ Math.round(zoom * 100) }}%</button>
            <button type="button" class="rounded-md border border-gray-300 px-2 py-0.5 text-sm font-bold text-gray-700 disabled:opacity-40" :aria-label="$t('booth.zoomIn')" :disabled="zoom >= 4" @click="setZoom(zoom + 0.5)">+</button>
          </div>
        </div>

        <div ref="scrollEl" class="booth-map__scroll" :class="{ 'cursor-grab': zoom > 1, 'cursor-grabbing': panning }" @pointerdown="panStart" @wheel="onWheel">
          <svg ref="svgEl" :viewBox="`0 0 ${W} ${H}`" class="booth-map__svg h-auto w-full select-none" :style="svgStyle" role="img" :aria-label="$t('booth.mapAria')">
            <!-- hall -->
            <rect x="0" y="0" :width="W" :height="H" rx="16" fill="#fbfafe" stroke="#e4def2" />
            <!-- shaded block zones, behind the booths -->
            <rect v-for="(z, i) in zones" :key="'zone' + i" :x="z.x" :y="gridY - 7" :width="z.w" :height="gridH + 14" rx="12" :fill="z.fill" />
            <!-- fixtures -->
            <g font-family="Roboto, Helvetica, Arial, sans-serif" font-size="9" text-anchor="middle">
              <rect :x="pad" :y="pad" :width="topW" :height="topH" rx="9" fill="#ede9fe" stroke="#d6ccf5" />
              <text :x="pad + topW / 2" :y="pad + topH / 2 + 3" font-size="8.5" font-weight="700" letter-spacing="0.6" fill="#6d28d9" class="booth-fixture-cap">{{ $t('booth.entrance') }}</text>
              <rect :x="pad" :y="pad + topH + 6" :width="sideW" :height="leftFeatureH" rx="9" fill="#f1edfb" stroke="#ddd6fe" />
              <text :x="pad + sideW / 2" :y="pad + topH + 6 + leftFeatureH / 2 + 3" fill="#6b5b9a" font-weight="500">{{ $t('booth.featureArea') }}</text>
              <rect :x="pad" :y="H - pad - stageH" :width="sideW" :height="stageH" rx="9" fill="#2e1065" stroke="#4c1d95" />
              <text :x="pad + sideW / 2" :y="H - pad - stageH / 2 + 3" fill="#f4c977" font-weight="800" letter-spacing="0.8" class="booth-fixture-cap">{{ $t('booth.stage') }}</text>
              <rect :x="W - pad - sideW" :y="pad + topH + 6" :width="sideW" :height="aidH" rx="9" fill="#fff1f2" stroke="#fbcfd5" />
              <text :x="W - pad - sideW / 2" :y="pad + topH + 6 + aidH / 2 + 3" fill="#be123c" font-weight="700">{{ $t('booth.firstAid') }}</text>
              <rect :x="W - pad - sideW" :y="H - pad - stageH" :width="sideW" :height="stageH" rx="9" fill="#fff7ed" stroke="#fbd9a8" />
              <text :x="W - pad - sideW / 2" :y="H - pad - stageH / 2 + 3" fill="#94631c" font-weight="600">{{ $t('booth.cafeteria') }}</text>
              <text :x="W / 2" :y="H - 4" font-size="8" fill="#8b7fb0">{{ $t('booth.vipEntrance') }}</text>
              <template v-for="b in blockLabels" :key="b.label">
                <rect :x="b.x - 10" :y="gridY + gridH + 3" width="20" height="14" rx="7" fill="#ede9fe" stroke="#d6ccf5" />
                <text :x="b.x" :y="gridY + gridH + 13" font-size="9.5" font-weight="800" fill="#6d28d9">{{ b.label }}</text>
              </template>
            </g>
            <!-- booths -->
            <defs>
              <pattern id="booth-ineligible" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="6" height="6" fill="#f3f4f6" />
                <line x1="0" y1="0" x2="0" y2="6" stroke="#d1d5db" stroke-width="2" />
              </pattern>
            </defs>
            <g v-for="b in placed" :key="b.code" :data-code="b.code" :class="['booth', b.status.toLowerCase(), { selected: isSelected(b.code), pickable: canPick(b), ineligible: !eligible(b), named: readonly && !!b.exhibitorName, highlighted: highlighted(b) }]" :tabindex="canPick(b) || (readonly && b.exhibitorName) ? 0 : -1" role="button" :aria-pressed="isSelected(b.code)" :aria-disabled="selectable && !canPick(b)" :aria-label="`${b.code} ${$t('booth.status.' + b.status)}${b.exhibitorName ? ' · ' + b.exhibitorName : eligible(b) ? '' : ' · ' + $t('booth.notForPackage')}`" @click="toggle(b)" @keydown.enter.prevent="toggle(b)" @keydown.space.prevent="toggle(b)" @pointermove="onHover(b, $event)" @pointerleave="offHover(b)">
              <!-- Native tooltip, except on exhibitor booths that already show the floating hover
                   card — otherwise both appear at once. The group's aria-label keeps the info for
                   screen readers. -->
              <title v-if="!(withList && b.exhibitorName)">{{ b.code }} · {{ $t('booth.type.' + b.boothType) }} · {{ $t('booth.status.' + b.status) }}{{ price(b) ? ' · ' + price(b).toLocaleString() + ' ETB' : '' }}{{ b.exhibitorName ? ' · ' + b.exhibitorName : '' }}{{ selectable && !eligible(b) ? ' · ' + $t('booth.notForPackage') : selectable && overBudget(b) ? ' · ' + $t('booth.overBudget') : '' }}</title>
              <rect :x="b.x" :y="b.y" :width="b.w" :height="b.h" rx="4.5" :fill="fill(b)" :stroke="stroke(b)" :stroke-width="strokeWidth(b)" />
              <!-- A confirmed exhibitor's logo chip, so an occupied booth shows the company at a glance. -->
              <template v-if="readonly && b.exhibitorName">
                <rect :x="b.x + 1.5" :y="b.y + 1.5" width="11" height="11" rx="2.5" fill="#ffffff" stroke="#ddd6fe" stroke-width="0.6" />
                <image v-if="b.exhibitorLogoUrl" :href="b.exhibitorLogoUrl" :x="b.x + 2.5" :y="b.y + 2.5" width="9" height="9" preserveAspectRatio="xMidYMid meet" />
                <text v-else :x="b.x + 7" :y="b.y + 9.6" font-size="7" font-weight="800" text-anchor="middle" fill="#6d28d9">{{ b.exhibitorName.slice(0, 1) }}</text>
              </template>
              <text :x="b.x + b.w / 2" :y="b.y + b.h - 4" font-size="7" font-family="Roboto, Helvetica, Arial, sans-serif" font-weight="600" text-anchor="middle" :fill="textFill(b)">{{ b.code }}</text>
            </g>
          </svg>
          <!-- Desktop hover: a floating card, so a visitor sees the company without clicking. -->
          <div v-if="hover" class="booth-hover pointer-events-none absolute z-10 flex items-center gap-2 rounded-xl border border-violet-200 bg-white p-2 shadow-lg" :style="{ left: hover.x + 'px', top: hover.y + 'px' }" data-testid="booth-hover">
            <span class="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white ring-1 ring-gray-200">
              <img v-if="hover.logoUrl" :src="hover.logoUrl" alt="" class="h-full w-full object-contain" />
              <span v-else class="text-xs font-bold text-primary-700">{{ hover.name.slice(0, 1) }}</span>
            </span>
            <span class="min-w-0">
              <span class="block text-[10px] font-semibold uppercase tracking-wide text-primary-700">{{ hover.code }}</span>
              <span class="block max-w-[11rem] truncate text-sm font-bold text-gray-900">{{ hover.name }}</span>
            </span>
          </div>
        </div>

        <div class="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-gray-600">
          <span v-if="readonly && hasExhibitors" class="inline-flex items-center gap-1"><i class="inline-block h-3 w-3 rounded-sm border border-violet-300 bg-violet-200"></i>{{ $t('booth.exhibitorLegend') }}</span>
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
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { MagnifyingGlassIcon, XMarkIcon } from '@heroicons/vue/24/outline'
import { companyPath } from '@/shared/publicPaths'

const props = defineProps({
  /** [{ code, block, col, row, boothType, status, exhibitorName?, exhibitorSlug?, exhibitorLogoUrl? }] */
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
const emit = defineEmits(['update:selected', 'pick'])

// A visitor's read-only plan (not the reservation picker, not admin): booths that a confirmed
// exhibitor holds carry a name, so the plan can be searched and a company found on it.
const readonly = computed(() => !props.selectable && !props.adminPick)
const hasExhibitors = computed(() => props.booths.some((b) => b.exhibitorName))
const withList = computed(() => readonly.value && hasExhibitors.value)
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

/** One row per company (a company can hold several booths), for the "who is here" list. */
const exhibitorList = computed(() => {
  const by = new Map()
  for (const b of props.booths) {
    if (!b.exhibitorName) continue
    const key = b.exhibitorSlug || b.exhibitorName
    if (!by.has(key)) by.set(key, { key, name: b.exhibitorName, slug: b.exhibitorSlug, logoUrl: b.exhibitorLogoUrl, codes: [] })
    by.get(key).codes.push(b.code)
  }
  const out = [...by.values()]
  out.forEach((e) => {
    e.codes.sort()
    e.firstCode = e.codes[0]
  })
  return out.sort((a, b) => a.name.localeCompare(b.name))
})
const shownExhibitors = computed(() => (query.value ? exhibitorList.value.filter((e) => e.name.toLowerCase().includes(query.value)) : exhibitorList.value))

/** Open a company's card and bring its booth into view. */
function focusBooth(code) {
  focusedCode.value = code
  requestAnimationFrame(() => {
    svgEl.value?.querySelector(`[data-code="${code}"]`)?.scrollIntoView?.({ behavior: 'smooth', inline: 'center', block: 'nearest' })
  })
}
/** The read-only plan's own click: open (or close) the exhibitor card for a taken booth. */
function reveal(b) {
  if (!b.exhibitorName) {
    focusedCode.value = ''
    return
  }
  focusedCode.value = focusedCode.value === b.code ? '' : b.code
}
// A search jumps straight to the first company it finds, so its card opens without a second click.
watch(query, (q) => {
  if (!q) return
  const first = props.booths.find((b) => matchCodes.value.has(b.code))
  focusedCode.value = first ? first.code : ''
})

// Zoom and pan. Zoom scales the plan; panning drags it inside its scroll box once zoomed in.
const zoom = ref(1)
const svgStyle = computed(() => (zoom.value > 1 ? { width: `${zoom.value * 100}%`, minWidth: `${600 * zoom.value}px` } : {}))
function setZoom(z) {
  zoom.value = Math.min(4, Math.max(1, Math.round(z * 2) / 2))
}
const scrollEl = ref(null)
const svgEl = ref(null)
const panning = ref(false)
let panFrom = null
function panStart(e) {
  if (zoom.value <= 1 || (e.pointerType === 'mouse' && e.button !== 0)) return
  panFrom = { x: e.clientX, y: e.clientY, left: scrollEl.value.scrollLeft, top: scrollEl.value.scrollTop }
  panning.value = true
  window.addEventListener('pointermove', panMove)
  window.addEventListener('pointerup', panEnd)
}
function panMove(e) {
  if (!panFrom) return
  scrollEl.value.scrollLeft = panFrom.left - (e.clientX - panFrom.x)
  scrollEl.value.scrollTop = panFrom.top - (e.clientY - panFrom.y)
}
function panEnd() {
  panFrom = null
  panning.value = false
  window.removeEventListener('pointermove', panMove)
  window.removeEventListener('pointerup', panEnd)
}
function onWheel(e) {
  // A trackpad pinch arrives as ctrl+wheel; let a plain wheel scroll the box.
  if (!e.ctrlKey) return
  e.preventDefault()
  setZoom(zoom.value + (e.deltaY < 0 ? 0.5 : -0.5))
}
onBeforeUnmount(panEnd)

// Desktop hover card: the company under the pointer, placed beside it inside the scroll box.
const hover = ref(null)
function onHover(b, e) {
  if (!withList.value || !b.exhibitorName || e.pointerType !== 'mouse' || panning.value) return
  const box = scrollEl.value?.getBoundingClientRect()
  if (!box) return
  const x = e.clientX - box.left + scrollEl.value.scrollLeft + 14
  const y = e.clientY - box.top + scrollEl.value.scrollTop + 14
  hover.value = { code: b.code, name: b.exhibitorName, logoUrl: b.exhibitorLogoUrl, x: Math.min(x, scrollEl.value.scrollWidth - 180), y }
}
function offHover(b) {
  if (!hover.value || hover.value.code === b.code) hover.value = null
}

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

// Soft shaded zones behind each block, so the grid reads as organised halls A–D.
const zones = computed(() => {
  const x = colX.value
  return [
    { x: x[1] - 5, w: x[2] + cell - x[1] + 10, fill: '#f3f0fe' },
    { x: x[3] - 5, w: x[5] + cell - x[3] + 10, fill: '#fcfbfe' },
    { x: x[6] - 5, w: x[8] + cell - x[6] + 10, fill: '#f3f0fe' },
    { x: x[9] - 5, w: x[10] + cell - x[9] + 10, fill: '#fcfbfe' }
  ]
})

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
  // On the visitor's plan a confirmed exhibitor reads as the brand violet, not a plain "sold" grey.
  if (readonly.value && b.exhibitorName) return '#ede9fe'
  if (props.selectable && !eligible(b) && b.status === 'AVAILABLE') return 'url(#booth-ineligible)'
  if (b.status === 'SOLD') return '#9ca3af'
  if (b.status === 'HELD' && !isOwn(b)) return '#fcd34d'
  if (b.status === 'BLOCKED') return '#e5e7eb'
  return typeStyle(b).fill
}
function stroke(b) {
  if (isSelected(b.code)) return '#4c1d95'
  if (readonly.value && b.exhibitorName) return '#8b5cf6'
  return typeStyle(b).stroke
}
function strokeWidth(b) {
  if (isSelected(b.code)) return 2
  if (readonly.value && b.exhibitorName) return 1.2
  return b.boothType === 'STANDARD' ? 1 : 1.5
}
function textFill(b) {
  if (isSelected(b.code)) return '#ffffff'
  if (readonly.value && b.exhibitorName) return '#4c1d95'
  if (b.status === 'SOLD') return '#ffffff'
  if (props.selectable && !eligible(b)) return '#9ca3af'
  return '#2e1065'
}
</script>

<style scoped>
/* Phones: keep the codes legible and let the plan scroll sideways instead of shrinking. */
.booth-map { width: 100%; }
.booth-map__scroll { position: relative; overflow: auto; -webkit-overflow-scrolling: touch; max-width: 100%; max-height: 70vh; }
.booth-map__svg { min-width: 600px; }
@media (min-width: 640px) { .booth-map__svg { min-width: 0; } }
.booth-aside__list { max-height: 60vh; overflow-y: auto; }
.booth.pickable { cursor: pointer; }
.booth.pickable:hover rect { filter: brightness(0.95); }
.booth:not(.pickable):not(.named) { cursor: default; }
.booth.named { cursor: pointer; }
.booth.named:hover rect { filter: brightness(0.92); }
.booth:focus { outline: none; }
.booth:focus rect { stroke: #4c1d95; stroke-width: 2; }
/* Occupied (exhibitor) and selected booths lift off the floor with a soft violet shadow. */
.booth.named { filter: drop-shadow(0 1px 1.5px rgba(109, 40, 217, 0.18)); }
.booth.selected { filter: drop-shadow(0 1px 2px rgba(109, 40, 217, 0.3)); }
/* A searched or opened exhibitor booth: a violet ring so the company stands out on the plan. */
.booth.highlighted rect { stroke: #6d28d9; stroke-width: 2.5; }
.booth.highlighted { filter: drop-shadow(0 0 2px rgba(109, 40, 217, 0.6)); }
/* Match the app's uppercase fixture captions without changing the translated string. */
.booth-fixture-cap { text-transform: uppercase; }
</style>
