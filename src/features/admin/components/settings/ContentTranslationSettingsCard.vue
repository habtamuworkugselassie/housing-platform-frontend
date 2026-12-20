<template>
  <!-- How typed content is translated: the languages, when the machine is asked, and which kinds
       of text. All of it is set here; none of it is fixed in the code. -->
  <section class="space-y-4 rounded-xl border border-admin-line/20 bg-admin-surface p-4" data-testid="content-translation-settings">
    <div>
      <p class="text-sm font-semibold text-admin-fg">How content is translated</p>
      <p class="mt-1 text-xs text-admin-subtle">Choose the languages, when the machine translates, and which fields of which records it translates. A change takes effect at once.</p>
    </div>
    <p v-if="loadError" class="text-xs text-red-500" role="alert" data-testid="content-settings-load-error">{{ loadError }}</p>

    <form v-if="settings" class="space-y-3" @submit.prevent="saveSettings">
      <div>
        <p class="text-xs font-semibold uppercase tracking-wide text-admin-subtle">Languages</p>
        <ul class="mt-2 space-y-2">
          <li v-for="(l, index) in settings.languages" :key="index" class="flex flex-wrap items-center gap-2">
            <input v-model.trim="l.code" placeholder="Code, for example om" aria-label="Language code" class="w-40 rounded-lg border border-admin-line/20 bg-admin-sunken/40 px-3 py-2 text-sm text-admin-fg" :data-testid="`content-language-code-${index}`" data-no-translate />
            <input v-model.trim="l.name" placeholder="Name, for example Afaan Oromo" aria-label="Language name" class="min-w-0 flex-1 rounded-lg border border-admin-line/20 bg-admin-sunken/40 px-3 py-2 text-sm text-admin-fg" :data-testid="`content-language-name-${index}`" />
            <button type="button" class="rounded-lg border border-admin-line/20 px-3 py-2 text-xs font-semibold text-admin-muted hover:bg-admin-sunken/60 disabled:opacity-40" :disabled="settings.languages.length < 2" :data-testid="`content-language-remove-${index}`" @click="settings.languages.splice(index, 1)">Remove</button>
          </li>
        </ul>
        <button type="button" class="mt-2 rounded-lg border border-admin-line/20 px-3 py-1.5 text-xs font-semibold text-admin-muted hover:bg-admin-sunken/60" data-testid="content-language-add" @click="settings.languages.push({ code: '', name: '' })">Add a language</button>
        <p class="mt-2 text-[11px] text-admin-subtle">A new language is translated for the apps and the pages as soon as they offer it to readers.</p>
      </div>
      <label class="flex items-start gap-2 text-sm text-admin-fg">
        <input v-model="settings.translateOnSave" type="checkbox" class="mt-1" data-testid="content-on-save" />
        <span>Translate a record as soon as it is created or edited</span>
      </label>
      <label class="flex items-start gap-2 text-sm text-admin-fg">
        <input v-model="settings.translateOnRead" type="checkbox" class="mt-1" data-testid="content-on-read" />
        <span>Translate text that has no translation yet while the page is loading, so the first reader already sees it</span>
      </label>
      <p v-if="saveError" class="text-sm text-red-500" role="alert" data-testid="content-settings-error">{{ saveError }}</p>
      <p v-if="saved" class="text-xs font-medium text-emerald-600" data-testid="content-settings-saved">Saved.</p>
      <div class="flex flex-wrap gap-2">
        <button type="submit" class="rounded-lg bg-admin-accent px-4 py-2 text-sm font-semibold text-admin-accent-fg disabled:opacity-50" :disabled="saving" data-testid="content-settings-save">
          <span v-if="saving">Saving...</span><span v-else>Save</span>
        </button>
        <button type="button" class="rounded-lg border border-admin-line/20 px-3 py-2 text-xs font-semibold text-admin-muted hover:bg-admin-sunken/60 disabled:opacity-50" :disabled="running" data-testid="content-run" @click="run">Translate everything that is switched on now</button>
      </div>
      <p class="rounded-lg bg-admin-sunken/40 px-3 py-2 text-xs text-admin-muted" data-testid="content-automatic">It works by itself: what a visitor reads on a public page in Amharic is translated as it is read, and the machine goes on in the background until nothing is left. There is no button to press.</p>
      <p v-if="progress.waiting !== null" class="text-sm text-admin-fg" data-testid="content-progress">
        <span class="font-bold">{{ progress.waiting }}</span> <span class="text-admin-subtle">waiting for the machine,</span> <span class="font-bold">{{ progress.translated }}</span> <span class="text-admin-subtle">translated,</span> <span class="font-bold">{{ progress.failed }}</span> <span class="text-admin-subtle">could not be translated</span>
      </p>
      <p v-if="progress.waiting" class="text-xs text-admin-subtle" data-testid="content-run-note">The machine keeps translating until none is left. These counts and the list below update by themselves.</p>
      <p v-else-if="asked && progress.waiting === 0" class="text-xs text-admin-subtle" data-testid="content-run-note">Nothing is waiting: everything seen so far is translated.</p>
      <p v-if="runNote" class="text-xs text-red-500" role="alert" data-testid="content-run-error">{{ runNote }}</p>
    </form>

    <div v-if="fields.length" class="border-t border-admin-line/10 pt-4">
      <p class="text-xs font-semibold uppercase tracking-wide text-admin-subtle">What is translated</p>
      <p class="mt-1 text-xs text-admin-subtle">Every text field of every kind of record is listed here, read from the system itself: a new kind of record or a new field appears by itself. Sentences on public pages are translated without switching anything on. Switch a field on to also translate its single words (a city, a one-word title) and everything it holds ahead of the first reader.</p>
      <div class="mt-3 flex flex-wrap items-center gap-3">
        <input v-model.trim="q" type="search" placeholder="Search a record or a field" class="min-w-0 flex-1 rounded-lg border border-admin-line/20 bg-admin-sunken/40 px-3 py-2 text-sm text-admin-fg" data-testid="content-fields-search" />
        <label class="flex items-center gap-2 text-xs font-medium text-admin-muted"><input v-model="onlyOn" type="checkbox" data-testid="content-fields-only-on" /> Switched on only</label>
      </div>
      <p v-if="!groups.length" class="py-4 text-center text-sm text-admin-subtle" data-testid="content-fields-empty">Nothing to show.</p>
      <div v-else class="mt-2 divide-y divide-admin-line/10" data-testid="content-fields">
        <details v-for="g in groups" :key="g.record" :open="!!q || onlyOn || g.on > 0" class="py-2" :data-testid="`content-record-${g.record}`">
          <summary class="cursor-pointer text-sm font-semibold text-admin-fg">
            <span data-no-translate>{{ g.record }}</span>
            <span class="ml-2 text-xs font-normal text-admin-subtle"><span data-no-translate>{{ g.on }} / {{ g.fields.length }}</span> <span>fields switched on</span></span>
          </summary>
          <ul class="mt-1">
            <li v-for="f in g.fields" :key="f.name" class="flex items-center justify-between gap-3 py-1.5 pl-4">
              <p class="min-w-0 flex-1 break-words text-sm text-admin-fg" data-no-translate>{{ f.field }}</p>
              <label class="flex shrink-0 items-center gap-2 text-xs font-medium text-admin-muted">
                <input type="checkbox" :checked="f.enabled" :disabled="busyField === f.name" :data-testid="`content-field-${f.name}`" @change="toggle(f, ($event.target as HTMLInputElement).checked)" />
                <span v-if="f.enabled">Translated</span><span v-else>Left as written</span>
              </label>
            </li>
          </ul>
        </details>
      </div>
      <p v-if="fieldError" class="mt-2 text-xs text-red-500" role="alert" data-testid="content-field-error">{{ fieldError }}</p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { tr } from '@/i18n/autoText'
