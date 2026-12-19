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
        <input v-model.trim="q" type="search" placeholder="Search English or Amharic" class="min-w-0 flex-1 rounded-lg border border-admin-line/20 bg-admin-sunken/40 px-3 py-2 text-sm text-admin-fg" data-testid="content-translations-search" @keyup.enter="load" />
        <select v-model="status" class="rounded-lg border border-admin-line/20 bg-admin-sunken/40 px-3 py-2 text-sm text-admin-fg" data-testid="content-translations-status" @change="load">
          <option value="">All</option>
          <option value="DONE">Translated</option>
          <option value="PENDING">Waiting</option>
          <option value="FAILED">Could not be translated</option>
        </select>
        <button type="button" class="rounded-lg border border-admin-line/20 px-3 py-2 text-xs font-semibold text-admin-muted hover:bg-admin-sunken/60" data-testid="content-translations-reload" @click="load">Search</button>
      </div>
      <p v-if="loadError" class="mt-3 text-xs text-red-500" role="alert" data-testid="content-translations-load-error">{{ loadError }}</p>
    </div>

    <p v-if="loading" class="py-6 text-center text-sm text-admin-subtle">Loading...</p>
    <p v-else-if="!entries.length" class="py-6 text-center text-sm text-admin-subtle" data-testid="content-translations-empty">Nothing to show.</p>
    <ul v-else class="divide-y divide-admin-line/10 rounded-xl border border-admin-line/20 bg-admin-surface" data-testid="content-translations-list">
      <li v-for="(r, index) in entries" :key="r.id" class="flex flex-wrap items-start justify-between gap-3 px-4 py-3">
        <div class="min-w-0 flex-1">
          <p class="line-clamp-3 break-words text-sm text-admin-fg" data-no-translate>{{ r.source }}</p>
          <p v-if="r.translation" class="mt-0.5 line-clamp-3 break-words text-sm text-admin-muted" data-no-translate>{{ r.translation }}</p>
          <p v-else-if="r.status === 'FAILED'" class="mt-0.5 text-xs font-semibold text-red-500">Could not be translated</p>
          <p v-else class="mt-0.5 text-xs font-semibold text-amber-500">Waiting for the machine</p>
          <p v-if="r.translation && r.origin === 'ADMIN'" class="mt-0.5 text-[11px] text-admin-subtle">Typed here</p>
          <p v-else-if="r.translation" class="mt-0.5 text-[11px] text-admin-subtle">By machine</p>
        </div>
        <button type="button" class="shrink-0 rounded-lg border border-admin-line/20 px-3 py-1.5 text-xs font-semibold text-admin-muted hover:bg-admin-sunken/60" :data-testid="`content-translation-edit-${index}`" @click="open(r)">
          <span v-if="r.translation">Edit</span><span v-else>Translate</span>
        </button>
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
import { onMounted, ref } from 'vue'
import PopUp from '@/shared/components/PopUp.vue'
import { tr } from '@/i18n/autoText'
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

async function load() {
  loading.value = true
  loadError.value = ''
  try {
    const list = await translationsApi.content(LOCALE, status.value, q.value)
    entries.value = list.entries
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

const editing = ref<ContentTranslation | null>(null)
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

onMounted(load)
</script>
