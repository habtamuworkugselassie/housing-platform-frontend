<template>
  <!-- Settings > Translations: every sentence written in the app's pages, and its Amharic. A missing
       one is typed here and shows on the site at once; no release is needed. -->
  <section class="space-y-4" data-testid="translations-panel">
    <div class="rounded-xl border border-admin-line/20 bg-admin-surface p-4">
      <p class="text-sm font-semibold text-admin-fg">Amharic translations</p>
      <p class="mt-1 text-xs text-admin-subtle">Every sentence written in the site's pages is listed here. One with no Amharic yet is translated by AI by itself, like the content people type; until then it shows in English on the Amharic site. Correct any of them here: what you save shows on the site at once, and AI never replaces it.</p>
      <p class="mt-3 text-sm text-admin-fg" data-testid="translations-count">
        <span class="font-bold">{{ missing.length }}</span> <span class="text-admin-subtle">missing of</span> <span class="font-bold">{{ rows.length }}</span>
      </p>
      <p v-if="withAi" class="mt-3 text-xs text-admin-fg" role="status" data-testid="translations-ai-working"><span class="font-bold">{{ withAi }}</span> <span>sentences are with the AI now. They appear here as they are done.</span></p>
      <p v-else-if="noAi" class="mt-3 text-xs text-admin-subtle" data-testid="translations-no-ai">No AI service is set up on the server: a missing sentence is typed here by hand.</p>
      <p v-if="listNote" class="mt-3 text-xs text-admin-subtle" data-testid="translations-note">{{ listNote }}</p>
    </div>

    <!-- The shared table (shared/components/DataTable.vue): the whole list is loaded, so the search,
         the sort and the paging are the table's own. -->
    <DataTable :columns="columns" :rows="rows" :extra-filters="stateFilter" :loading="loading" :error="loadError" :empty-text="tr('Nothing to show.')" :row-id="(r) => r.index" :row-test-id="(r) => `translation-row-${r.index}`" data-testid="translations-list">
      <template #cell-text="{ row }"><p class="break-words text-sm text-admin-fg" data-no-translate>{{ row.text }}</p></template>
      <template #cell-translation="{ row }">
        <p v-if="row.translation" class="break-words text-sm text-admin-muted" data-no-translate>{{ row.translation }}</p>
        <p v-else class="text-xs font-semibold text-amber-500">No Amharic yet</p>
      </template>
      <template #cell-actions="{ row }">
        <button type="button" class="shrink-0 rounded-lg border border-admin-line/20 px-3 py-1.5 text-xs font-semibold text-admin-muted hover:bg-admin-sunken/60" :data-testid="`translation-edit-${row.index}`" @click="open(row)">
          <span v-if="row.translation">Edit</span><span v-else>Translate</span>
        </button>
      </template>
    </DataTable>

    <PopUp v-if="editing" tone="admin" size="lg" title="Amharic translation" :closeable="!saving" :close-label="$t('common.close')" testid="translation-popup" @close="editing = null">
      <form class="space-y-3" @submit.prevent="save">
        <div>
          <p class="text-xs font-semibold uppercase tracking-wide text-admin-subtle">English</p>
          <p class="mt-1 whitespace-pre-line break-words rounded-lg bg-admin-sunken/40 px-3 py-2 text-sm text-admin-fg" data-no-translate data-testid="translation-source">{{ editing.text }}</p>
          <p v-if="editing.files.length" class="mt-1 text-[11px] text-admin-subtle" data-no-translate>{{ editing.files.slice(0, 3).join(', ') }}</p>
        </div>
        <label class="block">
          <span class="text-xs font-semibold uppercase tracking-wide text-admin-subtle">Amharic</span>
          <textarea v-model="draft" rows="4" lang="am" class="mt-1 w-full rounded-lg border border-admin-line/20 bg-admin-sunken/40 px-3 py-2 text-sm text-admin-fg" data-testid="translation-input" />
        </label>
        <p v-if="slots.length" class="rounded-lg bg-admin-sunken/40 px-3 py-2 text-xs text-admin-fg" data-testid="translation-slots">
          The app fills in <span class="font-semibold" data-no-translate>{{ slots.join(' ') }}</span> with a number, an amount, a date or a name. Keep each one in the Amharic, where the sentence needs it.
        </p>
        <p class="text-[11px] text-admin-subtle">Leave it empty and save to remove what was typed here.</p>
        <p v-if="saveError" class="text-sm text-red-500" role="alert" data-testid="translation-error">{{ saveError }}</p>
        <div class="flex justify-end gap-2">
          <button type="button" class="rounded-lg border border-admin-line/20 px-3 py-2 text-sm text-admin-muted" :disabled="saving" @click="editing = null">Cancel</button>
          <button type="submit" class="rounded-lg bg-admin-accent px-4 py-2 text-sm font-semibold text-admin-accent-fg disabled:opacity-50" :disabled="saving" data-testid="translation-save"><span v-if="saving">Saving...</span><span v-else>Save</span></button>
        </div>
      </form>
    </PopUp>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import PopUp from '@/shared/components/PopUp.vue'
import DataTable from '@/shared/components/DataTable.vue'
import { applySavedTranslation, shippedTranslations, tr, trf } from '@/i18n/autoText'
import { translationsApi, type AppSentence, type SavedTranslation } from '../../translations.api'

/**
 * The text of this screen is plain English in the template on purpose: like every other page, it is
 * translated automatically (vite/autoTranslate.js), and its own sentences appear in its list.
 */
const LOCALE = 'am'

