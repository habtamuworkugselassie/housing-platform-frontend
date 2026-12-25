<template>
  <div :class="['overflow-hidden rounded-lg border', t.frame]" data-testid="data-table">
    <!-- Search, the filters of the columns that have one, and the screen's own buttons. -->
    <div v-if="showToolbar" :class="['flex flex-wrap items-center gap-2 border-b px-3 py-2.5', t.line]" data-testid="table-toolbar">
      <input
        v-if="searchable"
        v-model.trim="search"
        type="search"
        :placeholder="tr('Search')"
        :aria-label="tr('Search')"
        :class="['w-full min-w-0 rounded-lg border px-3 py-1.5 text-sm sm:w-auto sm:flex-1 sm:max-w-xs', t.input]"
        data-testid="table-search"
      />
      <label v-for="c in filterColumns" :key="c.key" class="flex min-w-0 items-center gap-1.5 text-xs" :class="t.subtle">
        <span class="shrink-0">{{ c.label }}</span>
        <select
          v-if="c.filter === 'select'"
          :value="filters[c.key] ?? ''"
          :class="['min-w-0 rounded-lg border px-2 py-1.5 text-sm', t.input]"
          :data-testid="`table-filter-${c.key}`"
          @change="setFilter(c.key, $event.target.value)"
        >
          <option value="">{{ tr('All') }}</option>
          <option v-for="o in optionsOf(c)" :key="o.value" :value="o.value">{{ o.label }}</option>
        </select>
        <input
          v-else
          :value="filters[c.key] ?? ''"
          type="search"
          :class="['w-28 min-w-0 rounded-lg border px-2 py-1.5 text-sm', t.input]"
          :data-testid="`table-filter-${c.key}`"
          @input="setFilter(c.key, $event.target.value.trim())"
        />
      </label>
      <button
        v-if="moreFilters.length"
        type="button"
        :class="['rounded-lg border px-2.5 py-1.5 text-xs font-semibold', activeCount ? t.pageOn : t.button]"
        :aria-expanded="filtersOpen ? 'true' : 'false'"
        data-testid="table-filters"
        @click="filtersOpen = !filtersOpen"
      >
        {{ tr('Filters') }}<span v-if="activeCount" data-testid="table-filters-count"> ({{ activeCount }})</span>
      </button>
      <button v-if="filtering" type="button" :class="['rounded-lg px-2 py-1.5 text-xs font-semibold', t.link]" data-testid="table-clear" @click="clear">{{ tr('Clear') }}</button>
      <div class="flex min-w-0 flex-wrap items-center gap-2 sm:ml-auto">
        <slot name="toolbar" />
        <!-- Copy, CSV, Excel and Print: what the reader sees, taken out of the page. -->
        <button
          v-if="exportable"
          type="button"
          :class="['rounded-lg border px-2.5 py-1.5 text-xs font-semibold disabled:opacity-40', t.button]"
          :aria-expanded="exporting ? 'true' : 'false'"
          :disabled="!worked.length"
          data-testid="table-export"
          @click="exporting = !exporting"
        >
          <span v-if="copied">{{ tr('Copied') }}</span><span v-else>{{ tr('Export') }}</span>
        </button>
        <button
          v-if="choosable"
          type="button"
          :class="['rounded-lg border px-2.5 py-1.5 text-xs font-semibold', t.button]"
          :aria-expanded="choosing ? 'true' : 'false'"
          data-testid="table-columns"
          @click="choosing = !choosing"
        >
          {{ tr('Columns') }}
        </button>
      </div>
    </div>
    <!-- The ways out, in a strip like the other two panels: nothing floats, so nothing is cut off on a phone. -->
    <div v-if="exporting" :class="['flex flex-wrap items-center gap-2 border-b px-3 py-2.5 text-xs', t.line, t.expanded]" role="group" :aria-label="tr('Export')" data-testid="table-export-menu">
      <button v-for="way in exportWays" :key="way.key" type="button" :class="['rounded-lg border px-3 py-1.5 font-semibold', t.button]" :data-testid="`table-export-${way.key}`" @click="exportAs(way.key)">{{ way.label }}</button>
      <span :class="t.subtle">{{ exportNote }}</span>
    </div>
    <!-- A filter for every column, of the kind its values call for: a choice, words, a range of
         numbers, a range of dates. They narrow together, with the search. -->
    <div v-if="filtersOpen && moreFilters.length" :class="['border-b px-3 py-3', t.line, t.expanded]" data-testid="table-filters-panel">
      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div v-for="c in moreFilters" :key="c.key" class="min-w-0 text-xs" :class="t.subtle">
          <label :for="`${uid}-f-${c.key}`" class="mb-1 block font-semibold">{{ c.label }}</label>
          <select
            v-if="kindOf(c) === 'select'"
            :id="`${uid}-f-${c.key}`"
            :value="filters[c.key] ?? ''"
            :class="['w-full rounded-lg border px-2 py-1.5 text-sm', t.input]"
            :data-testid="`table-filter-${c.key}`"
            @change="setFilter(c.key, $event.target.value)"
          >
            <option value="">{{ tr('All') }}</option>
            <option v-for="o in optionsOf(c)" :key="o.value" :value="o.value">{{ o.label }}</option>
          </select>
          <div v-else-if="kindOf(c) === 'number' || kindOf(c) === 'date'" class="flex items-center gap-1.5">
            <input
              :id="`${uid}-f-${c.key}`"
              :type="kindOf(c)"
              :value="filters[c.key]?.from ?? ''"
              :placeholder="tr('From')"
              :aria-label="tr('From')"
              :class="['w-full min-w-0 rounded-lg border px-2 py-1.5 text-sm', t.input]"
              :data-testid="`table-filter-${c.key}-from`"
              @input="setRange(c.key, 'from', $event.target.value)"
            />
            <span aria-hidden="true">–</span>
            <input
              :type="kindOf(c)"
              :value="filters[c.key]?.to ?? ''"
              :placeholder="tr('To')"
              :aria-label="tr('To')"
              :class="['w-full min-w-0 rounded-lg border px-2 py-1.5 text-sm', t.input]"
              :data-testid="`table-filter-${c.key}-to`"
              @input="setRange(c.key, 'to', $event.target.value)"
            />
          </div>
          <input
            v-else
            :id="`${uid}-f-${c.key}`"
            :value="filters[c.key] ?? ''"
            type="search"
            :placeholder="tr('Contains')"
            :class="['w-full rounded-lg border px-2 py-1.5 text-sm', t.input]"
            :data-testid="`table-filter-${c.key}`"
            @input="setFilter(c.key, $event.target.value.trim())"
          />
        </div>
      </div>
      <div class="mt-3 flex items-center gap-3 text-xs">
        <button v-if="activeCount" type="button" :class="['font-semibold', t.link]" data-testid="table-filters-clear" @click="clearFilters">{{ tr('Clear filters') }}</button>
        <button type="button" :class="['font-semibold', t.link]" @click="filtersOpen = false">{{ tr('Done') }}</button>
      </div>
    </div>
    <!-- Which columns show, and in what order. Kept on this device for this table. -->
    <div v-if="choosing" :class="['border-b px-3 py-3', t.line, t.expanded]" data-testid="table-columns-panel">
      <p v-if="fieldColumns.length" class="mb-2 text-xs" :class="t.subtle">{{ tr('Tick a field to add it as a column. Every field of the record is listed.') }}</p>
      <ul class="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
        <li v-for="(c, i) in arranged" :key="c.key" :class="['flex items-center gap-2 rounded-lg border px-2 py-1.5 text-sm', t.line, t.cell]">
          <label class="flex min-w-0 flex-1 items-center gap-2">
            <input type="checkbox" :checked="!isHidden(c)" :disabled="!isHidden(c) && shownChoosable.length <= 1" :data-testid="`table-column-show-${c.key}`" @change="toggleColumn(c.key)" />
            <span class="truncate">{{ c.label }}</span>
          </label>
          <button type="button" :disabled="i === 0" :class="['rounded border px-1.5 text-xs disabled:opacity-30', t.button]" :aria-label="tr('Move earlier')" :data-testid="`table-column-up-${c.key}`" @click="moveColumn(c.key, -1)">▲</button>
          <button type="button" :disabled="i === arranged.length - 1" :class="['rounded border px-1.5 text-xs disabled:opacity-30', t.button]" :aria-label="tr('Move later')" :data-testid="`table-column-down-${c.key}`" @click="moveColumn(c.key, 1)">▼</button>
        </li>
      </ul>
      <div class="mt-2 flex items-center gap-3 text-xs">
        <button type="button" :class="['font-semibold', t.link]" data-testid="table-columns-reset" @click="resetColumns">{{ tr('Show all in the usual order') }}</button>
        <button type="button" :class="['font-semibold', t.link]" @click="choosing = false">{{ tr('Done') }}</button>
      </div>
    </div>

    <p v-if="error" class="px-4 py-3 text-sm text-red-500" role="alert" data-testid="table-error">{{ error }}</p>
    <div v-if="loading" class="py-12 text-center" data-testid="table-loading"><div :class="['inline-block h-8 w-8 animate-spin rounded-full border-b-2', t.spinner]" /></div>
    <div v-else-if="!shown.length" :class="['px-6 py-12 text-center text-sm', t.subtle]" data-testid="table-empty">
      <span v-if="filtering && rows.length">{{ tr('No rows match.') }}</span><span v-else>{{ emptyText }}</span>
    </div>
    <div v-else class="overflow-x-auto">
      <table :class="['w-full divide-y rtable', t.divide, tone === 'admin' ? '' : 'rtable-plain']" :style="minWidth ? { minWidth } : undefined">
        <thead :class="t.head">
          <tr>
            <th v-if="selectable" scope="col" class="w-8 px-3 py-3">
              <input type="checkbox" :checked="allSelected" :aria-label="tr('Select all')" data-testid="select-all" @change="toggleAll" />
            </th>
            <th v-if="numbered" scope="col" :class="['w-10 px-3 py-3 text-right text-xs font-semibold', t.subtle]" data-testid="table-number-head">#</th>
            <th
              v-for="c in shownColumns"
              :key="c.key"
              scope="col"
              :aria-sort="sortKey === c.key ? (sortDir === 'asc' ? 'ascending' : 'descending') : undefined"
              :class="['px-3 py-3 text-xs font-semibold uppercase tracking-wider', t.subtle, c.align === 'right' || c.key === 'actions' ? 'text-right' : 'text-left', c.key === 'actions' ? 'dt-actions-cell dt-actions-head' : '']"
              :data-tone="c.key === 'actions' ? (tone === 'admin' ? 'admin' : 'plain') : undefined"
              :style="c.width ? { width: c.width } : undefined"
            >
              <button
                v-if="sortable(c)"
                type="button"
                :class="['inline-flex items-center gap-1 uppercase tracking-wider', sortKey === c.key ? t.strong : '']"
                :data-testid="`table-sort-${c.key}`"
                @click="sortBy(c)"
              >
                <span>{{ c.label }}</span>
                <span aria-hidden="true" class="text-[10px] leading-none">{{ sortKey === c.key ? (sortDir === 'asc' ? '▲' : '▼') : '↕' }}</span>
              </button>
              <!-- The column of buttons is called Actions in every table. -->
              <span v-else>{{ c.key === 'actions' ? tr('Actions') : c.label }}</span>
            </th>
            <th v-if="$slots.expanded" scope="col" class="w-10 px-2 py-3"><span class="sr-only">{{ tr('Details') }}</span></th>
          </tr>
        </thead>
        <tbody :class="['divide-y', t.divide]">
          <template v-for="(row, index) in shown" :key="rowKey(row)">
            <tr
              :class="['align-top transition-colors', t.rowHover, isOpen(row) ? t.rowOpen : '', clickable ? 'cursor-pointer' : '', rowClass ? rowClass(row) : '']"
              :data-testid="rowTestId ? rowTestId(row) : undefined"
              @click="onRowClick(row, $event)"
            >
              <td v-if="selectable" class="px-3 py-3">
                <input type="checkbox" :checked="selected.has(rowKey(row))" :aria-label="tr('Select row')" @change="toggleSelect(row)" />
              </td>
              <td v-if="numbered" :class="['rtable-number px-3 py-3 text-right text-xs tabular-nums', t.subtle]" data-testid="table-number">{{ numberOf(index) }}</td>
              <td
                v-for="c in shownColumns"
                :key="c.key"
                :data-label="c.key === 'actions' ? tr('Actions') : c.label"
                :class="['px-3 py-3 text-sm', t.cell, c.align === 'right' || c.key === 'actions' ? 'text-right' : '', c.nowrap ? 'whitespace-nowrap' : '', c.key === 'actions' ? 'dt-actions-cell' : '']"
                :data-tone="c.key === 'actions' ? (tone === 'admin' ? 'admin' : 'plain') : undefined"
              >
                <!-- The buttons of a row have one format in every table (`.dt-actions` in style.css):
                     the screen says what they do, the table says how they look. -->
                <div v-if="c.key === 'actions'" class="dt-actions" :data-tone="tone === 'admin' ? 'admin' : 'plain'" data-testid="table-actions">
                  <slot :name="`cell-${c.key}`" :row="row" :value="valueOf(c, row)" />
                </div>
                <slot v-else :name="`cell-${c.key}`" :row="row" :value="valueOf(c, row)">{{ shownValue(c, row) }}</slot>
              </td>
              <td v-if="$slots.expanded" class="px-2 py-3 text-right">
                <button
                  type="button"
                  :class="['rounded-md border px-2 py-1 text-xs font-semibold', t.button]"
                  :aria-expanded="isOpen(row) ? 'true' : 'false'"
                  :data-testid="`toggle-${rowKey(row)}`"
                  @click.stop="toggle(row)"
                >
                  <span v-if="isOpen(row)">{{ tr('Hide') }}</span><span v-else>{{ tr('Details') }}</span>
                </button>
              </td>
            </tr>
            <tr v-if="$slots.expanded && isOpen(row)" :class="t.expanded" :data-testid="`expanded-${rowKey(row)}`">
              <td :colspan="shownColumns.length + 1 + (selectable ? 1 : 0) + (numbered ? 1 : 0)" class="px-4 py-4"><slot name="expanded" :row="row" /></td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>

    <!-- Always there under rows: how many, and the way to the other pages. -->
    <div v-if="showFooter" :class="['flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-xs', t.line, t.subtle]" data-testid="table-footer">
      <span data-testid="table-count">
        {{ countText }}
      </span>
      <div v-if="showPager" class="ml-auto flex flex-wrap items-center gap-3" data-testid="table-pager">
        <label v-if="!legacyPaging" class="flex items-center gap-1.5">
          <span>{{ tr('Rows per page') }}</span>
          <select :value="size" :class="['rounded-md border px-1.5 py-1 text-xs', t.input]" data-testid="table-page-size" @change="setSize(Number($event.target.value))">
            <option v-for="n in pageSizes" :key="n" :value="n">{{ n }}</option>
          </select>
        </label>
        <nav class="flex items-center gap-1" :aria-label="tr('Pages')">
          <button type="button" :disabled="currentPage === 0" :class="['hidden rounded-md px-1.5 py-1 font-semibold disabled:opacity-40 sm:inline', t.link]" data-testid="table-first" @click="goTo(0)">« {{ tr('First') }}</button>
          <button type="button" :disabled="currentPage === 0" :class="['rounded-md px-1.5 py-1 font-semibold disabled:opacity-40', t.link]" data-testid="table-prev" @click="goTo(currentPage - 1)">‹ {{ tr('Previous') }}</button>
          <template v-for="(n, i) in pageNumbers" :key="`${n}-${i}`">
            <span v-if="n === null" class="hidden px-1 sm:inline" aria-hidden="true">…</span>
            <button
              v-else
              type="button"
              :aria-current="n === currentPage ? 'page' : undefined"
              :class="['hidden min-w-[1.75rem] rounded-md border px-1.5 py-1 font-semibold tabular-nums sm:inline', n === currentPage ? t.pageOn : t.button]"
              :data-testid="`table-page-${n + 1}`"
              @click="goTo(n)"
            >
              {{ n + 1 }}
            </button>
          </template>
          <span class="px-1 tabular-nums sm:hidden" data-testid="table-page">{{ currentPage + 1 }} / {{ Math.max(1, pages) }}</span>
          <button type="button" :disabled="currentPage >= pages - 1" :class="['rounded-md px-1.5 py-1 font-semibold disabled:opacity-40', t.link]" data-testid="table-next" @click="goTo(currentPage + 1)">{{ tr('Next') }} ›</button>
          <button type="button" :disabled="currentPage >= pages - 1" :class="['hidden rounded-md px-1.5 py-1 font-semibold disabled:opacity-40 sm:inline', t.link]" data-testid="table-last" @click="goTo(pages - 1)">{{ tr('Last') }} »</button>
        </nav>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, useSlots, watch } from 'vue'
