<template>
  <!-- Settings > Translations: every sentence written in the app's pages, and its Amharic. A missing
       one is typed here and shows on the site at once; no release is needed. -->
  <section class="space-y-4" data-testid="translations-panel">
    <div class="rounded-xl border border-admin-line/20 bg-admin-surface p-4">
      <p class="text-sm font-semibold text-admin-fg">Amharic translations</p>
      <p class="mt-1 text-xs text-admin-subtle">Every sentence written in the site's pages is listed here. One with no Amharic yet shows in English on the Amharic site until it is filled in. What you save here shows on the site at once.</p>
      <p class="mt-3 text-sm text-admin-fg" data-testid="translations-count">
        <span class="font-bold">{{ missing.length }}</span> <span class="text-admin-subtle">missing of</span> <span class="font-bold">{{ rows.length }}</span>
      </p>
      <p v-if="listNote" class="mt-3 text-xs text-admin-subtle" data-testid="translations-note">{{ listNote }}</p>
    </div>

    <!-- The shared table (shared/components/DataTable.vue): the whole list is loaded, so the search,
         the sort and the paging are the table's own. -->
    <DataTable :columns="columns" :rows="shown" :loading="loading" :error="loadError" :empty-text="tr('Nothing to show.')" :row-id="(r) => r.index" :row-test-id="(r) => `translation-row-${r.index}`" data-testid="translations-list">
      <template #toolbar>
        <label class="flex items-center gap-2 text-xs font-medium text-admin-muted"><input v-model="onlyMissing" type="checkbox" data-testid="translations-only-missing" /> Missing only</label>
      </template>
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
import { computed, onMounted, ref } from 'vue'
import PopUp from '@/shared/components/PopUp.vue'
import DataTable from '@/shared/components/DataTable.vue'
import { applySavedTranslation, shippedTranslations, tr } from '@/i18n/autoText'
import { translationsApi, type AppSentence } from '../../translations.api'

/**
 * The text of this screen is plain English in the template on purpose: like every other page, it is
 * translated automatically (vite/autoTranslate.js), and its own sentences appear in its list.
 */
const LOCALE = 'am'

const sentences = ref<AppSentence[]>([])
const shipped = ref<Record<string, string>>({})
const typed = ref<Record<string, string>>({})
const loading = ref(true)
const loadError = ref('')
const listNote = ref('')
const onlyMissing = ref(true)

const rows = computed(() =>
  sentences.value.map((s, index) => ({ index, text: s.text, files: s.files, translation: typed.value[s.text] ?? shipped.value[s.text] ?? '', typed: s.text in typed.value }))
)
const missing = computed(() => rows.value.filter((r) => !r.translation))
const shown = computed(() => (onlyMissing.value ? missing.value : rows.value))

// Where the Amharic comes from: typed here by an admin, or shipped with the site.
const columns = computed(() => [
  { key: 'text', label: tr('English') },
  { key: 'translation', label: tr('Amharic') },
  { key: 'typed', label: tr('Typed here'), filter: 'select', value: (r: { typed: boolean }) => (r.typed ? tr('Yes') : tr('No')) },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])

async function load() {
  loading.value = true
  loadError.value = ''
  try {
    const [saved, ship] = await Promise.all([translationsApi.saved(LOCALE), shippedTranslations(LOCALE)])
    typed.value = Object.fromEntries(saved.map((s) => [s.source, s.translation]))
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
}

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
    saveError.value = `Keep ${lost.join(' and ')} in the Amharic: the app puts the value there.`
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
