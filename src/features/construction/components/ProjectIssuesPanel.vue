<template>
  <!-- Problems on site, risks, blockers and change requests: who handles each, by when, and how it
       was resolved. The server dates a resolved issue and says which are overdue. -->
  <div class="bg-white rounded-lg shadow p-6" data-testid="project-issues">
    <div class="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h3 class="text-lg font-semibold text-gray-900">Issues and risks</h3>
        <p class="text-sm text-gray-500" data-testid="issues-summary">{{ summary }}</p>
      </div>
      <RowActionForm v-if="!readOnly" :label="tr('Report an issue')" look="primary" tone="plain" size="md" testid="issue-add" :fields="fields()" :action="(v) => save(null, v)" />
    </div>
    <p v-if="error" class="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert" data-testid="issues-error">{{ error }}</p>
    <DataTable tone="plain" :columns="columns" :rows="issues" :loading="!loaded" :empty-text="tr('No issues reported.')" :row-test-id="(i) => `issue-${i.id}`" min-width="900px">
      <template #cell-title="{ row: i }"><span class="font-semibold text-gray-900">{{ i.title }}</span></template>
      <template #cell-type="{ row: i }">{{ label(i.type) }}</template>
      <template #cell-severity="{ row: i }"><span :class="i.severity === 'CRITICAL' || i.severity === 'HIGH' ? 'font-semibold text-red-700' : ''">{{ label(i.severity) }}</span></template>
      <template #cell-status="{ row: i }">{{ label(i.status) }}</template>
      <template #cell-assigneeName="{ row: i }"><span v-if="i.assigneeName" data-no-translate>{{ i.assigneeName }}</span><span v-else class="text-gray-400">—</span></template>
      <template #cell-dueDate="{ row: i }">
        <span v-if="i.dueDate" data-no-translate>{{ formatDate(i.dueDate) }}</span><span v-else class="text-gray-400">—</span>
        <span v-if="i.overdue" class="ml-2 rounded bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700" :data-testid="`issue-overdue-${i.id}`">Overdue</span>
      </template>
      <template #cell-reporterName="{ row: i }"><span data-no-translate>{{ i.reporterName || '—' }}</span></template>
      <template #cell-actions="{ row: i }">
        <div class="flex flex-wrap justify-end gap-2">
          <RowActionForm :label="tr('Edit')" tone="plain" size="md" :testid="`issue-edit-${i.id}`" :fields="fields(i)" :action="(v) => save(i, v)" />
          <RowActionForm :label="tr('Delete')" look="danger" tone="plain" :testid="`issue-delete-${i.id}`" :hint="deleteHint(i)" :fields="[]" :action="() => remove(i)" />
        </div>
      </template>
      <template #expanded="{ row: i }">
        <dl class="grid gap-2 text-sm sm:grid-cols-2">
          <div><dt class="font-semibold text-gray-700">Description</dt><dd class="text-gray-700">{{ i.description }}</dd></div>
          <div v-if="i.impact"><dt class="font-semibold text-gray-700">Impact</dt><dd class="text-gray-700">{{ i.impact }}</dd></div>
          <div v-if="i.mitigationPlan"><dt class="font-semibold text-gray-700">Plan to reduce it</dt><dd class="text-gray-700">{{ i.mitigationPlan }}</dd></div>
          <div v-if="i.resolution"><dt class="font-semibold text-gray-700">Resolution</dt><dd class="text-gray-700">{{ i.resolution }}<span v-if="i.resolvedDate" data-no-translate> ({{ formatDate(i.resolvedDate) }})</span></dd></div>
        </dl>
      </template>
    </DataTable>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import DataTable from '@/shared/components/DataTable.vue'
import RowActionForm from '@/shared/components/RowActionForm.vue'
import { tr, trf } from '@/i18n/autoText'
import { projectWorkApi, type ProjectIssue, type TeamMember, type WorkChoices } from '../api/construction.api'
import { body, failure, formatDate, label, options, phaseOptions } from './projectWork'

const props = defineProps<{ projectId: string; phases: { id: string; name: string }[]; choices: WorkChoices; readOnly?: boolean }>()

const issues = ref<ProjectIssue[]>([])
const team = ref<TeamMember[]>([])
const error = ref('')
const loaded = ref(false)