import { tr, trf } from '@/i18n/autoText'
import { copyText, download, exportName, printSheet, sheetOf, toCsv, toText, toXlsx } from '@/shared/utils/tableExport'

/**
 * The one table of the admin portal and the workspace. Every list of records uses it, so they all
 * search, filter, sort and page the same way, and stack into cards on a phone (`.rtable`).
 *
 * What every table has, as a reader expects of a data table (the owner's reference is the jQuery
 * DataTables of am-central, `dom: 'Bfrtip'`): a row number, search, sort on every column, Export
 * (Copy, CSV, Excel, Print), "Showing 1 to 25 of 60 entries", rows per page, and numbered pages
 * with First and Last.
 *
 * Columns: { key, label, align, width, nowrap,
 *            sortable (default true; false for a column of buttons),
 *            value(row)  what the column holds when it is not row[key]: used to show, search, sort and filter,
 *            filter: 'select' | 'text' | 'number' | 'date' puts the column's filter in the toolbar, always at hand;
 *              options: [{ value, label }] (a select without options offers the values the rows hold).
 *              Every other column has a filter under the Filters button without the screen asking:
 *              the table reads the rows and gives a choice, a range of numbers, a range of dates
 *              or words. `filter: false` leaves a column out,
 *            searchable (default true),
 *            choosable (default true; false keeps the column always shown, where it is),
 *            exportValue(row)  what the column gives a file when that is not its value (a printed amount, a status in words),
 *            export: false     leaves the column out of a file (a picture, a row of buttons) }.
 * Under Columns the reader also finds every other field the server sent with the rows (one level
 * into a record inside the record), switched off until ticked: no screen lists them.
 * The reader can hide columns and reorder them with the Columns button; the column of buttons
 * (`actions`) always stays. Turn that off for a tiny fixed table with `:column-chooser="false"`.
 * A cell is drawn by the slot `cell-<key>` when the screen gives one, else as text.
 * The last column is `actions`: the screen puts its buttons and links in `cell-actions` and the
 * table gives them all one format (size, shape, order in a row, right-aligned). A button that
 * removes or refuses is red when its class names red or danger (`btn-danger`, `text-red-600`); the
 * main one is filled when its class names a filled colour (`btn-primary`, `bg-...`).
 *
 * Where the work is done:
 *  - by default in the browser, on the rows it was given: right for a list that is loaded whole;
 *  - with `server`, by the server: the table shows the rows as they come and emits `query`
 *    ({ page, size, sort, dir, search, filters }) whenever the reader changes something, and the
 *    screen loads that page. `total` (and `totalPages`) say how much there is.
 *  - a screen that only pages on the server (the older ones) passes `totalPages` and listens to
 *    `page`; searching, filtering and sorting then work on the page that is loaded.
 */
