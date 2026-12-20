<template>
  <AdminLayout>
    <div class="space-y-6">
      <div>
        <h1 class="text-2xl font-bold text-admin-fg sm:text-3xl">{{ $t('admin.seed.title') }}</h1>
        <p class="mt-2 text-sm text-admin-subtle">{{ $t('admin.seed.subtitle') }}</p>
      </div>

      <p v-if="error" class="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{{ error }}</p>
      <p v-if="notice" class="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status" data-testid="notice">{{ notice }}</p>

      <!-- Real data: the confirmed sponsors -->
      <section class="rounded-xl border border-admin-line/20 bg-admin-surface p-4" data-testid="confirmed">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <h2 class="text-lg font-bold text-admin-fg">{{ $t('admin.seed.confirmed.title') }}</h2>
            <p class="mt-1 text-xs text-admin-subtle">{{ $t('admin.seed.confirmed.help') }}</p>
            <p v-if="status" class="mt-2 text-sm font-semibold text-admin-fg" data-testid="confirmed-summary">{{ $t('admin.seed.confirmed.summary', { loaded: status.loaded, companies: status.companies }) }}</p>
          </div>
          <button type="button" class="rounded-lg bg-admin-accent px-3 py-2 text-sm font-semibold text-admin-accent-fg disabled:opacity-60" :disabled="!!busy" data-testid="confirmed-load" @click="loadConfirmed">
            {{ busy === 'confirmed' ? $t('admin.seed.confirmed.loading') : $t('admin.seed.confirmed.load') }}
          </button>
        </div>
        <label class="mt-3 flex items-start gap-2 text-sm text-admin-fg">
          <input v-model="approve" type="checkbox" class="mt-1" data-testid="confirmed-approve" />
          <span>{{ $t('admin.seed.confirmed.approve') }}<span class="block text-xs text-admin-subtle">{{ $t('admin.seed.confirmed.approveHelp') }}</span></span>
        </label>
        <div class="mt-3 rounded-lg bg-admin-line/5 p-3" data-testid="confirmed-excel">
          <p class="text-sm font-semibold text-admin-fg">{{ $t('admin.seed.confirmed.excelTitle') }}</p>
          <p class="mt-1 text-xs text-admin-subtle">{{ $t('admin.seed.confirmed.excelHelp') }}</p>
          <div class="mt-2 flex flex-wrap items-end gap-3">
            <button type="button" class="rounded-lg border border-admin-line/30 px-3 py-2 text-sm font-semibold text-admin-fg disabled:opacity-60" :disabled="!!busy" data-testid="confirmed-template" @click="downloadTemplate">{{ $t('admin.seed.confirmed.template') }}</button>
            <label class="text-xs text-admin-subtle">{{ $t('admin.seed.confirmed.chooseFile') }}
              <input ref="fileInput" type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" class="mt-1 block text-sm text-admin-fg" data-testid="confirmed-file" @change="pickFile" />
            </label>
            <button type="button" class="rounded-lg bg-admin-accent px-3 py-2 text-sm font-semibold text-admin-accent-fg disabled:opacity-60" :disabled="!!busy || !excel" data-testid="confirmed-upload" @click="uploadExcel">{{ $t('admin.seed.confirmed.upload') }}</button>
          </div>
        </div>
        <!-- The shared table (shared/components/DataTable.vue): the whole list is loaded, so it
             searches, sorts, filters and pages in the browser. -->
        <DataTable
          v-if="status"
          class="mt-3"
          :columns="companyColumns"
          :rows="status.details"
          :row-id="(c) => c.key"
          :row-test-id="(c) => `company-${c.key}`"
        >
          <template #cell-name="{ row }"><span class="font-semibold text-admin-fg">{{ row.name || row.key }}</span></template>
          <template #cell-state="{ row }">
            <span v-if="!row.seed" class="text-xs text-admin-subtle">{{ $t('admin.seed.confirmed.notIdentified') }}</span>
            <span v-else-if="row.loaded" class="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">{{ $t('admin.seed.confirmed.loaded') }}<template v-if="row.organizationStatus && row.organizationStatus !== 'APPROVED'"> · {{ row.organizationStatus }}</template></span>
            <span v-else class="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">{{ $t('admin.seed.confirmed.notLoaded') }}</span>
          </template>
          <template #cell-tier="{ row }">{{ row.tier || '—' }}</template>
          <template #cell-reservation="{ row }">{{ row.reservation ? `${row.reservation} · ${row.reservationStatus}` : '—' }}</template>
          <template #cell-amount="{ row }"><span data-testid="amount">{{ row.amount != null ? Number(row.amount).toLocaleString('en-US') : '—' }}</span></template>
          <template #cell-application="{ row }">{{ row.application || '—' }}</template>
          <template #cell-booths="{ row }">{{ row.booths.length ? row.booths.join(', ') : '—' }}</template>
        </DataTable>
        <div v-if="blocked.length" class="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900" data-testid="confirmed-blocked">
          <p class="font-semibold">{{ $t('admin.seed.confirmed.blockedTitle') }}</p>
          <p class="text-xs">{{ $t('admin.seed.confirmed.blockedHelp') }}</p>
          <ul class="mt-2 space-y-1">
            <li v-for="b in blocked" :key="b.code" class="flex flex-wrap items-center gap-2" :data-testid="`blocked-${b.code}`">
              <span>{{ $t('admin.seed.confirmed.blockedRow', { code: b.code, company: b.company, status: b.status.toLowerCase() }) }}<template v-if="b.heldBy"> · {{ $t('admin.seed.confirmed.blockedBy', { ref: b.heldByCompany ? `${b.heldBy} (${b.heldByCompany})` : b.heldBy }) }}</template></span>
              <button type="button" class="rounded-lg border border-amber-700/40 px-2 py-1 text-xs font-semibold disabled:opacity-60" :disabled="!!busy" data-testid="release-one" @click="releaseAndReload([b.code])">{{ $t('admin.seed.confirmed.release') }}</button>
            </li>
          </ul>
          <button v-if="blocked.length > 1" type="button" class="mt-2 rounded-lg border border-amber-700/40 px-3 py-1.5 text-xs font-semibold disabled:opacity-60" :disabled="!!busy" data-testid="release-all" @click="releaseAndReload(blocked.map((b) => b.code))">{{ $t('admin.seed.confirmed.releaseAll') }}</button>
        </div>
        <div v-if="report" class="mt-3 rounded-lg bg-admin-line/5 p-3 text-xs text-admin-muted" data-testid="confirmed-report">
          <p class="font-semibold text-admin-fg">{{ $t('admin.seed.confirmed.result', { created: report.organizationsCreated, total: report.companies }) }}</p>
          <ul class="mt-2 space-y-1">
            <li v-for="d in report.details.filter((x) => x.notes.length)" :key="d.key">
              <span class="font-semibold">{{ d.name || d.key }}:</span> {{ d.notes.join(' · ') }}
            </li>
          </ul>
        </div>
      </section>

      <!-- Sample data -->
      <section class="rounded-xl border border-admin-line/20 bg-admin-surface p-4" data-testid="sample">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <h2 class="text-lg font-bold text-admin-fg">{{ $t('admin.seed.sample.title') }}</h2>
            <p class="mt-1 text-xs text-admin-subtle">{{ $t('admin.seed.sample.help') }}</p>
            <p class="mt-2 text-sm font-semibold text-admin-fg" data-testid="sample-state">{{ sample?.present ? $t('admin.seed.sample.present') : $t('admin.seed.sample.none') }}</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button v-if="sample && !sample.present" type="button" class="rounded-lg border border-admin-line/30 px-3 py-2 text-sm font-semibold text-admin-fg disabled:opacity-60" :disabled="!!busy" data-testid="sample-add" @click="addSample">{{ $t('admin.seed.sample.add') }}</button>
            <button v-if="sample?.present && !sample.developerPresent" type="button" class="rounded-lg border border-admin-line/30 px-3 py-2 text-sm font-semibold text-admin-fg disabled:opacity-60" :disabled="!!busy" data-testid="sample-developer" @click="addDeveloper">{{ $t('admin.seed.sample.addDeveloper') }}</button>
            <button v-if="sample?.present && superAdmin" type="button" class="rounded-lg border border-red-400/50 px-3 py-2 text-sm font-semibold text-red-500 disabled:opacity-60" :disabled="!!busy" data-testid="sample-remove" @click="removeSample">{{ $t('admin.seed.sample.remove') }}</button>
          </div>
        </div>

        <div v-if="sample?.present && sample.preview" class="mt-3" data-testid="sample-preview">
          <p class="text-xs font-semibold uppercase text-admin-subtle">{{ $t('admin.seed.sample.willRemove') }}</p>
          <dl class="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-6">
            <div v-for="k in counts" :key="k" class="rounded-lg bg-admin-line/5 p-2">
              <dt class="text-xs text-admin-subtle">{{ $t(`admin.seed.sample.${k}`) }}</dt>
              <dd class="text-lg font-bold text-admin-fg">{{ sample.preview.willRemove[countField[k]] }}</dd>
            </div>
          </dl>
          <div v-if="sample.preview.kept.length" class="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900" data-testid="sample-kept">
            <p class="font-semibold">{{ $t('admin.seed.sample.keptTitle') }}</p>
            <p class="text-xs">{{ $t('admin.seed.sample.keptHelp') }}</p>
            <ul class="mt-2 list-disc pl-5 text-xs">
              <li v-for="(k, i) in sample.preview.kept" :key="i"><span class="font-semibold">{{ k.name }}</span>: {{ k.reason }}</li>
            </ul>
          </div>
        </div>
        <p class="mt-3 text-xs text-admin-subtle">{{ $t('admin.seed.sample.safe') }}</p>
      </section>

      <!-- Delete any organization the super admin considers sample or test data -->
      <section class="rounded-xl border border-red-400/30 bg-admin-surface p-4" data-testid="purge">
        <h2 class="text-lg font-bold text-admin-fg">{{ $t('admin.seed.purge.title') }}</h2>
        <p class="mt-1 text-xs text-admin-subtle">{{ $t('admin.seed.purge.help') }}</p>
        <p v-if="!superAdmin" class="mt-3 text-sm text-admin-subtle">{{ $t('admin.seed.purge.superOnly') }}</p>
        <template v-else>
          <!-- The shared table. The server searches the organizations, so its box is the table's only one. -->
          <DataTable
            class="mt-3"
            :columns="orgColumns"
            :rows="orgs || []"
            :loading="!orgs && !error"
            :empty-text="$t('admin.seed.purge.empty')"
            :row-test-id="(o) => `org-${o.id}`"
            :searchable="false"
            storage-key="admin-seed-purge"
            data-testid="purge-list"
          >
            <template #toolbar>
              <input v-model="query" type="search" :placeholder="$t('admin.seed.purge.search')" :aria-label="$t('admin.seed.purge.search')" class="w-full min-w-0 rounded-lg border border-admin-line/30 bg-transparent px-3 py-1.5 text-sm text-admin-fg sm:w-72" data-testid="purge-search" @input="searchSoon" />
            </template>
            <template #cell-name="{ row }"><span class="break-words font-semibold text-admin-fg">{{ row.name }}</span></template>
            <template #cell-source="{ row }">
              <span class="rounded-full px-2 py-0.5 text-xs font-bold" :class="row.source === 'sample' ? 'bg-amber-100 text-amber-800' : row.source === 'confirmed' ? 'bg-emerald-100 text-emerald-800' : 'bg-admin-line/10 text-admin-muted'">{{ $t(`admin.seed.purge.sources.${row.source}`) }}</span>
            </template>
            <template #cell-actions="{ row }">
              <button type="button" class="rounded-lg border border-red-400/50 px-3 py-2 text-sm font-semibold text-red-500 disabled:opacity-60" :disabled="!!busy || !!choosing" data-testid="purge-choose" @click="choose(row)">{{ $t('admin.seed.purge.choose') }}</button>
            </template>
          </DataTable>

          <!-- The confirmation is a pop-up: under a long list it opened off screen and the tap seemed to do nothing. -->
          <div v-if="choosing || preview" class="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-3 sm:p-4" data-testid="purge-overlay" @click.self="closePreview">
            <div class="max-h-full w-full max-w-lg overflow-y-auto rounded-2xl border border-red-400/40 bg-admin-surface p-4 text-admin-fg shadow-2xl" role="alertdialog" aria-modal="true" aria-labelledby="purge-title" data-testid="purge-preview">
              <p v-if="!preview" class="py-6 text-center text-sm text-admin-subtle" role="status" data-testid="purge-loading">{{ $t('admin.seed.purge.loading', { name: choosing?.name }) }}</p>
              <template v-else>
                <p id="purge-title" class="font-semibold text-admin-fg">{{ $t('admin.seed.purge.previewTitle', { name: preview.name, rows: preview.rowsDeleted }) }}</p>
                <p v-if="preview.blocked" class="mt-2 text-sm text-red-500" role="alert">{{ $t('admin.seed.purge.blocked') }} {{ preview.blockedReason }}</p>
                <p v-else-if="!preview.affected.length" class="mt-2 text-sm text-admin-subtle">{{ $t('admin.seed.purge.nothingLinked') }}</p>
                <DataTable
                  v-if="preview.affected.length"
                  class="mt-2"
                  :columns="affectedColumns"
                  :rows="preview.affected"
                  :row-id="(a) => a.table"
                  :searchable="false"
                >
                  <template #cell-rows="{ row }"><span class="font-semibold text-admin-fg">{{ row.rows }}</span></template>
                </DataTable>
                <label v-if="!preview.blocked" class="mt-3 block text-xs text-admin-subtle">{{ $t('admin.seed.purge.typeName') }}
                  <span class="mt-1 block select-all font-semibold text-admin-fg">{{ preview.name }}</span>
                  <input v-model="typedName" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" class="mt-1 block w-full rounded-lg border border-admin-line/30 bg-transparent px-3 py-2 text-base text-admin-fg" data-testid="purge-name" />
                </label>
                <p v-if="purgeError" class="mt-2 text-sm text-red-500" role="alert" data-testid="purge-error">{{ purgeError }}</p>
              </template>
              <div class="mt-4 flex flex-wrap justify-end gap-2">
                <button type="button" class="rounded-lg border border-admin-line/30 px-3 py-2 text-sm font-semibold text-admin-fg" data-testid="purge-cancel" @click="closePreview">{{ $t('admin.seed.purge.cancel') }}</button>
                <button v-if="preview && !preview.blocked" type="button" class="rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50" :disabled="!!busy || !nameMatches" data-testid="purge-confirm" @click="purgeNow">{{ busy === 'purge' ? $t('admin.seed.purge.deleting') : $t('admin.seed.purge.confirm') }}</button>
              </div>
            </div>
          </div>
        </template>
      </section>
    </div>
  </AdminLayout>
