<template>
  <!-- The agreements a buyer signs on a property order. A version is never edited: a change is a
       new version, and one version of each kind is the one in use. Orders keep the text they signed. -->
  <section class="rounded-xl border border-admin-line/20 bg-admin-surface p-4" data-testid="agreement-templates-card">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p class="text-sm font-semibold text-admin-fg">Agreements buyers sign</p>
        <p class="mt-1 text-xs text-admin-subtle">Each kind of agreement has versions. The one marked "In use" is given to new orders; an order keeps the version it was signed with. To change the text, write a new version.</p>
      </div>
      <button type="button" class="rounded-lg bg-admin-accent px-3 py-2 text-sm font-semibold text-admin-accent-fg" data-testid="template-new" @click="openNew(null)">New agreement</button>
    </div>

    <p v-if="error" class="mt-3 text-xs text-red-500" role="alert" data-testid="templates-error">{{ error }}</p>

    <!-- Every version of every kind, in the shared table: kind by kind, the newest version first. -->
    <DataTable
      class="mt-3"
      :columns="columns"
      :rows="rows"
      :loading="loading"
      :empty-text="tr('No agreements yet.')"
      :row-test-id="(r) => `template-${r.id}`"
      min-width="56rem"
      data-testid="templates-table"
    >
      <template #cell-version="{ row }"><span class="font-semibold text-admin-fg">{{ row.version }}</span></template>
      <template #cell-active="{ row }">
        <span v-if="row.active" class="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-600">In use</span>
        <span v-else>—</span>
      </template>
      <template #cell-actions="{ row }">
        <div class="flex flex-wrap items-center justify-end gap-2">
          <button type="button" class="rounded-lg border border-admin-line/30 px-3 py-1.5 text-xs font-medium text-admin-muted hover:text-admin-fg" :data-testid="`template-read-${row.id}`" @click="reading = row">Read</button>
          <button v-if="!row.active" type="button" class="rounded-lg border border-admin-line/30 px-3 py-1.5 text-xs font-semibold text-admin-fg hover:bg-admin-nav/10 disabled:opacity-50" :disabled="busyId === row.id" :data-testid="`template-use-${row.id}`" @click="setActive(row, true)">Use this version</button>
          <button v-else type="button" class="rounded-lg border border-red-500/40 px-3 py-1.5 text-xs font-semibold text-admin-danger hover:bg-red-500/10 disabled:opacity-50" :disabled="busyId === row.id" :data-testid="`template-stop-${row.id}`" @click="setActive(row, false)">Stop using</button>
          <!-- On the version a new one starts from: the one in use, else the newest. -->
          <button v-if="startsNew.has(row.id)" type="button" class="rounded-lg border border-admin-line/30 px-3 py-1.5 text-xs font-semibold text-admin-fg hover:bg-admin-nav/10" :data-testid="`template-version-${row.type}`" @click="openNew(row)">Write a new version</button>
        </div>
      </template>
    </DataTable>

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
import DataTable from '@/shared/components/DataTable.vue'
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

/** One group per kind of agreement, newest version first; a new version starts from the one in use, else the newest. */
const groups = computed(() => {
  const byType = new Map<string, Template[]>()
  for (const t of templates.value) byType.set(t.type, [...(byType.get(t.type) || []), t])
  return [...byType.values()].map((list) => {
    const versions = [...list].sort((a, b) => b.version - a.version)
    return { versions, latest: versions.find((v) => v.active) || versions[0] }
  })
})
const rows = computed(() => groups.value.flatMap((g) => g.versions))
const startsNew = computed(() => new Set(groups.value.map((g) => g.latest.id)))
const columns = computed(() => [
  { key: 'type', label: tr('Kind of agreement'), value: (t: Template) => tr(typeLabel(t.type)), filter: 'select' },
  { key: 'version', label: tr('Version') },
  { key: 'title', label: tr('Title') },
  { key: 'active', label: tr('In use'), value: (t: Template) => (t.active ? tr('In use') : '') },
  { key: 'issueTrigger', label: tr('When the buyer is given it'), value: (t: Template) => tr(triggerLabel(t.issueTrigger)) },
  { key: 'appliesTo', label: tr('Which orders'), value: (t: Template) => tr(appliesLabel(t.appliesTo)) },
  { key: 'blocksCompletion', label: tr('Must be signed'), value: (t: Template) => (t.blocksCompletion ? tr('must be signed before the sale completes') : '') },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])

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
