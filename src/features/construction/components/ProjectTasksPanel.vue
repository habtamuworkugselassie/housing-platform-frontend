<template>
  <div class="space-y-6">
    <!-- Team: people of the project's own company; tasks are given to them. -->
    <div class="bg-white rounded-lg shadow p-6" data-testid="project-team">
      <div class="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 class="text-lg font-semibold text-gray-900">Team</h3>
          <p class="text-sm text-gray-500">People of your company working on this project. Tasks are given to them.</p>
        </div>
        <RowActionForm
          v-if="!readOnly"
          :label="tr('Add person')"
          look="primary"
          tone="plain"
          testid="team-add"
          :disabled="!candidates.length"
          :fields="memberFields()"
          :action="addMember"
        />
      </div>
      <p v-if="!readOnly && loaded && !candidates.length" class="mb-3 text-xs text-gray-500" data-testid="team-everyone">Everyone in your company is already on the team.</p>
      <p v-if="teamError" class="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert" data-testid="team-error">{{ teamError }}</p>
      <DataTable tone="plain" :columns="teamColumns" :rows="team" :loading="!loaded" :searchable="false" :empty-text="tr('No one is on the team yet.')" :row-test-id="(m) => `member-${m.id}`" min-width="640px">
        <template #cell-name="{ row: m }"><span class="font-semibold text-gray-900" data-no-translate>{{ m.name }}</span></template>
        <template #cell-email="{ row: m }"><span class="text-gray-700" data-no-translate>{{ m.email }}</span></template>
        <template #cell-role="{ row: m }">{{ label(m.role) }}</template>
        <template #cell-assignedDate="{ row: m }"><span data-no-translate>{{ formatDate(m.assignedDate) }}</span></template>
        <template #cell-actions="{ row: m }">
          <div class="flex flex-wrap justify-end gap-2">
            <RowActionForm :label="tr('Change role')" tone="plain" :testid="`member-edit-${m.id}`" :fields="memberFields(m)" :action="(v) => changeMember(m, v)" />
            <RowActionForm :label="tr('Remove')" look="danger" tone="plain" :testid="`member-remove-${m.id}`" :hint="removeHint(m)" :fields="[]" :action="() => removeMember(m)" />
          </div>
        </template>
      </DataTable>
    </div>

    <!-- Tasks of the project's phases. -->
    <div class="bg-white rounded-lg shadow p-6" data-testid="project-tasks">
      <div class="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 class="text-lg font-semibold text-gray-900">Tasks</h3>
          <p class="text-sm text-gray-500" data-testid="tasks-summary">{{ summary }}</p>
        </div>
        <RowActionForm
          v-if="!readOnly"
          :label="tr('Add task')"
          look="primary"
          tone="plain"
          size="md"
          testid="task-add"
          :disabled="!phases.length"
          :fields="taskFields()"
          :action="(v) => save(null, v)"
        />
      </div>
      <p v-if="!readOnly && !phases.length" class="mb-3 text-xs text-gray-500" data-testid="tasks-need-phase">Add a phase first: every task belongs to a phase.</p>
      <p v-if="error" class="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert" data-testid="tasks-error">{{ error }}</p>
      <DataTable tone="plain" :columns="taskColumns" :rows="tasks" :loading="!loaded" :empty-text="tr('No tasks yet.')" :row-test-id="(t) => `task-${t.id}`" min-width="900px">
        <template #cell-name="{ row: t }"><span class="font-semibold text-gray-900">{{ t.name }}</span></template>
        <template #cell-assigneeName="{ row: t }"><span v-if="t.assigneeName" data-no-translate>{{ t.assigneeName }}</span><span v-else class="text-gray-400">—</span></template>
        <template #cell-priority="{ row: t }"><span :class="t.priority === 'URGENT' || t.priority === 'HIGH' ? 'font-semibold text-red-700' : ''">{{ label(t.priority) }}</span></template>
        <template #cell-status="{ row: t }">
          <span class="rounded px-2 py-1 text-xs font-medium" :class="statusClass(t)">{{ label(t.status) }}</span>
        </template>
        <template #cell-dueDate="{ row: t }">
          <span v-if="t.dueDate" data-no-translate>{{ formatDate(t.dueDate) }}</span><span v-else class="text-gray-400">—</span>
          <span v-if="t.overdue" class="ml-2 rounded bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700" :data-testid="`task-overdue-${t.id}`">Overdue</span>
        </template>
        <template #cell-completionPercentage="{ row: t }">{{ t.completionPercentage || 0 }}%</template>
        <template #cell-actions="{ row: t }">
          <div class="flex flex-wrap justify-end gap-2">
            <button v-if="t.canStart && started" type="button" class="btn btn-sm" :data-testid="`task-start-${t.id}`" :disabled="busy" @click="setStatus(t, started)">Start work</button>
            <button v-if="t.open && done" type="button" class="btn btn-sm btn-primary" :data-testid="`task-done-${t.id}`" :disabled="busy" @click="setStatus(t, done)">Mark done</button>
            <RowActionForm :label="tr('Edit')" tone="plain" size="md" :testid="`task-edit-${t.id}`" :fields="taskFields(t)" :action="(v) => save(t, v)" />
            <RowActionForm :label="tr('Delete')" look="danger" tone="plain" :testid="`task-delete-${t.id}`" :hint="deleteHint(t)" :fields="[]" :action="() => remove(t)" />
          </div>
        </template>
        <template #expanded="{ row: t }">
          <p v-if="t.description" class="text-sm text-gray-700">{{ t.description }}</p>
          <p v-if="t.notes" class="mt-1 text-sm text-gray-500">{{ t.notes }}</p>
          <p v-if="!t.description && !t.notes" class="text-sm text-gray-500">—</p>
        </template>
      </DataTable>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import DataTable from '@/shared/components/DataTable.vue'
