<template>
  <!-- The app's debugging: the switch, and what phones reported while it was on. -->
  <div class="space-y-4" data-testid="app-debug-panel">
    <section class="rounded-xl border border-admin-line/20 bg-admin-surface p-4" data-testid="app-debug-card">
      <p class="text-sm font-semibold text-admin-fg">{{ $tr('App debugging') }}</p>
      <p class="mt-1 text-xs text-admin-subtle">{{ $tr('While this is on, testing builds of the app send what failed on the phone (a request with no answer or a bad one, an error in the app) to the list below, a batch at a time. Production builds never send anything.') }}</p>
      <div class="mt-3 flex flex-wrap items-center gap-3">
        <span class="rounded-full px-3 py-1 text-xs font-semibold" :class="on ? 'bg-emerald-500/15 text-emerald-600' : 'bg-admin-sunken text-admin-muted'" role="status" data-testid="app-debug-state">{{ on ? $tr('Debugging is on') : $tr('Debugging is off') }}</span>
        <button type="button" class="rounded-lg bg-admin-accent px-3 py-2 text-sm font-semibold text-admin-accent-fg disabled:opacity-60" :disabled="switching || !loaded" data-testid="app-debug-switch" @click="switchTo(!on)">{{ on ? $tr('Turn debugging off') : $tr('Turn debugging on') }}</button>
      </div>
      <p class="mt-3 text-xs text-admin-subtle">{{ $tr('A phone hears the change within a minute. What it reports is the address the app asked and the answer it got, with the app version and the phone system: never a password or anything a person typed. Reports are removed by themselves after two weeks.') }}</p>
      <p v-if="error" class="mt-2 text-xs text-red-500" role="alert" data-testid="app-debug-error">{{ error }}</p>
    </section>

    <DataTable
      :columns="columns"
      :rows="rows"
      :loading="loading"
      :error="loadError"
      :empty-text="tr('No phone has reported a failure.')"
      server
      :page="page"
      :total="total"
      :initial-sort="{ key: 'occurredAt', dir: 'desc' }"
      :row-test-id="(r) => `app-failure-row-${r.id}`"
      min-width="56rem"
      data-testid="app-failures-list"
      @query="onQuery"
    >
      <template #toolbar>
        <button type="button" class="rounded-lg border border-admin-line/20 px-3 py-1.5 text-sm font-semibold text-admin-fg disabled:opacity-60" :disabled="loading" data-testid="app-failures-refresh" @click="load()">{{ $tr('Refresh') }}</button>
        <button type="button" class="rounded-lg border border-red-500/40 px-3 py-1.5 text-sm font-semibold text-red-500 disabled:opacity-60" :disabled="clearing || !total" data-testid="app-failures-clear" @click="clear">{{ $tr('Remove all reports') }}</button>
      </template>
      <template #cell-occurredAt="{ row }">{{ when(row.occurredAt) }}</template>
      <template #cell-path="{ row }">
        <span class="break-all font-mono text-xs">{{ [row.method, row.path].filter(Boolean).join(' ') || '-' }}</span>
      </template>
      <template #cell-status="{ row }">{{ row.status ?? $tr('No answer') }}</template>
      <template #cell-durationMs="{ row }">{{ row.durationMs == null ? '-' : seconds(row.durationMs) }}</template>
      <template #cell-appVersion="{ row }">{{ [row.appVersion, row.platform].filter(Boolean).join(' · ') || '-' }}</template>
      <template #expanded="{ row }">
        <dl class="grid gap-2 text-xs sm:grid-cols-2" :data-testid="`app-failure-detail-${row.id}`">
          <div class="sm:col-span-2"><dt class="font-semibold text-admin-subtle">{{ $tr('Message') }}</dt><dd class="whitespace-pre-wrap break-words text-admin-fg">{{ row.message || '-' }}</dd></div>
          <div v-if="row.detail" class="sm:col-span-2"><dt class="font-semibold text-admin-subtle">{{ $tr('Details') }}</dt><dd class="max-h-64 overflow-auto whitespace-pre-wrap break-words font-mono text-admin-fg">{{ row.detail }}</dd></div>
          <div><dt class="font-semibold text-admin-subtle">{{ $tr('Phone system') }}</dt><dd class="text-admin-fg">{{ row.osVersion || '-' }}</dd></div>
          <div><dt class="font-semibold text-admin-subtle">{{ $tr('Phone') }}</dt><dd class="font-mono text-admin-fg">{{ row.installId || '-' }}</dd></div>
          <div><dt class="font-semibold text-admin-subtle">{{ $tr('Received') }}</dt><dd class="text-admin-fg">{{ when(row.receivedAt) }}</dd></div>
        </dl>
      </template>
    </DataTable>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import DataTable from '@/shared/components/DataTable.vue'