</template>

<script setup lang="ts">
import { confirmDialog } from '@/shared/dialogs'
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/features/auth'
import AdminLayout from '../components/AdminLayout.vue'
import DataTable from '@/shared/components/DataTable.vue'
import { tr } from '@/i18n/autoText'
import { reservationApi } from '@/features/reservation/api/reservation.api'
import { adminSeedApi, type PurgeOrg, type PurgePreview, type SampleState, type SampleSummary, type SeedReport, type SeedStatus } from '../seed.api'

const { t } = useI18n()
const auth = useAuthStore()
/** Deleting is limited to a super admin; any admin may load and add. */
const superAdmin = computed(() => auth.hasRole('SUPER_ADMIN'))

const status = ref<SeedStatus | null>(null)
const report = ref<SeedReport | null>(null)
const sample = ref<SampleState | null>(null)
const busy = ref<'' | 'confirmed' | 'sample' | 'purge'>('')
const orgs = ref<PurgeOrg[] | null>(null)
const query = ref('')
const preview = ref<PurgePreview | null>(null)
const typedName = ref('')
const approve = ref(false)
const excel = ref<File | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)
const error = ref<string | null>(null)
const notice = ref<string | null>(null)

const counts = ['orgs', 'listings', 'quotes', 'orders', 'tenders', 'bids'] as const
const countField: Record<(typeof counts)[number], keyof SampleSummary> = {
  orgs: 'organizations', listings: 'listings', quotes: 'quoteRequests', orders: 'orders', tenders: 'tenders', bids: 'bids'
}

