<template>
  <!-- The site diary: one entry a day, the record that settles what happened on site. -->
  <div class="bg-white rounded-lg shadow p-6" data-testid="project-daily-logs">
    <div class="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h3 class="text-lg font-semibold text-gray-900">Site log</h3>
        <p class="text-sm text-gray-500">One entry a day: the weather, who was on site, the work done, delays and incidents.</p>
      </div>
      <RowActionForm v-if="!readOnly" :label="tr('Write a day')" look="primary" tone="plain" size="md" testid="log-add" :fields="fields()" :action="(v) => save(null, v)" />
    </div>
    <p v-if="error" class="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert" data-testid="logs-error">{{ error }}</p>
    <DataTable tone="plain" :columns="columns" :rows="logs" :empty-text="tr('No site log yet.')" :row-test-id="(l) => `log-${l.id}`" min-width="820px">
      <template #cell-logDate="{ row: l }"><span class="font-semibold text-gray-900" data-no-translate>{{ formatDate(l.logDate) }}</span></template>
      <template #cell-weather="{ row: l }">{{ l.weather ? label(l.weather) : '—' }}</template>
      <template #cell-workersOnSite="{ row: l }"><span data-no-translate>{{ l.workersOnSite ?? '—' }}</span></template>
      <template #cell-workDone="{ row: l }"><span class="line-clamp-2">{{ l.workDone }}</span></template>
      <template #cell-incidents="{ row: l }">
        <span v-if="l.incidents" class="rounded bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700" :data-testid="`log-incident-${l.id}`">Incident</span>
        <span v-if="l.delays" class="ml-1 rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">Delay</span>
      </template>
      <template #cell-authorName="{ row: l }"><span data-no-translate>{{ l.authorName || '—' }}</span></template>
      <template #cell-actions="{ row: l }">
        <div class="flex flex-wrap justify-end gap-2">
          <RowActionForm :label="tr('Edit')" tone="plain" size="md" :testid="`log-edit-${l.id}`" :fields="fields(l)" :action="(v) => save(l, v)" />
          <RowActionForm :label="tr('Delete')" look="danger" tone="plain" :testid="`log-delete-${l.id}`" :hint="deleteHint(l)" :fields="[]" :action="() => remove(l)" />
        </div>
      </template>
      <template #expanded="{ row: l }">
        <dl class="grid gap-2 text-sm sm:grid-cols-2">
          <div><dt class="font-semibold text-gray-700">Work done</dt><dd class="whitespace-pre-line text-gray-700">{{ l.workDone }}</dd></div>
          <div v-if="l.delays"><dt class="font-semibold text-gray-700">Delays</dt><dd class="whitespace-pre-line text-gray-700">{{ l.delays }}</dd></div>
          <div v-if="l.incidents"><dt class="font-semibold text-gray-700">Incidents</dt><dd class="whitespace-pre-line text-gray-700">{{ l.incidents }}</dd></div>
          <div v-if="l.visitors"><dt class="font-semibold text-gray-700">Visitors</dt><dd class="whitespace-pre-line text-gray-700">{{ l.visitors }}</dd></div>
          <div v-if="l.notes"><dt class="font-semibold text-gray-700">Notes</dt><dd class="whitespace-pre-line text-gray-700">{{ l.notes }}</dd></div>
        </dl>
      </template>
    </DataTable>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import DataTable from '@/shared/components/DataTable.vue'
import RowActionForm from '@/shared/components/RowActionForm.vue'
import { today } from '@/shared/utils/deviceTime'
import { tr, trf } from '@/i18n/autoText'
import { projectWorkApi, type DailyLog, type WorkChoices } from '../api/construction.api'
import { body, failure, formatDate, label, options } from './projectWork'

const props = defineProps<{ projectId: string; choices: WorkChoices; readOnly?: boolean }>()

const logs = ref<DailyLog[]>([])
const error = ref('')
const deleteHint = (l: DailyLog) => trf('Delete the site log of {{day}}?', { day: formatDate(l.logDate) })

const columns = computed(() => [
  { key: 'logDate', label: tr('Day') },
  { key: 'weather', label: tr('Weather'), value: (l: DailyLog) => label(l.weather) },
  { key: 'workersOnSite', label: tr('Workers'), value: (l: DailyLog) => Number(l.workersOnSite ?? 0) },
  { key: 'workDone', label: tr('Work done') },
  { key: 'incidents', label: tr('Flags'), value: (l: DailyLog) => [l.incidents ? tr('Incident') : '', l.delays ? tr('Delay') : ''].join(' ').trim() },
  { key: 'authorName', label: tr('Written by'), value: (l: DailyLog) => l.authorName || '' },
  ...(props.readOnly ? [] : [{ key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }])
])

function fields(l?: DailyLog) {
  return [
    { key: 'logDate', label: tr('Day'), type: 'date' as const, required: true, value: l?.logDate ?? today() },
    { key: 'weather', label: tr('Weather'), type: 'select' as const, options: options(props.choices.weatherConditions), value: l?.weather ?? '' },
    { key: 'workersOnSite', label: tr('Workers on site'), type: 'number' as const, min: 0, step: 1, value: l?.workersOnSite ?? null },
    { key: 'workDone', label: tr('Work done'), type: 'textarea' as const, required: true, value: l?.workDone ?? '' },
    { key: 'delays', label: tr('Delays and their cause'), type: 'textarea' as const, value: l?.delays ?? '' },
    { key: 'incidents', label: tr('Incidents and accidents'), type: 'textarea' as const, value: l?.incidents ?? '' },
    { key: 'visitors', label: tr('Visitors and inspections'), type: 'textarea' as const, value: l?.visitors ?? '' },
    { key: 'notes', label: tr('Notes'), type: 'textarea' as const, value: l?.notes ?? '' }
  ]
}

async function load() {
  error.value = ''
  try {
    logs.value = await projectWorkApi.dailyLogs(props.projectId)
  } catch (e) {
    error.value = failure(e)
  }
}
// RowActionForm shows a refusal in its pop-up, so these let it through.
async function save(l: DailyLog | null, v: Record<string, unknown>) {
  await projectWorkApi.saveDailyLog(props.projectId, l?.id ?? null, body(v))
  await load()
}
async function remove(l: DailyLog) {
  await projectWorkApi.deleteDailyLog(props.projectId, l.id)
  await load()
}

onMounted(load)
watch(() => props.projectId, load)
</script>
