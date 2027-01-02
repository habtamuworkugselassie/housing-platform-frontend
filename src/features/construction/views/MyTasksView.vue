<template>
  <WorkspaceLayout active="myTasks">
    <div class="mb-6">
      <h1 class="text-3xl font-bold text-gray-900">My tasks</h1>
      <p class="mt-2 text-sm text-gray-600" data-testid="my-tasks-summary">{{ summary }}</p>
    </div>
    <p v-if="error" class="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert" data-testid="my-tasks-error">{{ error }}</p>
    <DataTable tone="plain" :columns="columns" :rows="tasks" :loading="loading" :empty-text="tr('No tasks have been given to you.')" :row-test-id="(t) => `my-task-${t.id}`" min-width="860px">
      <template #cell-name="{ row: t }"><span class="font-semibold text-gray-900">{{ t.name }}</span></template>
      <template #cell-projectName="{ row: t }">
        <router-link :to="`/workspace/construction/projects/${t.projectId}?tab=tasks`" class="text-primary-700 hover:text-primary-900" data-no-translate>{{ t.projectName }}</router-link>
      </template>
      <template #cell-status="{ row: t }">{{ label(t.status) }}</template>
      <template #cell-dueDate="{ row: t }">
        <span v-if="t.dueDate" data-no-translate>{{ formatDate(t.dueDate) }}</span><span v-else class="text-gray-400">—</span>
        <span v-if="t.overdue" class="ml-2 rounded bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700" :data-testid="`my-task-overdue-${t.id}`">Overdue</span>
      </template>
      <template #cell-completionPercentage="{ row: t }">{{ t.completionPercentage || 0 }}%</template>
      <template #cell-actions="{ row: t }">
        <div v-if="t.open && defaults" class="flex flex-wrap justify-end gap-2">
          <button v-if="t.canStart" type="button" class="btn btn-sm" :data-testid="`my-task-start-${t.id}`" :disabled="busy" @click="setStatus(t, defaults.taskStartedStatus)">Start work</button>
          <button type="button" class="btn btn-sm btn-primary" :data-testid="`my-task-done-${t.id}`" :disabled="busy" @click="markDone(t)">Mark done</button>
        </div>
      </template>
      <template #expanded="{ row: t }">
        <p v-if="t.parentTaskName" class="text-sm text-gray-500">{{ partOf(t) }}</p>
        <p v-if="t.description" class="text-sm text-gray-700">{{ t.description }}</p>
        <p v-if="!t.description && !t.parentTaskName" class="text-sm text-gray-500">—</p>
      </template>
    </DataTable>
  </WorkspaceLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import DataTable from '@/shared/components/DataTable.vue'
import { membershipReadOnly } from '@/features/workspace/pendingMembership'
import { confirmDialog } from '@/shared/dialogs'
import { tr, trf } from '@/i18n/autoText'
import { projectWorkApi, type ProjectTask } from '../api/construction.api'
import { failure, formatDate, label } from '../components/projectWork'

const tasks = ref<ProjectTask[]>([])
const loading = ref(true)
const busy = ref(false)
const error = ref('')

// The statuses "Start work" and "Mark done" set are the server's (its /choices defaults).
const defaults = ref<Record<string, string> | null>(null)
const partOf = (t: ProjectTask) => trf('Part of "{{name}}"', { name: t.parentTaskName })
const summary = computed(() =>
  trf('The tasks given to you in every project: {{open}} open, {{overdue}} overdue.', {
    open: tasks.value.filter((t) => t.open).length,
    overdue: tasks.value.filter((t) => t.overdue).length
  })
)
// Waiting for the company admin's approval: shown, nothing can be changed.
const columns = computed(() => [
  { key: 'name', label: tr('Task') },
  { key: 'projectName', label: tr('Project'), value: (t: ProjectTask) => t.projectName || '' },
  { key: 'phaseName', label: tr('Phase') },
  { key: 'status', label: tr('Status'), value: (t: ProjectTask) => label(t.status) },
  { key: 'dueDate', label: tr('Due date'), value: (t: ProjectTask) => t.dueDate || '' },
  { key: 'completionPercentage', label: tr('Done'), value: (t: ProjectTask) => Number(t.completionPercentage || 0) },
  ...(membershipReadOnly.value ? [] : [{ key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }])
])

async function load() {
  error.value = ''
  try {
    tasks.value = await projectWorkApi.myTasks()
    // The choices are the same in every project: read them through the first one.
    if (!defaults.value && tasks.value.length) defaults.value = (await projectWorkApi.choices(tasks.value[0].projectId as string)).defaults
  } catch (e) {
    error.value = failure(e)
  } finally {
    loading.value = false
  }
}
/** Done sets 100% and may complete the phase, and this page has no way back: it asks first. */
async function markDone(t: ProjectTask) {
  if (!(await confirmDialog(trf('Mark "{{name}}" done? It goes to 100%, and its phase may be completed with it. It can be reopened from the project\'s Tasks tab.', { name: t.name })))) return
  await setStatus(t, defaults.value!.taskDoneStatus)
}
async function setStatus(t: ProjectTask, status: string) {
  busy.value = true
  error.value = ''
  try {
    await projectWorkApi.setTaskStatus(t.projectId as string, t.id, status)
    await load()
  } catch (e) {
    error.value = failure(e)
  } finally {
    busy.value = false
  }
}

onMounted(load)
</script>