type SeedCompany = SeedStatus['details'][number]
/** What the company's state cell says, so the column sorts, searches and filters by it. */
function stateOf(c: SeedCompany) {
  if (!c.seed) return t('admin.seed.confirmed.notIdentified')
  return c.loaded ? t('admin.seed.confirmed.loaded') : t('admin.seed.confirmed.notLoaded')
}
// `value` is what a column is searched and sorted by when that is not the field itself.
const companyColumns = computed(() => [
  { key: 'name', label: t('admin.seed.confirmed.company'), value: (c: SeedCompany) => c.name || c.key },
  { key: 'state', label: t('admin.seed.confirmed.state'), value: stateOf, filter: 'select' },
  { key: 'tier', label: t('admin.seed.confirmed.tier'), filter: 'select' },
  { key: 'reservation', label: t('admin.seed.confirmed.reservation'), value: (c: SeedCompany) => (c.reservation ? `${c.reservation} ${c.reservationStatus ?? ''}`.trim() : '') },
  { key: 'amount', label: t('admin.seed.confirmed.amount'), value: (c: SeedCompany) => (c.amount != null ? Number(c.amount) : null) },
  { key: 'application', label: t('admin.seed.confirmed.application') },
  { key: 'booths', label: t('admin.seed.confirmed.booths'), value: (c: SeedCompany) => (c.booths ?? []).join(', ') }
])
const orgColumns = computed(() => [
  { key: 'name', label: tr('Organization') },
  { key: 'source', label: tr('Source'), value: (o: PurgeOrg) => t(`admin.seed.purge.sources.${o.source}`) },
  { key: 'type', label: tr('Type') },
  { key: 'status', label: tr('Status') },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])
