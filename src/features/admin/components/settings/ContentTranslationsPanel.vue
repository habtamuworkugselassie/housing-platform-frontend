<template>
  <!-- Settings > Translations: the Amharic of what people typed in English (titles, descriptions,
       addresses). A machine translates it; an admin reads it here and corrects what is wrong. -->
  <section class="space-y-4" data-testid="content-translations-panel">
    <div class="rounded-xl border border-admin-line/20 bg-admin-surface p-4">
      <p class="text-sm font-semibold text-admin-fg">Amharic for what people typed</p>
      <p class="mt-1 text-xs text-admin-subtle">Titles, descriptions and addresses are typed in English. They are translated by machine and shown in Amharic on the public pages and in the apps. The English that is stored never changes. Correct a translation here and it shows at once.</p>
      <p class="mt-3 text-sm text-admin-fg" data-testid="content-translations-count">
        <span class="font-bold">{{ pending }}</span> <span class="text-admin-subtle">waiting for the machine,</span> <span class="font-bold">{{ failed }}</span> <span class="text-admin-subtle">could not be translated</span>
        <button v-if="(pending || failed) && status !== 'MISSING'" type="button" class="ml-2 rounded-lg border border-admin-line/20 px-2.5 py-1 text-xs font-semibold text-admin-muted hover:bg-admin-sunken/60" data-testid="content-translations-show-missing" @click="showMissing">Show the ones not translated</button>
      </p>
      <p v-if="loaded && !machineConfigured" class="mt-2 rounded-lg bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-600" data-testid="content-translations-no-machine">No translation service is set up on the server, so nothing is translated by machine. Text can still be translated by hand here.</p>
      <p v-if="retryAllNote" class="mt-2 text-xs text-admin-subtle" data-testid="content-translations-retry-all-note">{{ retryAllNote }}</p>
    </div>

    <!-- The shared table (shared/components/DataTable.vue). The search and the status are applied by
         the server on the whole table, a page at a time (`server`), so their controls sit in the
         table's toolbar and the table has no search box of its own. The tick boxes choose a batch to send back to the machine. -->
    <DataTable
      v-model:selected="selected"
      :columns="columns"
      :rows="entries"
      :loading="loading"
      :error="loadError"
      :empty-text="tr('Nothing to show.')"
      :searchable="false"
      server
      :page="page"
      :total="total"
      :selectable="machineConfigured"
      :row-test-id="(r) => `content-translation-row-${r.id}`"
      min-width="52rem"
      data-testid="content-translations-list"
      @query="onQuery"
    >
      <template #toolbar>
        <input v-model.trim="q" type="search" placeholder="Search English or Amharic" aria-label="Search English or Amharic" class="min-w-0 rounded-lg border border-admin-line/20 bg-admin-sunken/40 px-3 py-1.5 text-sm text-admin-fg" data-testid="content-translations-search" @keyup.enter="search()" />
        <select v-model="status" :aria-label="tr('Status')" class="rounded-lg border border-admin-line/20 bg-admin-sunken/40 px-2 py-1.5 text-sm text-admin-fg" data-testid="content-translations-status" @change="search()">
          <option value="">All</option>
          <option value="MISSING">Not translated</option>
          <option value="DONE">Translated</option>
          <option value="PENDING">Waiting</option>
          <option value="FAILED">Could not be translated</option>
        </select>
        <button type="button" class="rounded-lg border border-admin-line/20 px-3 py-1.5 text-xs font-semibold text-admin-muted hover:bg-admin-sunken/60" data-testid="content-translations-reload" @click="search()">Search</button>
        <template v-if="machineConfigured && (pending || failed)">
          <button type="button" class="rounded-lg border border-admin-line/20 px-3 py-1.5 text-xs font-semibold text-admin-muted hover:bg-admin-sunken/60 disabled:opacity-50" :disabled="retryingAll" data-testid="content-translations-retry-all" @click="retryAll">
            <span v-if="retryingAll">Asking the machine...</span><span v-else>Try all of them again</span>
          </button>
          <!-- Only a text without a translation is sent back: a ticked one that has one is left alone. -->
          <button v-if="chosen.length" type="button" class="rounded-lg bg-admin-accent px-3 py-1.5 text-xs font-semibold text-admin-accent-fg disabled:opacity-50" :disabled="batchRunning" data-testid="content-translations-retry-selected" @click="retrySelected">
            <span v-if="batchRunning">Asking the machine...</span><span v-else>Try the selected again</span>
            <span> ({{ batchRunning ? batchLeft : chosen.length }})</span>
          </button>
        </template>
      </template>
      <template #cell-source="{ row }"><p class="line-clamp-3 break-words text-sm text-admin-fg" data-no-translate>{{ row.source }}</p></template>
      <template #cell-translation="{ row }">
        <p v-if="row.translation" class="line-clamp-3 break-words text-sm text-admin-muted" data-no-translate>{{ row.translation }}</p>
        <p v-else-if="row.status === 'FAILED'" class="text-xs font-semibold text-red-500">Could not be translated</p>
        <p v-else class="text-xs font-semibold text-amber-500">Waiting for the machine</p>
        <p v-if="retryErrors[row.id]" class="mt-0.5 break-words text-xs text-red-500" role="alert" :data-testid="`content-translation-retry-error-${row.id}`">{{ retryErrors[row.id] }}</p>
      </template>
      <template #cell-origin="{ row }">
        <span v-if="row.translation && row.origin === 'ADMIN'" class="text-xs text-admin-subtle">Typed here</span>
        <span v-else-if="row.translation" class="text-xs text-admin-subtle">By machine</span>
      </template>
      <template #cell-actions="{ row }">
        <div class="flex flex-wrap items-center justify-end gap-2">
          <button type="button" class="rounded-lg border border-admin-line/20 px-3 py-1.5 text-xs font-semibold text-admin-muted hover:bg-admin-sunken/60" :data-testid="`content-translation-edit-${row.id}`" @click="open(row)">
            <span v-if="row.translation">Edit</span><span v-else>Translate</span>
          </button>
          <button v-if="!row.translation && machineConfigured" type="button" class="rounded-lg border border-admin-line/20 px-3 py-1.5 text-xs font-semibold text-admin-muted hover:bg-admin-sunken/60 disabled:opacity-50" :disabled="retrying === row.id || batchRunning" :data-testid="`content-translation-retry-${row.id}`" @click="retry(row)">
            <span v-if="retrying === row.id">Asking...</span><span v-else>Try again</span>
          </button>
        </div>
      </template>
    </DataTable>

    <PopUp v-if="editing" tone="admin" size="lg" title="Amharic translation" :closeable="!saving" :close-label="$t('common.close')" testid="content-translation-popup" @close="editing = null">
      <form class="space-y-3" @submit.prevent="save">
        <div>
          <p class="text-xs font-semibold uppercase tracking-wide text-admin-subtle">English</p>
          <p class="mt-1 max-h-48 overflow-y-auto whitespace-pre-line break-words rounded-lg bg-admin-sunken/40 px-3 py-2 text-sm text-admin-fg" data-no-translate data-testid="content-translation-source">{{ editing.source }}</p>
        </div>
        <label class="block">
          <span class="text-xs font-semibold uppercase tracking-wide text-admin-subtle">Amharic</span>
          <textarea v-model="draft" rows="6" lang="am" class="mt-1 w-full rounded-lg border border-admin-line/20 bg-admin-sunken/40 px-3 py-2 text-sm text-admin-fg" data-testid="content-translation-input" />
        </label>
        <p class="text-[11px] text-admin-subtle">Leave it empty and save to have the machine translate it again.</p>
        <p v-if="saveError" class="text-sm text-red-500" role="alert" data-testid="content-translation-error">{{ saveError }}</p>
        <div class="flex justify-end gap-2">
          <button type="button" class="rounded-lg border border-admin-line/20 px-3 py-2 text-sm text-admin-muted" :disabled="saving" @click="editing = null">Cancel</button>
          <button type="submit" class="rounded-lg bg-admin-accent px-4 py-2 text-sm font-semibold text-admin-accent-fg disabled:opacity-50" :disabled="saving" data-testid="content-translation-save">
            <span v-if="saving">Saving...</span><span v-else>Save</span>
          </button>
        </div>
      </form>
    </PopUp>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import PopUp from '@/shared/components/PopUp.vue'