import { contentProgress, stopContentProgress, watchContentProgress } from '../../contentTranslationProgress'
import { translationsApi, type ContentField, type ContentTranslationSettings } from '../../translations.api'

const settings = ref<ContentTranslationSettings | null>(null)
const fields = ref<ContentField[]>([])
const loadError = ref('')
const saving = ref(false)
const saved = ref(false)
const saveError = ref('')
const running = ref(false)
const runNote = ref('')
const asked = ref(false)
const progress = contentProgress
/** After a run or a switch the server fills the queue a moment later: keep counting meanwhile. */
const AFTER_A_CHANGE_MS = 60000
const busyField = ref('')
const fieldError = ref('')
const q = ref('')
const onlyOn = ref(false)

/** The fields by kind of record: "Property.title" is the field "title" of the record "Property". */
const groups = computed(() => {
  const needle = q.value.toLowerCase()
  const byRecord = new Map<string, { name: string; field: string; enabled: boolean }[]>()
  for (const f of fields.value) {
    if (onlyOn.value && !f.enabled) continue
    if (needle && !f.name.toLowerCase().includes(needle)) continue
    const dot = f.name.indexOf('.')
    const record = dot < 0 ? f.name : f.name.slice(0, dot)
    const list = byRecord.get(record) || []
    list.push({ name: f.name, field: dot < 0 ? f.name : f.name.slice(dot + 1), enabled: f.enabled })
    byRecord.set(record, list)
  }
  return [...byRecord.entries()]
    .map(([record, list]) => ({ record, fields: list.sort((a, b) => a.field.localeCompare(b.field)), on: list.filter((f) => f.enabled).length }))
    .sort((a, b) => Number(b.on > 0) - Number(a.on > 0) || a.record.localeCompare(b.record))
})

async function load() {
  loadError.value = ''
  try {
    const [s, f] = await Promise.all([translationsApi.contentSettings(), translationsApi.contentFields()])
    settings.value = s
    fields.value = f
  } catch (e: any) {
    loadError.value = e?.response?.data?.message || tr('Could not load the translation settings.')
  }
}

async function saveSettings() {
  if (!settings.value) return
  saving.value = true
  saved.value = false
  saveError.value = ''
  try {
    settings.value = await translationsApi.saveContentSettings(settings.value)
    saved.value = true
  } catch (e: any) {
    saveError.value = e?.response?.data?.message || tr('Could not save the translation settings.')
  } finally {
    saving.value = false
  }
}

async function run() {
  running.value = true
  runNote.value = ''
  try {
    const waiting = await translationsApi.runContentTranslation()
    if (typeof waiting === 'number') progress.waiting = waiting
    asked.value = true
    watchContentProgress(AFTER_A_CHANGE_MS)
  } catch (e: any) {
    runNote.value = e?.response?.data?.message || tr('Could not ask the machine.')
  } finally {
    running.value = false
  }
}

async function toggle(field: { name: string }, enabled: boolean) {
  busyField.value = field.name
  fieldError.value = ''
  try {
    const next = await translationsApi.setContentField(field.name, enabled)
    fields.value = fields.value.map((f) => (f.name === next.name ? next : f))
    if (next.enabled) watchContentProgress(AFTER_A_CHANGE_MS)
  } catch (e: any) {
    fieldError.value = e?.response?.data?.message || tr('Could not change this kind of text.')
    fields.value = [...fields.value]
  } finally {
    busyField.value = ''
  }
}

onMounted(() => {
  void load()
  watchContentProgress()
})
onUnmounted(stopContentProgress)
</script>