import RowActionForm from '@/shared/components/RowActionForm.vue'
import { tr, trf } from '@/i18n/autoText'
import { projectWorkApi, type ProjectTask, type TeamCandidate, type TeamMember, type WorkChoices } from '../api/construction.api'
import { body, failure, formatDate, label, options, phaseOptions } from './projectWork'

const props = defineProps<{
  projectId: string
  phases: { id: string; name: string }[]
  /** The values the forms offer, read once by the project page. */
  choices: WorkChoices
  /** Waiting for the company admin's approval: shown, nothing can be changed. */
  readOnly?: boolean
}>()
/** A task changed: its phase's progress may have moved. */
const emit = defineEmits<{ changed: [] }>()

const team = ref<TeamMember[]>([])
const candidates = ref<TeamCandidate[]>([])
const tasks = ref<ProjectTask[]>([])
const loaded = ref(false)
const busy = ref(false)
const error = ref('')

// What counts as open, and the statuses "Start work" and "Mark done" set, are the server's.
const started = computed(() => props.choices.defaults?.taskStartedStatus)
const done = computed(() => props.choices.defaults?.taskDoneStatus)
const teamError = ref('')
const statusClass = (t: ProjectTask) =>
  t.status === 'COMPLETED' ? 'bg-green-100 text-green-800' : t.status === 'BLOCKED' ? 'bg-amber-100 text-amber-800' : t.status === 'IN_PROGRESS' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'

const summary = computed(() =>
  trf('{{open}} open · {{overdue}} overdue · {{done}} done', {
    open: tasks.value.filter((t) => t.open).length,
    overdue: tasks.value.filter((t) => t.overdue).length,
    done: tasks.value.filter((t) => !t.open).length
  })
)
const removeHint = (m: TeamMember) => trf('{{name}} leaves the team. Their unfinished tasks become unassigned.', { name: m.name })
const deleteHint = (t: ProjectTask) =>
  tasks.value.some((x) => x.parentTaskId === t.id)
    ? trf('Delete the task "{{name}}" and its sub-tasks? This cannot be undone.', { name: t.name })
    : trf('Delete the task "{{name}}"? This cannot be undone.', { name: t.name })

const actions = computed(() => (props.readOnly ? [] : [{ key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }]))
const teamColumns = computed(() => [
  { key: 'name', label: tr('Name') },
  { key: 'email', label: tr('Email') },
  { key: 'role', label: tr('Role'), value: (m: TeamMember) => label(m.role) },
  { key: 'assignedDate', label: tr('On the team since') },
  ...actions.value
])
const taskColumns = computed(() => [
  { key: 'name', label: tr('Task') },
  { key: 'phaseName', label: tr('Phase') },
  { key: 'parentTaskName', label: tr('Part of'), value: (t: ProjectTask) => t.parentTaskName || '' },
  { key: 'assigneeName', label: tr('Assigned to'), value: (t: ProjectTask) => t.assigneeName || '' },
  { key: 'priority', label: tr('Priority'), value: (t: ProjectTask) => label(t.priority) },
  { key: 'status', label: tr('Status'), value: (t: ProjectTask) => label(t.status) },
  { key: 'dueDate', label: tr('Due date'), value: (t: ProjectTask) => t.dueDate || '' },
  { key: 'completionPercentage', label: tr('Done'), value: (t: ProjectTask) => Number(t.completionPercentage || 0) },
  ...actions.value
])

function memberFields(m?: TeamMember) {
  return [
    ...(m ? [] : [{ key: 'userId', label: tr('Person'), type: 'select' as const, required: true, options: candidates.value.map((c) => ({ value: c.userId, label: `${c.name} (${c.email})` })) }]),
    { key: 'role', label: tr('Role'), type: 'select' as const, required: true, options: options(props.choices.teamRoles), value: m?.role ?? props.choices.defaults?.teamRole ?? '' },
    { key: 'notes', label: tr('Note (optional)'), type: 'textarea' as const, maxlength: 2000, value: m?.notes ?? '' }
  ]
}