import DataTable from '@/shared/components/DataTable.vue'
import { tr } from '@/i18n/autoText'
import { contentProgress, watchContentProgress } from '../../contentTranslationProgress'
import { translationsApi, type ContentTranslation } from '../../translations.api'

const LOCALE = 'am'

const entries = ref<ContentTranslation[]>([])
const pending = ref(0)
const failed = ref(0)
const machineConfigured = ref(true)
const loaded = ref(false)
const loading = ref(true)
const loadError = ref('')
const q = ref('')
const status = ref('')
// What the table last asked for: the page, the rows a page, the sort and the "Translated by" filter.
const page = ref(0)
const total = ref<number | null>(null)
const asked = ref<{ page: number; size: number; sort: string; origin: string }>({ page: 0, size: 25, sort: '', origin: '' })

function onQuery(query: { page: number; size: number; sort: string | null; dir: string; filters: Record<string, string> }) {
  const by = query.filters?.origin || ''
  asked.value = { page: query.page, size: query.size, sort: query.sort ? `${query.sort},${query.dir === 'desc' ? 'desc' : 'asc'}` : '', origin: by }
  void load()
}
/** A new search or status starts at the first page. */
function search() {
  asked.value = { ...asked.value, page: 0 }
  return load()
}
function showMissing() {
  status.value = 'MISSING'
  return search()
}

