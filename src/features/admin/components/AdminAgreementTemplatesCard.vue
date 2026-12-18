<template>
  <!-- The agreements a buyer signs on a property order. A version is never edited: a change is a
       new version, and one version of each kind is the one in use. Orders keep the text they signed. -->
  <section class="rounded-xl border border-admin-line/20 bg-admin-surface p-4" data-testid="agreement-templates-card">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p class="text-sm font-semibold text-admin-fg">{{ $tr('Agreements buyers sign') }}</p>
        <p class="mt-1 text-xs text-admin-subtle">{{ $tr('Each kind of agreement has versions. The one marked "In use" is given to new orders; an order keeps the version it was signed with. To change the text, write a new version.') }}</p>
      </div>
      <button type="button" class="rounded-lg bg-admin-accent px-3 py-2 text-sm font-semibold text-admin-accent-fg" data-testid="template-new" @click="openNew(null)">{{ $tr('New agreement') }}</button>
    </div>

    <p v-if="error" class="mt-3 text-xs text-red-500" role="alert" data-testid="templates-error">{{ error }}</p>
    <p v-if="!loading && !groups.length && !error" class="mt-3 text-sm text-admin-subtle" data-testid="templates-empty">{{ $tr('No agreements yet.') }}</p>

    <div v-for="g in groups" :key="g.type" class="mt-4 rounded-lg border border-admin-line/15 p-3" :data-testid="`template-group-${g.type}`">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <p class="text-sm font-semibold text-admin-fg">{{ $tr(typeLabel(g.type)) }}</p>
        <button type="button" class="text-xs font-semibold text-admin-nav hover:underline" :data-testid="`template-version-${g.type}`" @click="openNew(g.latest)">{{ $tr('Write a new version') }}</button>
      </div>
      <ul class="mt-2 divide-y divide-admin-line/10">
        <li v-for="t in g.versions" :key="t.id" class="flex flex-wrap items-center justify-between gap-2 py-2" :data-testid="`template-${t.id}`">
          <div class="min-w-0">
            <p class="text-sm text-admin-fg">
              <span class="font-semibold">{{ $tr('Version') }} {{ t.version }}</span> · {{ t.title }}
              <span v-if="t.active" class="ml-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-600">{{ $tr('In use') }}</span>
            </p>
            <p class="text-xs text-admin-subtle">{{ $tr(triggerLabel(t.issueTrigger)) }} · {{ $tr(appliesLabel(t.appliesTo)) }}<span v-if="t.blocksCompletion"> · {{ $tr('must be signed before the sale completes') }}</span></p>
          </div>
          <div class="flex items-center gap-2">
            <button type="button" class="rounded-lg border border-admin-line/30 px-3 py-1.5 text-xs font-medium text-admin-muted hover:text-admin-fg" :data-testid="`template-read-${t.id}`" @click="reading = t">{{ $tr('Read') }}</button>
            <button v-if="!t.active" type="button" class="rounded-lg border border-admin-line/30 px-3 py-1.5 text-xs font-semibold text-admin-fg hover:bg-admin-nav/10 disabled:opacity-50" :disabled="busyId === t.id" :data-testid="`template-use-${t.id}`" @click="setActive(t, true)">{{ $tr('Use this version') }}</button>
            <button v-else type="button" class="rounded-lg border border-red-500/40 px-3 py-1.5 text-xs font-semibold text-admin-danger hover:bg-red-500/10 disabled:opacity-50" :disabled="busyId === t.id" :data-testid="`template-stop-${t.id}`" @click="setActive(t, false)">{{ $tr('Stop using') }}</button>
          </div>
        </li>
      </ul>
    </div>

    <PopUp v-if="reading" :title="`${reading.title} · ${tr('Version')} ${reading.version}`" tone="admin" size="lg" testid="template-read-popup" @close="reading = null">
      <pre class="max-h-[65vh] overflow-y-auto whitespace-pre-wrap break-words rounded-lg bg-admin-field/5 p-3 text-sm text-admin-fg">{{ reading.body }}</pre>
    </PopUp>

    <PopUp v-if="draft" :title="draft.fromVersion ? tr('Write a new version') : tr('New agreement')" tone="admin" size="lg" testid="template-form-popup" :closeable="!saving" @close="draft = null">
      <form class="space-y-3" novalidate data-testid="template-form" @submit.prevent="save">
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label class="text-xs text-admin-subtle">{{ tr('Kind of agreement') }}
            <select v-model="draft.type" :disabled="!!draft.fromVersion" class="mt-1 block w-full rounded-lg border border-admin-line/30 bg-transparent px-3 py-2 text-sm text-admin-fg" data-testid="template-type">
              <option v-for="(label, value) in TYPES" :key="value" :value="value">{{ tr(label) }}</option>
            </select>
          </label>
          <label class="text-xs text-admin-subtle">{{ tr('Title') }}
            <input v-model="draft.title" type="text" maxlength="255" class="mt-1 block w-full rounded-lg border border-admin-line/30 bg-transparent px-3 py-2 text-sm text-admin-fg" data-testid="template-title" />
          </label>
          <label class="text-xs text-admin-subtle">{{ tr('When the buyer is given it') }}
            <select v-model="draft.issueTrigger" class="mt-1 block w-full rounded-lg border border-admin-line/30 bg-transparent px-3 py-2 text-sm text-admin-fg" data-testid="template-trigger">
              <option v-for="(label, value) in TRIGGERS" :key="value" :value="value">{{ tr(label) }}</option>
            </select>
          </label>
          <label class="text-xs text-admin-subtle">{{ tr('Which orders') }}
            <select v-model="draft.appliesTo" class="mt-1 block w-full rounded-lg border border-admin-line/30 bg-transparent px-3 py-2 text-sm text-admin-fg" data-testid="template-applies">
              <option v-for="(label, value) in APPLIES" :key="value" :value="value">{{ tr(label) }}</option>
            </select>
          </label>
        </div>
        <label class="block text-xs text-admin-subtle">{{ tr('Text of the agreement') }}
          <textarea v-model="draft.body" rows="12" class="mt-1 block w-full rounded-lg border border-admin-line/30 bg-transparent px-3 py-2 font-mono text-xs text-admin-fg" data-testid="template-body" />
        </label>
        <label class="flex items-center gap-2 text-sm text-admin-fg">
          <input v-model="draft.blocksCompletion" type="checkbox" class="h-4 w-4 accent-primary-500" /> {{ tr('The sale cannot complete until it is signed') }}
        </label>
        <label class="flex items-center gap-2 text-sm text-admin-fg">
          <input v-model="draft.activate" type="checkbox" class="h-4 w-4 accent-primary-500" data-testid="template-activate" /> {{ tr('Use it for new orders straight away') }}
        </label>
        <p v-if="saveError" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert" data-testid="template-save-error">{{ saveError }}</p>
        <div class="flex justify-end gap-2">
          <button type="button" class="rounded-lg border border-admin-line/30 px-4 py-2 text-sm text-admin-muted" :disabled="saving" @click="draft = null">{{ tr('Cancel') }}</button>
          <button type="submit" class="rounded-lg bg-admin-accent px-4 py-2 text-sm font-semibold text-admin-accent-fg disabled:opacity-50" :disabled="saving" data-testid="template-save">{{ saving ? tr('Saving…') : tr('Save the version') }}</button>
        </div>
      </form>
    </PopUp>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import api from '@/shared/api/client'