const affectedColumns = computed(() => [
  { key: 'table', label: t('admin.seed.purge.table'), value: (a: { table: string }) => a.table.replace(/_/g, ' ') },
  { key: 'rows', label: t('admin.seed.purge.rows'), value: (a: { rows: number }) => Number(a.rows) }
])

const message = (e: unknown) => (e as { response?: { data?: { message?: string } } })?.response?.data?.message || (e as Error)?.message || String(e)

async function refresh() {
  try {
    ;[status.value, sample.value] = await Promise.all([adminSeedApi.confirmedStatus(), adminSeedApi.sample()])
    if (superAdmin.value) orgs.value = await adminSeedApi.organizations(query.value.trim() || undefined)
  } catch (e) {
    error.value = message(e)
  }
}

let searchTimer: ReturnType<typeof setTimeout> | undefined
function searchSoon() {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(async () => {
    try {
      orgs.value = await adminSeedApi.organizations(query.value.trim() || undefined)
    } catch (e) {
      error.value = message(e)
    }
  }, 300)
}

/** The organization whose preview is being fetched: the pop-up opens at once, before the answer. */
const choosing = ref<PurgeOrg | null>(null)
const purgeError = ref<string | null>(null)
/** Phones capitalise and add spaces: the name is compared without regard to either. */
const squash = (v: string) => v.trim().replace(/\s+/g, ' ').toLowerCase()
const nameMatches = computed(() => !!preview.value && squash(typedName.value) === squash(preview.value.name))