// What counts as open is the server's (`open` on each issue).
const summary = computed(() =>
  trf('{{open}} open · {{overdue}} overdue', { open: issues.value.filter((i) => i.open).length, overdue: issues.value.filter((i) => i.overdue).length })
)
const deleteHint = (i: ProjectIssue) => trf('Delete the issue "{{name}}"? This cannot be undone.', { name: i.title })

const columns = computed(() => [
  { key: 'title', label: tr('Issue') },
  { key: 'type', label: tr('Type'), value: (i: ProjectIssue) => label(i.type) },
  { key: 'severity', label: tr('Severity'), value: (i: ProjectIssue) => label(i.severity) },
  { key: 'status', label: tr('Status'), value: (i: ProjectIssue) => label(i.status) },
  { key: 'assigneeName', label: tr('Assigned to'), value: (i: ProjectIssue) => i.assigneeName || '' },
  { key: 'dueDate', label: tr('Due date'), value: (i: ProjectIssue) => i.dueDate || '' },
  { key: 'reporterName', label: tr('Reported by'), value: (i: ProjectIssue) => i.reporterName || '' },
  ...(props.readOnly ? [] : [{ key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }])
])

function fields(i?: ProjectIssue) {
  const people = team.value.map((m) => ({ value: m.userId, label: m.name }))
  // Someone who left the team stays on the issue they had.
  if (i?.assignedTo && !people.some((p) => p.value === i.assignedTo)) people.push({ value: i.assignedTo, label: i.assigneeName || '' })
  return [
    { key: 'title', label: tr('Title'), required: true, maxlength: 255, value: i?.title ?? '' },
    { key: 'description', label: tr('What happened or could happen'), type: 'textarea' as const, required: true, value: i?.description ?? '' },
    { key: 'type', label: tr('Type'), type: 'select' as const, required: true, options: options(props.choices.issueTypes), value: i?.type ?? props.choices.defaults?.issueType ?? '' },
    { key: 'severity', label: tr('Severity'), type: 'select' as const, required: true, options: options(props.choices.issueSeverities), value: i?.severity ?? props.choices.defaults?.issueSeverity ?? '' },
    { key: 'priority', label: tr('Priority'), type: 'select' as const, required: true, options: options(props.choices.issuePriorities), value: i?.priority ?? props.choices.defaults?.issuePriority ?? '' },
    ...(i ? [{ key: 'status', label: tr('Status'), type: 'select' as const, required: true, options: options(props.choices.issueStatuses), value: i.status }] : []),
    { key: 'phaseId', label: tr('Phase'), type: 'select' as const, options: phaseOptions(props.phases), value: i?.phaseId ?? '' },
    { key: 'assignedTo', label: tr('Assigned to'), type: 'select' as const, options: people, value: i?.assignedTo ?? '' },
    { key: 'dueDate', label: tr('Due date'), type: 'date' as const, value: i?.dueDate ?? '' },
    { key: 'impact', label: tr('Impact'), type: 'textarea' as const, value: i?.impact ?? '' },
    { key: 'mitigationPlan', label: tr('Plan to reduce it'), type: 'textarea' as const, value: i?.mitigationPlan ?? '' },
    ...(i ? [{ key: 'resolution', label: tr('Resolution'), type: 'textarea' as const, value: i.resolution ?? '' }] : [])
  ]
}

/** The issues and the team on their own: if the team cannot be read, the issues still show. */
async function load() {
  const [is, tm] = await Promise.allSettled([projectWorkApi.issues(props.projectId), projectWorkApi.team(props.projectId)])
  error.value = is.status === 'rejected' ? failure(is.reason) : ''
  if (is.status === 'fulfilled') issues.value = is.value
  if (tm.status === 'fulfilled') team.value = tm.value
  loaded.value = true
}
// RowActionForm shows a refusal in its pop-up, so these let it through.
async function save(i: ProjectIssue | null, v: Record<string, unknown>) {
  await projectWorkApi.saveIssue(props.projectId, i?.id ?? null, body(v))
  await load()
}
async function remove(i: ProjectIssue) {
  await projectWorkApi.deleteIssue(props.projectId, i.id)
  await load()
}

onMounted(load)
watch(() => props.projectId, load)
</script>