import PopUp from '@/shared/components/PopUp.vue'
import { tr } from '@/i18n/autoText'

interface Template {
  id: string
  type: string
  version: number
  title: string
  body: string
  issueTrigger: string
  appliesTo: string
  blocksCompletion: boolean
  active: boolean
}

const TYPES: Record<string, string> = {
  PROMISE_TO_PURCHASE: 'Promise to purchase',
  SALE_AGREEMENT: 'Sale agreement',
  FINANCING_ACKNOWLEDGEMENT: 'Financing acknowledgement',
  RESERVATION_DEPOSIT_TERMS: 'Reservation deposit terms',
  HANDOVER_AGREEMENT: 'Handover agreement',
  OTHER: 'Other agreement'
}
const TRIGGERS: Record<string, string> = {
  ORDER_CREATION: 'When the order is placed',
  SELLER_ACCEPTANCE: 'When the seller accepts',
  FINANCING_APPROVAL: 'When the bank approves the loan',
  MANUAL: 'Only when an admin issues it'
}
const APPLIES: Record<string, string> = { ALL: 'Every order', CASH_ONLY: 'Cash orders only', FINANCED_ONLY: 'Orders with a bank loan only' }
const typeLabel = (x: string) => TYPES[x] || x
const triggerLabel = (x: string) => TRIGGERS[x] || x
const appliesLabel = (x: string) => APPLIES[x] || x