async function choose(o: PurgeOrg) {
  error.value = null
  purgeError.value = null
  typedName.value = ''
  preview.value = null
  choosing.value = o
  try {
    preview.value = await adminSeedApi.previewOrganization(o.id)
  } catch (e) {
    error.value = message(e)
    choosing.value = null
  }
}

function closePreview() {
  if (busy.value === 'purge') return
  preview.value = null
  choosing.value = null
}

async function run(kind: 'confirmed' | 'sample' | 'purge', confirmKey: string | null, work: () => Promise<void>) {
  if (confirmKey && !await confirmDialog(t(confirmKey))) return
  busy.value = kind
  error.value = null
  notice.value = null
  try {
    await work()
    await refresh()
  } catch (e) {
    error.value = message(e)
  } finally {
    busy.value = ''
  }
}

/** Booths the last load could not allocate because someone else occupies them. */
const blocked = computed(() => (report.value?.details ?? []).flatMap((d) => (d.blockedBooths ?? []).map((b) => ({ ...b, company: d.name || d.key }))))
/** The load to repeat after a release: the built-in list, or the workbook that was uploaded. */
let lastLoad: (() => Promise<SeedReport>) | null = null

/** Frees the booths with the floor plan's own update, then repeats the last load. */
const releaseAndReload = async (codes: string[]) => {
  if (!codes.length || !lastLoad || !await confirmDialog(t('admin.seed.confirmed.releaseConfirm', { codes: codes.join(', ') }))) return
  return run('confirmed', null, async () => {
    await reservationApi.updateBooths({ codes, status: 'AVAILABLE' })
    report.value = await lastLoad!()
    notice.value = t('admin.seed.confirmed.result', { created: report.value.organizationsCreated, total: report.value.companies })
  })
}