const props = defineProps({
  columns: { type: Array, required: true },
  rows: { type: Array, default: () => [] },
  loading: Boolean,
  error: { type: String, default: '' },
  emptyText: { type: String, default: '—' },
  rowId: { type: Function, default: (r) => r.id },
  rowTestId: { type: Function, default: null },
  minWidth: { type: String, default: '' },
  /** 'admin' for the admin portal's dark surface, 'plain' for the workspace. */
  tone: { type: String, default: 'admin' },
  searchable: { type: Boolean, default: true },
  server: Boolean,
  /**
   * With `server`: what the server can filter and sort the list by, as it said itself
   * (`pageOf(...).fields`: a field's kind, or its choices). Every column that is such a field gets
   * its filter and its sort; a column the screen composed has neither. `serverKey` on a column
   * names the field when the column's key is not it.
   */
  serverFields: { type: Object, default: null },
  /**
   * Filters that are not a column of the table (a role, a project, a date the list is read by):
   * `[{ key, label, filter: 'select' | 'text' | 'number' | 'date', options, test }]`. They sit under
   * Filters with the others, so a screen writes no filter box of its own. With `server` the value
   * is asked under `key`; otherwise `test(row, wanted)` decides, or the row's own `key`. `value`
   * is what it starts at; `@filters` tells the screen every change, for a list it reads by one.
   */
  extraFilters: { type: Array, default: () => [] },
  page: { type: Number, default: 0 },
  totalPages: { type: Number, default: 0 },
  total: { type: Number, default: null },
  pageSize: { type: Number, default: 25 },
  pageSizes: { type: Array, default: () => [10, 25, 50, 100] },
  /** The column and direction the rows start sorted by: { key, dir: 'asc' | 'desc' }. */
  initialSort: { type: Object, default: null },
  /** Row checkboxes; `selected` is a Set of row keys, updated through update:selected. */
  selectable: Boolean,
  selected: { type: Set, default: () => new Set() },
  /** Extra classes for a row, e.g. to tint a secondary kind of row. */
  rowClass: { type: Function, default: null },
  /** The reader may hide columns and change their order (the Columns button); the choice is kept on the device. */
  columnChooser: { type: Boolean, default: true },
  /** Offer every other field the rows carry as a column the reader can add (off for a table whose rows are not records). */
  allFields: { type: Boolean, default: true },
  /** Names the table for that choice when one page has several tables with the same columns. */
  storageKey: { type: String, default: '' },
  /** A click on a row (outside its buttons and links) emits `row-click`: it opens the record. */
  clickable: Boolean,
  /** The first column counts the rows (1, 2, 3...), across pages. */
  numbered: { type: Boolean, default: true },
  /** The Export button: copy, CSV, Excel and print. */
  exportable: { type: Boolean, default: true },
  /** What a file taken from the table is called; the page's heading when not given. */
  title: { type: String, default: '' }
})
const emit = defineEmits(['page', 'query', 'row-click', 'update:selected', 'filters'])
const slots = useSlots()

