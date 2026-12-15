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
      <div class="mt-3 flex flex-wrap items-center gap-3">
        <input v-model.trim="q" type="search" placeholder="Search English or Amharic" class="min-w-0 flex-1 rounded-lg border border-admin-line/20 bg-admin-sunken/40 px-3 py-2 text-sm text-admin-fg" data-testid="translations-search" />
        <label class="flex items-center gap-2 text-xs font-medium text-admin-muted"><input v-model="onlyMissing" type="checkbox" data-testid="translations-only-missing" /> Missing only</label>
      </div>
      <p v-if="loadError" class="mt-3 text-xs text-red-500" role="alert" data-testid="translations-load-error">{{ loadError }}</p>
      <p v-if="listNote" class="mt-3 text-xs text-admin-subtle" data-testid="translations-note">{{ listNote }}</p>
    </div>

    <p v-if="loading" class="py-6 text-center text-sm text-admin-subtle">Loading...</p>
    <p v-else-if="!shown.length" class="py-6 text-center text-sm text-admin-subtle" data-testid="translations-empty">Nothing to show.</p>
    <ul v-else class="divide-y divide-admin-line/10 rounded-xl border border-admin-line/20 bg-admin-surface" data-testid="translations-list">
      <li v-for="r in paged" :key="r.text" class="flex flex-wrap items-start justify-between gap-3 px-4 py-3">
        <div class="min-w-0 flex-1">
          <p class="break-words text-sm text-admin-fg" data-no-translate>{{ r.text }}</p>
          <p v-if="r.translation" class="mt-0.5 break-words text-sm text-admin-muted" data-no-translate>{{ r.translation }}</p>
          <p v-else class="mt-0.5 text-xs font-semibold text-amber-500">No Amharic yet</p>
          <p v-if="r.typed" class="mt-0.5 text-[11px] text-admin-subtle">Typed here</p>
        </div>
        <button type="button" class="shrink-0 rounded-lg border border-admin-line/20 px-3 py-1.5 text-xs font-semibold text-admin-muted hover:bg-admin-sunken/60" :data-testid="`translation-edit-${r.index}`" @click="open(r)">{{ r.translation ? 'Edit' : 'Translate' }}</button>
      </li>
    </ul>
    <div v-if="pages > 1" class="flex items-center justify-between text-sm text-admin-muted">
      <button type="button" class="rounded-lg border border-admin-line/20 px-3 py-1.5 text-xs font-semibold disabled:opacity-40" :disabled="page === 0" data-testid="translations-prev" @click="page--">←</button>
      <span data-no-translate>{{ page + 1 }} / {{ pages }}</span>
      <button type="button" class="rounded-lg border border-admin-line/20 px-3 py-1.5 text-xs font-semibold disabled:opacity-40" :disabled="page + 1 >= pages" data-testid="translations-next" @click="page++">→</button>
    </div>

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
          <button type="submit" class="rounded-lg bg-admin-accent px-4 py-2 text-sm font-semibold text-admin-accent-fg disabled:opacity-50" :disabled="saving" data-testid="translation-save">{{ saving ? 'Saving...' : 'Save' }}</button>
        </div>
      </form>
    </PopUp>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import PopUp from '@/shared/components/PopUp.vue'
import { applySavedTranslation, shippedTranslations } from '@/i18n/autoText'
import { translationsApi, type AppSentence } from '../../translations.api'

/**
 * The text of this screen is plain English in the template on purpose: like every other page, it is
 * translated automatically (vite/autoTranslate.js), and its own sentences appear in its list.
 */
const LOCALE = 'am'
const PAGE = 40

const sentences = ref<AppSentence[]>([])
const shipped = ref<Record<string, string>>({})
const typed = ref<Record<string, string>>({})
const loading = ref(true)
const loadError = ref('')
const listNote = ref('')
const q = ref('')
const onlyMissing = ref(true)
const page = ref(0)

const rows = computed(() =>
  sentences.value.map((s, index) => ({ index, text: s.text, files: s.files, translation: typed.value[s.text] ?? shipped.value[s.text] ?? '', typed: s.text in typed.value }))
)
const missing = computed(() => rows.value.filter((r) => !r.translation))
const shown = computed(() => {
  const needle = q.value.toLowerCase()
  return (onlyMissing.value ? missing.value : rows.value).filter((r) => !needle || r.text.toLowerCase().includes(needle) || r.translation.toLowerCase().includes(needle))
})
const pages = computed(() => Math.ceil(shown.value.length / PAGE))
const paged = computed(() => shown.value.slice(page.value * PAGE, page.value * PAGE + PAGE))
watch([q, onlyMissing], () => (page.value = 0))
watch(pages, (n) => {
  if (page.value >= n) page.value = Math.max(0, n - 1)
})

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