const loadConfirmed = () =>
  run('confirmed', 'admin.seed.confirmed.confirm', async () => {
    lastLoad = () => adminSeedApi.loadConfirmed(approve.value)
    report.value = await lastLoad()
    notice.value = t('admin.seed.confirmed.result', { created: report.value.organizationsCreated, total: report.value.companies })
  })
function pickFile(e: Event) {
  excel.value = (e.target as HTMLInputElement).files?.[0] ?? null
}
const uploadExcel = () =>
  run('confirmed', 'admin.seed.confirmed.uploadConfirm', async () => {
    if (!excel.value) return
    const file = excel.value
    lastLoad = () => adminSeedApi.loadConfirmedExcel(file, approve.value)
    report.value = await lastLoad()
    notice.value = t('admin.seed.confirmed.result', { created: report.value.organizationsCreated, total: report.value.companies })
    excel.value = null
    if (fileInput.value) fileInput.value.value = ''
  })
async function downloadTemplate() {
  error.value = null
  try {
    const url = URL.createObjectURL(await adminSeedApi.confirmedTemplate())
    const a = document.createElement('a')
    a.href = url
    a.download = 'confirmed-sponsors.xlsx'
    a.click()
    URL.revokeObjectURL(url)
  } catch (e) {
    error.value = message(e)
  }
}
const addSample = () =>
  run('sample', 'admin.seed.sample.addConfirm', async () => {
    await adminSeedApi.addSample()
    notice.value = t('admin.seed.sample.added')
  })
const addDeveloper = () =>
  run('sample', 'admin.seed.sample.addDeveloperConfirm', async () => {
    await adminSeedApi.addDeveloperDemo()
    notice.value = t('admin.seed.sample.added')
  })
const removeSample = () =>
  run('sample', 'admin.seed.sample.removeConfirm', async () => {
    const r = await adminSeedApi.removeSample()
    notice.value = t('admin.seed.sample.removed', { orgs: r.organizations, listings: r.listings })
  })

async function purgeNow() {
  const target = preview.value
  if (!target || !nameMatches.value || busy.value) return
  busy.value = 'purge'
  purgeError.value = null
  notice.value = null
  try {
    // The server checks the exact name, so it is sent as stored, not as typed.
    const r = await adminSeedApi.deleteOrganization(target.id, target.name)
    preview.value = null
    choosing.value = null
    notice.value = t('admin.seed.purge.deleted', { name: r.name, rows: r.rowsDeleted, unlinked: r.rowsUnlinked })
    await refresh()
  } catch (e) {
    purgeError.value = message(e) // shown inside the pop-up, where the admin is looking
  } finally {
    busy.value = ''
  }
}

onMounted(refresh)
</script>