const TONES = {
  admin: {
    frame: 'border-admin-line/10 bg-admin-surface',
    line: 'border-admin-line/10',
    divide: 'divide-admin-line/10',
    head: 'bg-admin-raised',
    subtle: 'text-admin-subtle',
    strong: 'text-admin-fg',
    cell: 'text-admin-muted',
    input: 'border-admin-line/20 bg-admin-sunken/40 text-admin-fg',
    button: 'border-admin-line/20 text-admin-muted hover:bg-admin-sunken/60',
    pageOn: 'border-admin-fg bg-admin-fg text-admin-bg',
    // The text colour of the theme, not the nav colour: that one is dark violet and cannot be read
    // on the dark theme.
    link: 'text-admin-fg hover:underline',
    rowHover: 'hover:bg-admin-nav/5',
    rowOpen: 'bg-admin-nav/5',
    expanded: 'bg-admin-sunken/40',
    spinner: 'border-admin-line/15'
  },
  plain: {
    frame: 'border-gray-200 bg-white',
    line: 'border-gray-200',
    divide: 'divide-gray-200',
    head: 'bg-gray-50',
    subtle: 'text-gray-500',
    strong: 'text-gray-900',
    cell: 'text-gray-700',
    input: 'border-gray-300 bg-white text-gray-900',
    button: 'border-gray-300 text-gray-700 hover:bg-gray-50',
    pageOn: 'border-primary-600 bg-primary-600 text-white',
    link: 'text-primary-700',
    rowHover: 'hover:bg-primary-50/40',
    rowOpen: 'bg-primary-50/40',
    expanded: 'bg-gray-50',
    spinner: 'border-primary-600'
  }
}
const t = computed(() => TONES[props.tone] || TONES.admin)