const templates = ref<Template[]>([])
const loading = ref(true)
const error = ref('')
const busyId = ref('')
const reading = ref<Template | null>(null)

/** One block per kind of agreement, newest version first. */
const groups = computed(() => {
  const byType = new Map<string, Template[]>()
  for (const t of templates.value) byType.set(t.type, [...(byType.get(t.type) || []), t])
  return [...byType.entries()].map(([type, list]) => {
    const versions = [...list].sort((a, b) => b.version - a.version)
    return { type, versions, latest: versions.find((v) => v.active) || versions[0] }
  })
})

async function load() {
  loading.value = true
  error.value = ''
  try {
    templates.value = (await api.get<Template[]>('/admin/agreement-templates')).data || []
  } catch (e: any) {
    error.value = e?.response?.data?.message || tr('The agreements could not be loaded.')
  } finally {
    loading.value = false
  }
}

async function setActive(t: Template, active: boolean) {
  busyId.value = t.id
  error.value = ''
  try {
    await api.post(`/admin/agreement-templates/${t.id}/${active ? 'activate' : 'deactivate'}`)
    await load()
  } catch (e: any) {
    error.value = e?.response?.data?.message || tr('The change could not be saved.')
  } finally {
    busyId.value = ''
  }
}

interface Draft {
  type: string
  title: string
  body: string
  issueTrigger: string
  appliesTo: string
  blocksCompletion: boolean
  activate: boolean
  /** Set when this is a new version of an existing agreement: its kind cannot change. */
  fromVersion: number | null
}
const draft = ref<Draft | null>(null)
const saving = ref(false)
const saveError = ref('')

/** A new version starts from the text in use, so only what changes has to be typed. */
function openNew(from: Template | null) {
  saveError.value = ''
  draft.value = from
    ? { type: from.type, title: from.title, body: from.body, issueTrigger: from.issueTrigger, appliesTo: from.appliesTo, blocksCompletion: from.blocksCompletion, activate: false, fromVersion: from.version }
    : { type: 'OTHER', title: '', body: '', issueTrigger: 'MANUAL', appliesTo: 'ALL', blocksCompletion: false, activate: false, fromVersion: null }
}

async function save() {
  const d = draft.value
  if (!d) return
  if (!d.title.trim() || !d.body.trim()) {
    saveError.value = tr('Give the agreement a title and its text.')
    return
  }
  saving.value = true
  saveError.value = ''
  try {
    await api.post('/admin/agreement-templates', {
      type: d.type,
      title: d.title.trim(),
      body: d.body,
      issueTrigger: d.issueTrigger,
      appliesTo: d.appliesTo,
      blocksCompletion: d.blocksCompletion,
      activate: d.activate
    })
    draft.value = null
    await load()
  } catch (e: any) {
    saveError.value = e?.response?.data?.message || tr('The version could not be saved.')
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>