import { adminApi, type AppFailure } from '@/features/admin/api/admin.api'
import { pageOf, pageParams } from '@/shared/api/pageQuery'
import { moment } from '@/shared/utils/deviceTime'
import { confirmDialog } from '@/shared/dialogs'
import { tr } from '@/i18n/autoText'

const { locale } = useI18n()

const on = ref(false)
const loaded = ref(false)
const switching = ref(false)
const error = ref('')

const rows = ref<AppFailure[]>([])
const page = ref(0)
const total = ref(0)
const loading = ref(false)
const loadError = ref('')
const clearing = ref(false)
/** What the table last asked for, so Refresh and a change of the switch read the same page again. */
let asked: Record<string, unknown> = { page: 0, size: 25, sort: 'occurredAt', dir: 'desc' }

const columns = computed(() => [
  { key: 'occurredAt', label: tr('When') },
  { key: 'kind', label: tr('Kind') },
  { key: 'path', label: tr('Address') },
  { key: 'status', label: tr('Answer') },
  { key: 'durationMs', label: tr('Took') },
  { key: 'message', label: tr('Message') },
  { key: 'appVersion', label: tr('App') },
  { key: 'language', label: tr('Language') }
])

/** A moment the server sent, on this device's clock. */
function when(value?: string | null) {
  const d = value ? moment(value) : null
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleString(locale.value || undefined, { dateStyle: 'medium', timeStyle: 'medium' }) : '-'
}

const seconds = (ms: number) => `${(ms / 1000).toFixed(ms < 10000 ? 1 : 0)} s`

async function load() {
  loading.value = true
  loadError.value = ''
  try {
    const data = await adminApi.appFailures(pageParams(asked))
    ;({ rows: rows.value, page: page.value, total: total.value } = pageOf(data))
  } catch (e: any) {
    loadError.value = e?.response?.data?.message || tr('Could not load the reports. Try again.')
  } finally {
    loading.value = false
  }
}

function onQuery(query: Record<string, unknown>) {
  asked = { ...query, sort: query.sort || 'occurredAt', dir: query.sort ? query.dir : 'desc' }
  void load()
}

async function switchTo(next: boolean) {
  switching.value = true
  error.value = ''
  try {
    on.value = (await adminApi.setAppDebug(next)).on
  } catch (e: any) {
    error.value = e?.response?.data?.message || tr('The switch could not be changed. Try again.')
  } finally {
    switching.value = false
  }
}

async function clear() {
  if (!(await confirmDialog(tr('Remove every report from the list? This cannot be undone.')))) return
  clearing.value = true
  try {
    await adminApi.clearAppFailures()
    asked = { ...asked, page: 0 }
    await load()
  } catch (e: any) {
    loadError.value = e?.response?.data?.message || tr('Could not remove the reports. Try again.')
  } finally {
    clearing.value = false
  }
}

onMounted(async () => {
  void load()
  try {
    on.value = (await adminApi.appDebug()).on
    loaded.value = true
  } catch (e: any) {
    error.value = e?.response?.data?.message || tr('Could not read whether debugging is on.')
  }
})
</script>