/** The older screens page on the server and do the rest here. */
const legacyPaging = computed(() => !props.server && props.totalPages > 0)

// ---- what the reader asked for ----
const search = ref('')
// A screen's own filter may start set (`value` on an entry of `extraFilters`).
const startFilters = () => Object.fromEntries(props.extraFilters.filter((f) => f.value !== undefined && f.value !== '').map((f) => [f.key, f.value]))
const filters = ref(startFilters())
// A screen that reads its rows by a filter (the project of a list) hears of every change.
watch(filters, (now) => emit('filters', { ...now }))
const sortKey = ref(props.initialSort?.key || '')
const sortDir = ref(props.initialSort?.dir === 'desc' ? 'desc' : 'asc')
const localPage = ref(0)
const size = ref(props.pageSize)

// ---- which columns, in what order ----
// The reader's choice for this table, kept on the device: the table is known by the page it is on
// and the columns it has (or by `storageKey` when a page has several alike).
const choosing = ref(false)
const order = ref([])
const hidden = ref([])
/** Fields of the record the reader added as columns (see `fieldColumns`). */
const added = ref([])
/** The column of buttons is not the reader's to remove or move: it stays, where the screen put it. */
const fixed = (c) => c.key === 'actions' || c.choosable === false || !c.label

// ---- every field of the record can be a column ----
// The screen names the columns it opens with. Every other field the server sent with the rows is
// offered under Columns too, switched off until the reader ticks it: nothing is listed in code, so
// a field added to the record on the server appears here by itself.
const NOT_FOR_SHOW = /pass(word)?|secret|token|hash|salt/i
function fieldLabel(path) {
  const words = path
    .replace(/\./g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim()
    .toLowerCase()
  return tr(words.charAt(0).toUpperCase() + words.slice(1))
}
const plain = (v) => v === null || v === undefined || ['string', 'number', 'boolean'].includes(typeof v)
const listOfPlain = (v) => Array.isArray(v) && v.every(plain)
function at(row, path) {
  let v = row
  for (const k of path.split('.')) v = v === null || v === undefined ? undefined : v[k]
  return v
}
/** A field's value as a reader reads it: Yes/No, a date and time, a list in one line. */
function fieldText(v) {
  if (v === null || v === undefined || v === '') return '—'
  if (typeof v === 'boolean') return v ? tr('Yes') : tr('No')
  if (Array.isArray(v)) return v.length ? v.join(', ') : '—'
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v)) {
    const d = new Date(v)
    return Number.isNaN(d.getTime()) ? v : d.toLocaleString()
  }
  return v
}
const fieldColumns = computed(() => {
  if (!props.columnChooser || !props.allFields) return []
  const taken = new Set(props.columns.map((c) => c.key))
  const paths = []
  const seen = new Set()
  const note = (path, value) => {
    if (seen.has(path) || taken.has(path) || NOT_FOR_SHOW.test(path)) return
    if (!(plain(value) || listOfPlain(value))) return
    seen.add(path)
    paths.push(path)
  }
  const sample = props.rows.slice(0, 50).filter((row) => row && typeof row === 'object')
  // What a field holds is judged over the sample, not one row: empty in one row, it may be a
  // record or a list of records in the next, and then it is not a single value to show.
  const records = new Set()
  const lists = new Set()
  for (const row of sample) {
    for (const [key, value] of Object.entries(row)) {
      if (Array.isArray(value)) {
        if (!value.every(plain)) lists.add(key)
      } else if (value && typeof value === 'object') records.add(key)
    }
  }
  for (const row of sample) {
    for (const [key, value] of Object.entries(row)) {
      if (lists.has(key)) continue
      if (records.has(key)) {
        // A record inside the record (the user of an agent, the seller of an order): its own fields.
        if (value && typeof value === 'object') for (const [inner, innerValue] of Object.entries(value)) note(`${key}.${inner}`, innerValue)
      } else note(key, value)
    }
  }
  return paths.map((path) => ({ key: path, label: fieldLabel(path), field: true, value: (row) => { const v = at(row, path); return Array.isArray(v) ? v.join(', ') : v } }))
})
/** The screen's columns, then the record's other fields, then the screen's closing fixed columns (Actions). */
const allColumns = computed(() => {
  const own = [...props.columns]
  const tail = []
  while (own.length && fixed(own[own.length - 1])) tail.unshift(own.pop())
  return [...own, ...fieldColumns.value, ...tail]
})
const isHidden = (c) => (c.field ? !added.value.includes(c.key) : hidden.value.includes(c.key))

const choosable = computed(() => props.columnChooser && allColumns.value.filter((c) => !fixed(c)).length > 1)
const tableId = computed(() => {
  if (props.storageKey) return `table-columns:${props.storageKey}`
  const page = typeof window === 'undefined' ? '' : window.location.pathname.replace(/^\/am(?=\/|$)/, '')
  return `table-columns:${page}:${props.columns.map((c) => c.key).join(',')}`
})
function recall() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(tableId.value) || 'null')
    order.value = Array.isArray(saved?.order) ? saved.order : []
    hidden.value = Array.isArray(saved?.hidden) ? saved.hidden : []
    added.value = Array.isArray(saved?.added) ? saved.added : []
  } catch {
    order.value = []
    hidden.value = []
    added.value = []
  }
}
function remember() {
  try {
    if (!order.value.length && !hidden.value.length && !added.value.length) window.localStorage.removeItem(tableId.value)
    else window.localStorage.setItem(tableId.value, JSON.stringify({ order: order.value, hidden: hidden.value, added: added.value }))
  } catch {
    // Private browsing: the choice lasts for this visit only.
  }
}
watch(tableId, recall, { immediate: true })