function taskFields(t?: ProjectTask) {
  const people = team.value.map((m) => ({ value: m.userId, label: m.name }))
  // Someone who left the team stays on their finished task.
  if (t?.assignedTo && !people.some((p) => p.value === t.assignedTo)) people.push({ value: t.assignedTo, label: t.assigneeName || '' })
  return [
    { key: 'name', label: tr('Task'), required: true, maxlength: 255, value: t?.name ?? '' },
    { key: 'phaseId', label: tr('Phase'), type: 'select' as const, required: true, options: phaseOptions(props.phases), value: t?.phaseId ?? (props.phases.length === 1 ? props.phases[0].id : '') },
    // One level of sub-tasks: a main task is one that is not itself a sub-task; a task with
    // sub-tasks cannot become one.
    ...(t && tasks.value.some((x) => x.parentTaskId === t.id)
      ? []
      : [{ key: 'parentTaskId', label: tr('Part of (main task)'), type: 'select' as const, options: tasks.value.filter((x) => !x.parentTaskId && x.id !== t?.id).map((x) => ({ value: x.id, label: x.name })), value: t?.parentTaskId ?? '' }]),
    { key: 'assignedTo', label: tr('Assigned to'), type: 'select' as const, options: people, value: t?.assignedTo ?? '' },
    { key: 'priority', label: tr('Priority'), type: 'select' as const, required: true, options: options(props.choices.priorities), value: t?.priority ?? props.choices.defaults?.priority ?? '' },
    ...(t ? [{ key: 'status', label: tr('Status'), type: 'select' as const, required: true, options: options(props.choices.taskStatuses), value: t.status }] : []),
    { key: 'startDate', label: tr('Start date'), type: 'date' as const, value: t?.startDate ?? '' },
    { key: 'dueDate', label: tr('Due date'), type: 'date' as const, value: t?.dueDate ?? '' },
    ...(t ? [{ key: 'completionPercentage', label: tr('Done (%)'), type: 'number' as const, min: 0, max: 100, step: 1, value: t.completionPercentage ?? 0 }] : []),
    { key: 'estimatedHours', label: tr('Estimated hours'), type: 'number' as const, min: 0, value: t?.estimatedHours ?? null },
    ...(t ? [{ key: 'actualHours', label: tr('Actual hours'), type: 'number' as const, min: 0, value: t.actualHours ?? null }] : []),
    { key: 'description', label: tr('Description'), type: 'textarea' as const, value: t?.description ?? '' },
    ...(t ? [{ key: 'notes', label: tr('Notes'), type: 'textarea' as const, value: t.notes ?? '' }] : [])
  ]
}

/** Each list on its own: one that fails does not hide the others, and says so where it is. */
async function load() {
  const id = props.projectId
  const [tm, cand, ts] = await Promise.allSettled([projectWorkApi.team(id), projectWorkApi.candidates(id), projectWorkApi.tasks(id)])
  teamError.value = tm.status === 'rejected' ? failure(tm.reason) : ''
  error.value = ts.status === 'rejected' ? failure(ts.reason) : ''
  if (tm.status === 'fulfilled') team.value = tm.value
  if (cand.status === 'fulfilled') candidates.value = cand.value
  if (ts.status === 'fulfilled') tasks.value = ts.value
  loaded.value = true
}

async function reload() {
  await load()
}

// RowActionForm shows a rejection in its pop-up, so these let it through.
async function addMember(v: Record<string, unknown>) {
  await projectWorkApi.addMember(props.projectId, body(v) as { userId: string })
  await reload()
}
async function changeMember(m: TeamMember, v: Record<string, unknown>) {
  await projectWorkApi.changeMember(props.projectId, m, body(v))
  await reload()
}
async function removeMember(m: TeamMember) {
  await projectWorkApi.removeMember(props.projectId, m.id)
  await reload()
}
async function save(t: ProjectTask | null, v: Record<string, unknown>) {
  if (t) await projectWorkApi.updateTask(props.projectId, t.id, body(v))
  else await projectWorkApi.createTask(props.projectId, body(v))
  await reload()
  emit('changed')
}
async function remove(t: ProjectTask) {
  await projectWorkApi.deleteTask(props.projectId, t.id)
  await reload()
  emit('changed')
}
async function setStatus(t: ProjectTask, status: string) {
  busy.value = true
  error.value = ''
  try {
    await projectWorkApi.setTaskStatus(props.projectId, t.id, status)
    await load()
    emit('changed')
  } catch (e) {
    error.value = failure(e)
  } finally {
    busy.value = false
  }
}

onMounted(reload)
watch(() => props.projectId, reload)
</script>