async function load(quiet = false) {
  // A quiet reload (the machine finished some) does not blank the list.
  if (!quiet) loading.value = true
  loadError.value = ''
  try {
    const list = await translationsApi.content(LOCALE, { status: status.value, q: q.value, ...asked.value })
    entries.value = list.entries
    page.value = list.page ?? 0
    total.value = list.total ?? list.entries.length
    // The last row of the last page left it (translated, or corrected under a status): step back.
    if (!list.entries.length && page.value > 0) {
      asked.value = { ...asked.value, page: page.value - 1 }
      return load(quiet)
    }
    selected.value = new Set(list.entries.filter((e) => !e.translation && selected.value.has(e.id)).map((e) => e.id))
    pending.value = list.pending
    failed.value = list.failed
    machineConfigured.value = list.machineConfigured
    loaded.value = true
  } catch (e: any) {
    loadError.value = e?.response?.data?.message || tr('Could not load the translations.')
  } finally {
    loading.value = false
  }
}

// Asking the machine again: one text at once (it answers with the reason when it cannot), or all.
const retrying = ref('')
const retryErrors = ref<Record<string, string>>({})
const retryingAll = ref(false)
const retryAllNote = ref('')

async function retry(r: ContentTranslation) {
  retrying.value = r.id
  const errors = { ...retryErrors.value }
  delete errors[r.id]
  retryErrors.value = errors
  try {
    const done = await translationsApi.retryContent(r.id)
    entries.value = entries.value.map((e) => (e.id === done.id ? done : e))
    if (r.status === 'FAILED') failed.value = Math.max(0, failed.value - 1)
    else pending.value = Math.max(0, pending.value - 1)
  } catch (e: any) {
    retryErrors.value = { ...retryErrors.value, [r.id]: e?.response?.data?.message || tr('The machine did not answer. Try again in a moment.') }
    // Refused or not, the text waits again on the server.
    if (r.status === 'FAILED') {
      failed.value = Math.max(0, failed.value - 1)
      pending.value += 1
      entries.value = entries.value.map((x) => (x.id === r.id ? { ...x, status: 'PENDING' } : x))
    }
  } finally {
    retrying.value = ''
  }
}

// A chosen batch: the ticked texts are asked for one after another, each showing its own outcome.
// The table ticks any row; only a text without a translation is sent back to the machine.
const selected = ref<Set<string>>(new Set())
const batchRunning = ref(false)
const batchLeft = ref(0)
const chosen = computed(() => entries.value.filter((e) => !e.translation && selected.value.has(e.id)))

async function retrySelected() {
  const batch = chosen.value
  batchRunning.value = true
  batchLeft.value = batch.length
  try {
    for (const r of batch) {
      await retry(r)
      batchLeft.value -= 1
    }
  } finally {
    batchRunning.value = false
    // What is still without a translation stays ticked, ready for another try.
    selected.value = new Set(chosen.value.map((e) => e.id))
  }
}

async function retryAll() {
  retryingAll.value = true
  retryAllNote.value = ''
  try {
    await translationsApi.retryAllContent()
    retryAllNote.value = tr('The machine is working on them. The list updates by itself.')
    watchContentProgress(60000)
    await load()
  } catch (e: any) {
    retryAllNote.value = e?.response?.data?.message || tr('Could not ask the machine. Try again in a moment.')
  } finally {
    retryingAll.value = false
  }
}

const editing = ref<ContentTranslation | null>(null)

const originOf = (r: ContentTranslation) => (!r.translation ? '' : r.origin === 'ADMIN' ? tr('Typed here') : tr('By machine'))
const columns = computed(() => [
  { key: 'source', label: tr('English') },
  { key: 'translation', label: tr('Amharic') },
  { key: 'origin', label: tr('Translated by'), filter: 'select', options: [{ value: 'ADMIN', label: tr('Typed here') }, { value: 'MACHINE', label: tr('By machine') }], value: originOf },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])

// The machine got further: show it, unless the admin is in the middle of something here.
watch(
  () => [contentProgress.waiting, contentProgress.translated, contentProgress.failed],
  () => {
    if (!loaded.value || loading.value || editing.value || retrying.value || batchRunning.value) return
    void load(true)
  },
)
const draft = ref('')
const saving = ref(false)
const saveError = ref('')

function open(r: ContentTranslation) {
  editing.value = r
  draft.value = r.translation || ''
  saveError.value = ''
}

async function save() {
  if (!editing.value) return
  saving.value = true
  saveError.value = ''
  try {
    const saved = await translationsApi.saveContent(editing.value.id, draft.value.trim())
    entries.value = entries.value.map((r) => (r.id === saved.id ? saved : r))
    editing.value = null
    // A text that waited or failed has its Amharic now: the counts above the list, and a list
    // filtered by status, are read again.
    await load(true)
  } catch (e: any) {
    saveError.value = e?.response?.data?.message || tr('Could not save the translation.')
  } finally {
    saving.value = false
  }
}

onMounted(() => load())
</script>