/** The columns the reader may arrange, in the order chosen; a column added later comes where the screen has it. */
const arranged = computed(() => {
  const free = allColumns.value.filter((c) => !fixed(c))
  const known = order.value.filter((k) => free.some((c) => c.key === k))
  const place = (c) => (known.includes(c.key) ? known.indexOf(c.key) : known.length + free.indexOf(c))
  return [...free].sort((a, b) => place(a) - place(b))
})
const shownChoosable = computed(() => arranged.value.filter((c) => !isHidden(c)))
/** What is drawn: the arranged columns take the places of the free ones; fixed ones keep theirs. */
const shownColumns = computed(() => {
  if (!props.columnChooser) return props.columns
  const queue = [...arranged.value]
  const out = []
  for (const c of allColumns.value) {
    const next = fixed(c) ? c : queue.shift()
    if (fixed(c) || !isHidden(next)) out.push(next)
  }
  return out
})
function toggleColumn(key) {
  const c = allColumns.value.find((x) => x.key === key)
  if (c?.field) added.value = added.value.includes(key) ? added.value.filter((k) => k !== key) : [...added.value, key]
  else hidden.value = hidden.value.includes(key) ? hidden.value.filter((k) => k !== key) : [...hidden.value, key]
  remember()
}
function moveColumn(key, by) {
  const keys = arranged.value.map((c) => c.key)
  const from = keys.indexOf(key)
  const to = from + by
  if (from < 0 || to < 0 || to >= keys.length) return
  keys.splice(to, 0, keys.splice(from, 1)[0])
  order.value = keys
  remember()
}
function resetColumns() {
  order.value = []
  hidden.value = []
  added.value = []
  remember()
}

// ---- a filter on every column ----
// A column the screen gave a filter keeps it in the toolbar, always at hand. Every other column
// gets one under Filters, of the kind its values call for, with nothing written in the screen:
// a choice when the rows hold a few values, a range for numbers and for dates, words otherwise.
// When the server does the work only the filters the screen names exist: the server knows them.
const uid = `dt${Math.random().toString(36).slice(2, 8)}`
const filtersOpen = ref(false)
const isBlank = (v) => v === null || v === undefined || v === ''
const isSet = (v) => (v && typeof v === 'object' ? !isBlank(v.from) || !isBlank(v.to) : !isBlank(v))
const ISO_DATE = /^\d{4}-\d{2}-\d{2}(T[\d:.]+(Z|[+-]\d{2}:?\d{2})?)?$/
/** The screen's filters that are not a column. */
const extras = computed(() => props.extraFilters.map((f) => ({ ...f, extra: true })))
const kinds = computed(() => {
  const out = {}
  for (const c of [...allColumns.value, ...extras.value]) {
    if (c.filter === false || fixed(c)) continue
    if (c.extra) {
      out[c.key] = c.filter || 'text'
      continue
    }
    if (c.filter) {
      out[c.key] = c.filter
      continue
    }
    if (props.server) {
      // The server said what it can filter by: nothing is guessed from one page of rows.
      const known = props.serverFields?.[serverKey(c)]
      if (known) out[c.key] = Array.isArray(known) || known === 'boolean' ? 'select' : known
      continue
    }
    if (c.sortable === false && c.searchable === false) continue
    const values = []
    for (const row of props.rows) {
      const v = c.field ? at(row, c.key) : valueOf(c, row)
      if (!isBlank(v)) values.push(v)
      if (values.length >= 500) break
    }
    if (!values.length) out[c.key] = 'text'
    else if (values.every((v) => typeof v === 'number')) out[c.key] = 'number'
    else if (values.every((v) => typeof v === 'string' && ISO_DATE.test(v))) out[c.key] = 'date'
    else if (values.every((v) => typeof v === 'boolean')) out[c.key] = 'select'
    else if (values.every((v) => typeof v === 'object')) continue
    else {
      const distinct = new Set(values.map(String))
      // A few values that repeat are a choice (a status, a type); names and titles are words.
      out[c.key] = distinct.size <= 12 && distinct.size < values.length && [...distinct].every((v) => v.length <= 40) ? 'select' : 'text'
    }
  }
  return out
})
const kindOf = (c) => kinds.value[c.key]
/** The server's name for a column's field. */
function serverKey(c) {
  return c.serverKey || c.key
}
const filterColumns = computed(() => shownColumns.value.filter((c) => c.filter))
const moreFilters = computed(() => [...extras.value, ...shownColumns.value.filter((c) => !c.filter && kindOf(c))])
const activeCount = computed(() => Object.values(filters.value).filter(isSet).length)
const filtering = computed(() => !!search.value || activeCount.value > 0)
/** A day as the reader's device has it, to compare with the day typed in a date box. */
function dayOf(v) {
  if (typeof v !== 'string') return ''
  if (v.length === 10) return v
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
function passes(c, row, wanted) {
  if (c.extra && typeof c.test === 'function') return !!c.test(row, wanted)
  const v = c.field ? at(row, c.key) : valueOf(c, row)
  const kind = kindOf(c)
  if (kind === 'select') return String(v ?? '') === String(wanted)
  if (kind === 'number') {
    if (typeof v !== 'number') return false
    return (isBlank(wanted.from) || v >= Number(wanted.from)) && (isBlank(wanted.to) || v <= Number(wanted.to))
  }
  if (kind === 'date') {
    const day = dayOf(v)
    return !!day && (isBlank(wanted.from) || day >= wanted.from) && (isBlank(wanted.to) || day <= wanted.to)
  }
  return text(v).includes(String(wanted).toLowerCase())
}
const showToolbar = computed(() => props.searchable || filterColumns.value.length > 0 || !!slots.toolbar || choosable.value || props.exportable)

function valueOf(c, row) {
  return typeof c.value === 'function' ? c.value(row) : row?.[c.key]
}
function shownValue(c, row) {
  if (c.field) return fieldText(at(row, c.key))
  // Yes and No, and a date and time as the reader's device has it: never `true` or `2026-12-25T09:30:00Z`.
  return fieldText(valueOf(c, row))
}
function text(v) {
  if (v === null || v === undefined) return ''
  return (typeof v === 'object' ? JSON.stringify(v) : String(v)).toLowerCase()
}
function sortable(c) {
  if (c.sortable === false) return false
  // The server sorts by its own fields only; it said which they are.
  if (props.server && props.serverFields) return serverKey(c) in props.serverFields
  if (c.key === 'actions') return false
  return c.sortable === true || !!c.label
}

/** A value as a choice reads: Yes and No, and a code of the server (`PENDING_REVIEW`) in words. */
function choiceLabel(v) {
  if (typeof v === 'boolean') return v ? tr('Yes') : tr('No')
  const s = String(v)
  return /^[A-Z][A-Z0-9]*(_[A-Z0-9]+)*$/.test(s) && s.length > 2 ? fieldLabel(s.toLowerCase()) : s
}
/** A select's choices: the column's own, or the values the rows hold. */
function optionsOf(c) {
  if (Array.isArray(c.options)) return c.options
  if (props.server) {
    const known = props.serverFields?.[serverKey(c)]
    if (known === 'boolean') return [{ value: 'true', label: tr('Yes') }, { value: 'false', label: tr('No') }]
    if (Array.isArray(known)) return known.map((v) => ({ value: String(v), label: choiceLabel(v) }))
  }
  const seen = new Map()
  for (const row of props.rows) {
    const v = c.field ? at(row, c.key) : valueOf(c, row)
    if (v === null || v === undefined || v === '') continue
    if (!seen.has(String(v))) seen.set(String(v), { value: String(v), label: choiceLabel(v) })
  }
  return [...seen.values()].sort((a, b) => a.label.localeCompare(b.label))
}

function compare(a, b) {
  const blankA = a === null || a === undefined || a === ''
  const blankB = b === null || b === undefined || b === ''
  if (blankA || blankB) return blankA === blankB ? 0 : blankA ? 1 : -1
  if (typeof a === 'number' && typeof b === 'number') return a - b
  if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b)
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' })
}

