<template>
  <!-- Settings > Translations: the Amharic of what people typed in English (titles, descriptions,
       addresses). A machine translates it; an admin reads it here and corrects what is wrong. -->
  <section class="space-y-4" data-testid="content-translations-panel">
    <div class="rounded-xl border border-admin-line/20 bg-admin-surface p-4">
      <p class="text-sm font-semibold text-admin-fg">Amharic for what people typed</p>
      <p class="mt-1 text-xs text-admin-subtle">Titles, descriptions and addresses are typed in English. They are translated by machine and shown in Amharic on the public pages and in the apps. The English that is stored never changes. Correct a translation here and it shows at once.</p>
      <p class="mt-3 text-sm text-admin-fg" data-testid="content-translations-count">
        <span class="font-bold">{{ pending }}</span> <span class="text-admin-subtle">waiting for the machine,</span> <span class="font-bold">{{ failed }}</span> <span class="text-admin-subtle">could not be translated</span>
      </p>
      <p v-if="loaded && !machineConfigured" class="mt-2 rounded-lg bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-600" data-testid="content-translations-no-machine">No translation service is set up on the server, so nothing is translated by machine. Text can still be translated by hand here.</p>
      <div class="mt-3 flex flex-wrap items-center gap-3">
        <input v-model.trim="q" type="search" placeholder="Search English or Amharic" class="min-w-0 flex-1 rounded-lg border border-admin-line/20 bg-admin-sunken/40 px-3 py-2 text-sm text-admin-fg" data-testid="content-translations-search" @keyup.enter="load()" />
        <select v-model="status" class="rounded-lg border border-admin-line/20 bg-admin-sunken/40 px-3 py-2 text-sm text-admin-fg" data-testid="content-translations-status" @change="load()">
          <option value="">All</option>
          <option value="DONE">Translated</option>
          <option value="PENDING">Waiting</option>
          <option value="FAILED">Could not be translated</option>
        </select>
        <button type="button" class="rounded-lg border border-admin-line/20 px-3 py-2 text-xs font-semibold text-admin-muted hover:bg-admin-sunken/60" data-testid="content-translations-reload" @click="load()">Search</button>
      </div>
      <div v-if="machineConfigured && (pending || failed)" class="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" class="rounded-lg border border-admin-line/20 px-3 py-2 text-xs font-semibold text-admin-muted hover:bg-admin-sunken/60 disabled:opacity-50" :disabled="retryingAll" data-testid="content-translations-retry-all" @click="retryAll">
          <span v-if="retryingAll">Asking the machine...</span><span v-else>Try all of them again</span>
        </button>
        <label v-if="untranslated.length" class="flex items-center gap-2 text-xs text-admin-muted">
          <input type="checkbox" class="h-4 w-4 rounded border-admin-line/40" :checked="allSelected" data-testid="content-translations-select-all" @change="toggleAll" />
          <span>Select all shown</span>
        </label>
        <button v-if="selected.length" type="button" class="rounded-lg bg-admin-accent px-3 py-2 text-xs font-semibold text-admin-accent-fg disabled:opacity-50" :disabled="batchRunning" data-testid="content-translations-retry-selected" @click="retrySelected">
          <span v-if="batchRunning">Asking the machine...</span><span v-else>Try the selected again</span>
          <span> ({{ batchRunning ? batchLeft : selected.length }})</span>
        </button>
        <p v-if="retryAllNote" class="text-xs text-admin-subtle" data-testid="content-translations-retry-all-note">{{ retryAllNote }}</p>
      </div>
      <p v-if="loadError" class="mt-3 text-xs text-red-500" role="alert" data-testid="content-translations-load-error">{{ loadError }}</p>
    </div>

    <p v-if="loading" class="py-6 text-center text-sm text-admin-subtle">Loading...</p>
    <p v-else-if="!entries.length" class="py-6 text-center text-sm text-admin-subtle" data-testid="content-translations-empty">Nothing to show.</p>
    <ul v-else class="divide-y divide-admin-line/10 rounded-xl border border-admin-line/20 bg-admin-surface" data-testid="content-translations-list">
      <li v-for="(r, index) in entries" :key="r.id" class="flex flex-wrap items-start justify-between gap-3 px-4 py-3">
        <input v-if="!r.translation && machineConfigured" v-model="selected" type="checkbox" :value="r.id" class="mt-1 h-4 w-4 shrink-0 rounded border-admin-line/40" :disabled="batchRunning" :aria-label="tr('Select this text')" :data-testid="`content-translation-select-${index}`" />
        <div class="min-w-0 flex-1">
          <p class="line-clamp-3 break-words text-sm text-admin-fg" data-no-translate>{{ r.source }}</p>
          <p v-if="r.translation" class="mt-0.5 line-clamp-3 break-words text-sm text-admin-muted" data-no-translate>{{ r.translation }}</p>
          <p v-else-if="r.status === 'FAILED'" class="mt-0.5 text-xs font-semibold text-red-500">Could not be translated</p>
          <p v-else class="mt-0.5 text-xs font-semibold text-amber-500">Waiting for the machine</p>
          <p v-if="retryErrors[r.id]" class="mt-0.5 break-words text-xs text-red-500" role="alert" :data-testid="`content-translation-retry-error-${index}`">{{ retryErrors[r.id] }}</p>
          <p v-if="r.translation && r.origin === 'ADMIN'" class="mt-0.5 text-[11px] text-admin-subtle">Typed here</p>
          <p v-else-if="r.translation" class="mt-0.5 text-[11px] text-admin-subtle">By machine</p>
        </div>
        <div class="flex shrink-0 flex-col items-stretch gap-2">
          <button type="button" class="rounded-lg border border-admin-line/20 px-3 py-1.5 text-xs font-semibold text-admin-muted hover:bg-admin-sunken/60" :data-testid="`content-translation-edit-${index}`" @click="open(r)">
            <span v-if="r.translation">Edit</span><span v-else>Translate</span>
          </button>
          <button v-if="!r.translation && machineConfigured" type="button" class="rounded-lg border border-admin-line/20 px-3 py-1.5 text-xs font-semibold text-admin-muted hover:bg-admin-sunken/60 disabled:opacity-50" :disabled="retrying === r.id || batchRunning" :data-testid="`content-translation-retry-${index}`" @click="retry(r)">
            <span v-if="retrying === r.id">Asking...</span><span v-else>Try again</span>
          </button>
        </div>
      </li>
    </ul>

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

async function load(quiet = false) {
  // A quiet reload (the machine finished some) does not blank the list.
  if (!quiet) loading.value = true
  loadError.value = ''
  try {
    const list = await translationsApi.content(LOCALE, status.value, q.value)
    entries.value = list.entries
    selected.value = selected.value.filter((id) => list.entries.some((e) => e.id === id && !e.translation))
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
const selected = ref<string[]>([])
const batchRunning = ref(false)
const batchLeft = ref(0)
const untranslated = computed(() => entries.value.filter((e) => !e.translation))
const allSelected = computed(() => untranslated.value.length > 0 && untranslated.value.every((e) => selected.value.includes(e.id)))

function toggleAll() {
  selected.value = allSelected.value ? [] : untranslated.value.map((e) => e.id)
}

async function retrySelected() {
  const batch = entries.value.filter((e) => selected.value.includes(e.id) && !e.translation)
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
    selected.value = entries.value.filter((e) => !e.translation && selected.value.includes(e.id)).map((e) => e.id)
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
  } catch (e: any) {
    saveError.value = e?.response?.data?.message || tr('Could not save the translation.')
  } finally {
    saving.value = false
  }
}

onMounted(() => load())
</script>