const sentences = ref<AppSentence[]>([])
const shipped = ref<Record<string, string>>({})
const typed = ref<Record<string, string>>({})
/** The sentences whose saved Amharic is the AI's. */
const byAi = ref<Set<string>>(new Set())
const loading = ref(true)
const loadError = ref('')
const listNote = ref('')

const rows = computed(() =>
  sentences.value.map((s, index) => ({ index, text: s.text, files: s.files, translation: typed.value[s.text] ?? shipped.value[s.text] ?? '', by: byAi.value.has(s.text) ? 'ai' : s.text in typed.value ? 'admin' : 'built' }))
)
const missing = computed(() => rows.value.filter((r) => !r.translation))
// One of the table's own Filters; the list opens on what still needs Amharic.
const stateFilter = computed(() => [
  {
    key: 'state',
    label: tr('Status'),
    filter: 'select',
    value: 'missing',
    options: [{ value: 'missing', label: tr('Not translated') }, { value: 'done', label: tr('Translated') }],
    test: (r: { translation: string }, wanted: string) => (wanted === 'missing') === !r.translation
  }
])

// Where the Amharic comes from: typed here by an admin, translated by AI, or shipped with the site.
const WRITERS: Record<string, string> = { admin: 'An admin', ai: 'AI', built: 'Built in' }
const columns = computed(() => [
  { key: 'text', label: tr('English') },
  { key: 'translation', label: tr('Amharic') },
  { key: 'by', label: tr('Written by'), filter: 'select', value: (r: { by: string; translation: string }) => (r.translation ? tr(WRITERS[r.by]) : '') },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])

async function load() {
  loading.value = true
  loadError.value = ''
  try {
    const [saved, ship] = await Promise.all([translationsApi.saved(LOCALE), shippedTranslations(LOCALE)])
    keep(saved)
    shipped.value = ship
    try {
      sentences.value = await translationsApi.sentences()
    } catch {
      // No build list (a development server that has not opened the pages yet): show what is known.
      sentences.value = [...new Set([...Object.keys(ship), ...Object.keys(typed.value)])].sort().map((text) => ({ text, files: [] }))
      listNote.value = 'The full list of sentences is written when the site is built; this shows the ones that already have a translation.'
    }
  } catch (e: any) {
    loadError.value = e?.response?.data?.message || 'Could not load the translations.'
  } finally {
    loading.value = false
  }
  askAi()
}

function keep(saved: SavedTranslation[]) {
  typed.value = Object.fromEntries(saved.map((s) => [s.source, s.translation]))
  byAi.value = new Set(saved.filter((s) => s.origin === 'MACHINE').map((s) => s.source))
}

/**
 * A sentence with no Amharic is translated by AI by itself, like typed content: the list is sent
 * once it is known, and read again while the AI works. A failure here is silent: the sentences
 * stay listed as missing and can be typed.
 */
const withAi = ref(0)
const noAi = ref(false)
const WATCH_MS = 8000
const WATCH_ROUNDS = 40
let watch: ReturnType<typeof setTimeout> | undefined
async function askAi() {
  if (!missing.value.length || listNote.value) return
  try {
    const answer = await translationsApi.translateMissing(LOCALE, missing.value.map((r) => r.text))
    noAi.value = !answer.machineConfigured
    withAi.value = answer.queued
    if (answer.queued) follow(WATCH_ROUNDS)
  } catch {
    withAi.value = 0
  }
}
function follow(rounds: number) {
  watch = setTimeout(async () => {
    const before = missing.value.length
    try {
      const saved = await translationsApi.saved(LOCALE)
      for (const s of saved) if (typed.value[s.source] !== s.translation) applySavedTranslation(LOCALE, s.source, s.translation)
      keep(saved)
    } catch {
      // Read again on the next round.
    }
    withAi.value = Math.max(0, withAi.value - (before - missing.value.length))
    if (withAi.value && missing.value.length && rounds > 1) follow(rounds - 1)
    else withAi.value = 0
  }, WATCH_MS)
}
onBeforeUnmount(() => clearTimeout(watch))

const editing = ref<{ text: string; files: string[] } | null>(null)
const draft = ref('')
const saving = ref(false)
const saveError = ref('')

/** The value slots of a mobile app sentence, `{1}`, `{2}`: the Amharic must keep every one. */
const SLOT = /\{\d+\}/g
const slots = computed(() => [...new Set(editing.value?.text.match(SLOT) ?? [])])

function open(r: { text: string; files: string[]; translation: string }) {
  editing.value = { text: r.text, files: r.files }
  draft.value = r.translation
  saveError.value = ''
}

async function save() {
  if (!editing.value) return
  const source = editing.value.text
  const value = draft.value.trim()
  const lost = value ? slots.value.filter((slot) => !value.includes(slot)) : []
  if (lost.length) {
    saveError.value = trf('Keep {{names}} in the Amharic: the app puts the value there.', { names: lost.join(', ') })
    return
  }
  // Nothing typed for a sentence that has only the built-in translation: nothing to remove.
  saving.value = true
  saveError.value = ''
  try {
    await translationsApi.save(LOCALE, source, value === (shipped.value[source] ?? '') ? '' : value)
    const next = { ...typed.value }
    if (value && value !== (shipped.value[source] ?? '')) next[source] = value
    else delete next[source]
    typed.value = next
    byAi.value = new Set([...byAi.value].filter((t) => t !== source))
    applySavedTranslation(LOCALE, source, next[source] || '')
    editing.value = null
  } catch (e: any) {
    saveError.value = e?.response?.data?.message || 'Could not save the translation.'
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>