/** The rows after search, filters and sorting, when that is done here. */
const worked = computed(() => {
  if (props.server) return props.rows
  let out = props.rows
  const needle = search.value.toLowerCase()
  if (needle) {
    // What is searched is what is shown: a match in a hidden column would look like a mistake.
    const cols = shownColumns.value.filter((c) => c.searchable !== false)
    out = out.filter((row) => cols.some((c) => text(valueOf(c, row)).includes(needle)))
  }
  for (const c of [...filterColumns.value, ...moreFilters.value]) {
    const wanted = filters.value[c.key]
    if (isSet(wanted)) out = out.filter((row) => passes(c, row, wanted))
  }
  const c = allColumns.value.find((x) => x.key === sortKey.value)
  if (c) {
    const sign = sortDir.value === 'asc' ? 1 : -1
    // Blank values stay last whichever way the column is sorted.
    out = [...out].sort((a, b) => {
      const va = valueOf(c, a)
      const vb = valueOf(c, b)
      const blankA = va === null || va === undefined || va === ''
      const blankB = vb === null || vb === undefined || vb === ''
      if (blankA || blankB) return compare(va, vb)
      return sign * compare(va, vb)
    })
  }
  return out
})

const ownPaging = computed(() => !props.server && !legacyPaging.value)
const pages = computed(() => {
  if (ownPaging.value) return Math.max(1, Math.ceil(worked.value.length / size.value))
  if (props.totalPages > 0) return props.totalPages
  return props.total != null ? Math.max(1, Math.ceil(props.total / size.value)) : 1
})
const currentPage = computed(() => (ownPaging.value ? Math.min(localPage.value, pages.value - 1) : props.page))
const shown = computed(() => (ownPaging.value ? worked.value.slice(currentPage.value * size.value, (currentPage.value + 1) * size.value) : worked.value))
const countTotal = computed(() => {
  if (ownPaging.value) return worked.value.length
  // An older screen that pages on the server may not say how many rows there are in all: then the last row's number is the least it can be.
  return props.total ?? Math.max(worked.value.length, legacyPaging.value ? props.page * fullPage.value + worked.value.length : 0)
})
const rangeFrom = computed(() => (shown.value.length ? numberOf(0) : 0))
const rangeTo = computed(() => Math.max(rangeFrom.value + shown.value.length - 1, 0))
// The count is always under the rows. The way to other pages is there when there can be any: a
// list shorter than the smallest page has nowhere to go.
const showFooter = computed(() => !props.loading && shown.value.length > 0)
const showPager = computed(() => pages.value > 1 || (!legacyPaging.value && countTotal.value > Math.min(...props.pageSizes)))
/** How many rows there were before the reader narrowed them, when that is known here. */
const narrowedFrom = computed(() => (ownPaging.value && filtering.value && props.rows.length !== worked.value.length ? props.rows.length : 0))
// A sentence with values is written here, not in the page: `{{` closes the page's own brackets.
const countText = computed(() => {
  const count = trf('Showing {{from}} to {{to}} of {{total}} entries', { from: rangeFrom.value, to: rangeTo.value, total: countTotal.value })
  return narrowedFrom.value ? `${count} ${trf('(filtered from {{all}} entries)', { all: narrowedFrom.value })}` : count
})
/** The page numbers offered: the first, the last, and those around the current one (null is a gap). */
const pageNumbers = computed(() => {
  const last = pages.value - 1
  const wanted = new Set([0, last, currentPage.value - 1, currentPage.value, currentPage.value + 1])
  if (currentPage.value <= 2) [1, 2, 3].forEach((n) => wanted.add(n))
  if (currentPage.value >= last - 2) [last - 1, last - 2, last - 3].forEach((n) => wanted.add(n))
  const list = [...wanted].filter((n) => n >= 0 && n <= last).sort((a, b) => a - b)
  const out = []
  list.forEach((n, i) => {
    if (i && n - list[i - 1] > 1) out.push(null)
    out.push(n)
  })
  return out
})
// A screen that pages on the server the older way does not say how long its pages are: the longest
// one seen is a full page, so the count of rows goes on from page to page.
const fullPage = ref(0)
watch(() => props.rows.length, (n) => { if (n > fullPage.value) fullPage.value = n }, { immediate: true })
function numberOf(index) {
  if (ownPaging.value || props.server) return currentPage.value * size.value + index + 1
  return props.page * fullPage.value + index + 1
}

