<template>
  <!-- A project's key dates: what must be reached by when; the server says which are overdue. -->
  <div class="bg-white rounded-lg shadow p-6" data-testid="project-milestones">
    <div class="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h3 class="text-lg font-semibold text-gray-900">Milestones</h3>
        <p class="text-sm text-gray-500">Key dates of the project, such as the foundation done or the roof on.</p>
      </div>
      <RowActionForm v-if="!readOnly" :label="tr('Add milestone')" look="primary" tone="plain" size="md" testid="milestone-add" :fields="fields()" :action="(v) => save(null, v)" />
    </div>
    <p v-if="error" class="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert" data-testid="milestones-error">{{ error }}</p>
    <DataTable tone="plain" :columns="columns" :rows="milestones" :loading="!loaded" :searchable="false" :empty-text="tr('No milestones yet.')" :row-test-id="(m) => `milestone-${m.id}`" min-width="820px">
      <template #cell-name="{ row: m }">
        <span class="font-semibold text-gray-900">{{ m.name }}</span>
        <span v-if="m.critical" class="ml-2 rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800" :data-testid="`milestone-critical-${m.id}`">Critical</span>
      </template>
      <template #cell-targetDate="{ row: m }">
        <span data-no-translate>{{ formatDate(m.targetDate) }}</span>
        <span v-if="m.overdue" class="ml-2 rounded bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700" :data-testid="`milestone-overdue-${m.id}`">Overdue</span>
      </template>
      <template #cell-status="{ row: m }">{{ label(m.status) }}</template>
      <template #cell-phaseName="{ row: m }"><span v-if="m.phaseName">{{ m.phaseName }}</span><span v-else class="text-gray-400">—</span></template>
      <template #cell-actualDate="{ row: m }"><span v-if="m.actualDate" data-no-translate>{{ formatDate(m.actualDate) }}</span><span v-else class="text-gray-400">—</span></template>
      <template #cell-completionPercentage="{ row: m }">{{ m.completionPercentage || 0 }}%</template>
      <template #cell-actions="{ row: m }">
        <div class="flex flex-wrap justify-end gap-2">
          <RowActionForm :label="tr('Edit')" tone="plain" size="md" :testid="`milestone-edit-${m.id}`" :fields="fields(m)" :action="(v) => save(m, v)" />
          <RowActionForm :label="tr('Delete')" look="danger" tone="plain" :testid="`milestone-delete-${m.id}`" :hint="deleteHint(m)" :fields="[]" :action="() => remove(m)" />
        </div>
      </template>
      <template #expanded="{ row: m }">
        <p v-if="m.description" class="text-sm text-gray-700">{{ m.description }}</p>
        <p v-if="m.notes" class="mt-1 text-sm text-gray-500">{{ m.notes }}</p>
        <p v-if="!m.description && !m.notes" class="text-sm text-gray-500">—</p>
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
import { projectWorkApi, type Milestone, type WorkChoices } from '../api/construction.api'
import { body, failure, formatDate, label, options, phaseOptions } from './projectWork'

const props = defineProps<{ projectId: string; phases: { id: string; name: string }[]; choices: WorkChoices; readOnly?: boolean }>()

const milestones = ref<Milestone[]>([])
const deleteHint = (m: Milestone) => trf('Delete the milestone "{{name}}"?', { name: m.name })
const error = ref('')
const loaded = ref(false)

const columns = computed(() => [
  { key: 'name', label: tr('Milestone') },
  { key: 'targetDate', label: tr('Target date') },
  { key: 'status', label: tr('Status'), value: (m: Milestone) => label(m.status) },
  { key: 'phaseName', label: tr('Phase'), value: (m: Milestone) => m.phaseName || '' },
  { key: 'actualDate', label: tr('Reached on'), value: (m: Milestone) => m.actualDate || '' },
  { key: 'completionPercentage', label: tr('Done'), value: (m: Milestone) => Number(m.completionPercentage || 0) },
  ...(props.readOnly ? [] : [{ key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }])
])

function fields(m?: Milestone) {
  return [
    { key: 'name', label: tr('Milestone'), required: true, maxlength: 255, value: m?.name ?? '' },
    { key: 'targetDate', label: tr('Target date'), type: 'date' as const, required: true, value: m?.targetDate ?? '' },
    { key: 'phaseId', label: tr('Phase'), type: 'select' as const, options: phaseOptions(props.phases), value: m?.phaseId ?? '' },
    ...(m
      ? [
          { key: 'status', label: tr('Status'), type: 'select' as const, required: true, options: options(props.choices.milestoneStatuses), value: m.status },
          { key: 'actualDate', label: tr('Reached on'), type: 'date' as const, max: today(), value: m.actualDate ?? '' },
          { key: 'completionPercentage', label: tr('Done (%)'), type: 'number' as const, min: 0, max: 100, step: 1, value: m.completionPercentage ?? 0 }
        ]
      : []),
    { key: 'critical', label: tr('Critical: the project is late if this is late'), type: 'checkbox' as const, value: m?.critical ?? false },
    { key: 'description', label: tr('Description'), type: 'textarea' as const, value: m?.description ?? '' },
    { key: 'notes', label: tr('Notes'), type: 'textarea' as const, value: m?.notes ?? '' }
  ]
}

async function load() {
  error.value = ''
  try {
    milestones.value = await projectWorkApi.milestones(props.projectId)
  } catch (e) {
    error.value = failure(e)
  } finally {
    loaded.value = true
  }
}
// RowActionForm shows a refusal in its pop-up, so these let it through.
async function save(m: Milestone | null, v: Record<string, unknown>) {
  await projectWorkApi.saveMilestone(props.projectId, m?.id ?? null, body(v))
  await load()
}
async function remove(m: Milestone) {
  await projectWorkApi.deleteMilestone(props.projectId, m.id)
  await load()
}

onMounted(load)
watch(() => props.projectId, load)
</script>