// ---- taking the table out of the page ----
const exporting = ref(false)
const copied = ref(false)
const exportWays = computed(() => [
  { key: 'copy', label: tr('Copy') },
  { key: 'csv', label: 'CSV' },
  { key: 'excel', label: 'Excel' },
  { key: 'print', label: tr('Print') }
])
/** Says how much goes into the file: everything the reader narrowed to, or the page the server sent. */
const exportNote = computed(() =>
  ownPaging.value ? trf('All {{n}} rows that match, with the columns shown.', { n: worked.value.length }) : trf('The {{n}} rows on this page, with the columns shown.', { n: worked.value.length })
)
/** What a column gives a file: its words, not its buttons. */
function exportCell(c, row) {
  const v = typeof c.exportValue === 'function' ? c.exportValue(row) : c.field ? at(row, c.key) : valueOf(c, row)
  if (v === null || v === undefined || v === '') return ''
  if (typeof v === 'number') return v
  if (typeof v === 'object' && !Array.isArray(v)) return ''
  return fieldText(v)
}
/** The rows the reader narrowed to, all of them when the table holds them; the loaded page when the server pages. */
function sheet() {
  const cols = shownColumns.value.filter((c) => c.export !== false && c.key !== 'actions' && !!c.label)
  const headers = [...(props.numbered ? ['#'] : []), ...cols.map((c) => c.label)]
  const first = ownPaging.value ? 1 : numberOf(0)
  const lines = worked.value.map((row, i) => [...(props.numbered ? [first + i] : []), ...cols.map((c) => exportCell(c, row))])
  return sheetOf(headers, lines)
}
function exportTitle() {
  if (props.title) return props.title
  if (typeof document === 'undefined') return ''
  return document.querySelector('h1')?.textContent?.trim() || document.title || ''
}
async function exportAs(way) {
  exporting.value = false
  const data = sheet()
  const name = exportName(exportTitle())
  if (way === 'csv') download(toCsv(data), `${name}.csv`, 'text/csv;charset=utf-8')
  else if (way === 'excel') download(toXlsx(data), `${name}.xlsx`, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  else if (way === 'print') printSheet(data, exportTitle())
  else if (await copyText(toText(data))) {
    copied.value = true
    setTimeout(() => (copied.value = false), 2000)
  }
}

function ask(page = 0) {
  if (!props.server) return
  if (askTimer) clearTimeout(askTimer)
  // The server is asked by its own names for the fields.
  const named = (key) => {
    const c = allColumns.value.find((x) => x.key === key)
    return c ? serverKey(c) : key
  }
  const asked = {}
  for (const [key, value] of Object.entries(filters.value)) if (isSet(value)) asked[named(key)] = value
  emit('query', { page, size: size.value, sort: sortKey.value ? named(sortKey.value) : null, dir: sortDir.value, search: search.value, filters: asked })
}
/** Typing in a filter asks the server once the reader pauses. */
let askTimer = null
function askSoon() {
  if (!props.server) return
  if (askTimer) clearTimeout(askTimer)
  askTimer = setTimeout(() => ask(0), 300)
}
function goTo(page) {
  if (page < 0 || page > pages.value - 1) return
  if (ownPaging.value) localPage.value = page
  else if (props.server) ask(page)
  else emit('page', page)
}
function setSize(n) {
  size.value = n
  localPage.value = 0
  ask(0)
}
function sortBy(c) {
  if (sortKey.value === c.key) sortDir.value = sortDir.value === 'asc' ? 'desc' : 'asc'
  else {
    sortKey.value = c.key
    sortDir.value = 'asc'
  }
  localPage.value = 0
  ask(0)
}
function setFilter(key, value) {
  filters.value = { ...filters.value, [key]: value }
  localPage.value = 0
  if (kinds.value[key] === 'select') ask(0)
  else askSoon()
}
function setRange(key, end, value) {
  filters.value = { ...filters.value, [key]: { ...(filters.value[key] || {}), [end]: value } }
  localPage.value = 0
  askSoon()
}
function clearFilters() {
  filters.value = {}
  localPage.value = 0
  ask(0)
}
function clear() {
  search.value = ''
  filters.value = {}
  localPage.value = 0
  ask(0)
}
// Typing in the search box asks the server once the reader pauses.
watch(search, () => {
  localPage.value = 0
  if (!props.server) return
  askSoon()
})

// ---- selecting and opening rows ----
const rowKey = (row) => String(props.rowId(row))
const allSelected = computed(() => shown.value.length > 0 && shown.value.every((r) => props.selected.has(rowKey(r))))
function toggleSelect(row) {
  const next = new Set(props.selected)
  const k = rowKey(row)
  if (next.has(k)) next.delete(k)
  else next.add(k)
  emit('update:selected', next)
}
function toggleAll() {
  const next = new Set(props.selected)
  if (allSelected.value) shown.value.forEach((r) => next.delete(rowKey(r)))
  else shown.value.forEach((r) => next.add(rowKey(r)))
  emit('update:selected', next)
}

const open = ref(new Set())
const isOpen = (row) => open.value.has(rowKey(row))
function toggle(row) {
  const k = rowKey(row)
  const next = new Set(open.value)
  if (next.has(k)) next.delete(k)
  else next.add(k)
  open.value = next
}
function onRowClick(row, event) {
  if (!props.clickable) return
  // A button, a link or a field inside the row does its own thing.
  if (event?.target?.closest?.('a, button, input, select, textarea, label')) return
  emit('row-click', row)
}
defineExpose({ toggle, isOpen })
</script>
