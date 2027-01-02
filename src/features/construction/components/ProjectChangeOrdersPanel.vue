<template>
  <!-- Variations: a change of scope with what it adds to the cost and the time. Proposed, then
       approved or rejected by someone other than who asked (the server decides who may). -->
  <div class="bg-white rounded-lg shadow p-6" data-testid="project-change-orders">
    <div class="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h3 class="text-lg font-semibold text-gray-900">Change orders</h3>
        <p class="text-sm text-gray-500">Someone other than the person who asked approves a change. Approved changes revise the budget and the end date.</p>
      </div>
      <RowActionForm v-if="!readOnly" :label="tr('Propose a change')" look="primary" tone="plain" size="md" testid="change-add" :fields="fields()" :action="(v) => save(null, v)" />
    </div>
    <p v-if="error" class="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert" data-testid="changes-error">{{ error }}</p>
    <DataTable tone="plain" :columns="columns" :rows="changes" :loading="!loaded" :empty-text="tr('No change orders yet.')" :row-test-id="(c) => `change-${c.id}`" min-width="900px">
      <template #cell-number="{ row: c }"><span class="font-medium text-gray-500" data-no-translate>CO-{{ String(c.number).padStart(3, '0') }}</span></template>
      <template #cell-title="{ row: c }"><span class="font-semibold text-gray-900">{{ c.title }}</span></template>
      <template #cell-costImpact="{ row: c }"><span :class="c.costImpact > 0 ? 'text-red-700' : c.costImpact < 0 ? 'text-green-700' : ''" data-no-translate>{{ c.costImpact > 0 ? '+' : '' }}{{ money(c.costImpact, currency) }}</span></template>
      <template #cell-timeImpactDays="{ row: c }"><span data-no-translate>{{ c.timeImpactDays > 0 ? '+' : '' }}{{ c.timeImpactDays }}</span></template>
      <template #cell-status="{ row: c }">
        <span class="rounded px-2 py-1 text-xs font-medium" :class="c.status === 'APPROVED' ? 'bg-green-100 text-green-800' : c.status === 'REJECTED' ? 'bg-red-100 text-red-700' : c.status === 'PROPOSED' ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-gray-700'">{{ label(c.status) }}</span>
      </template>
      <template #cell-requesterName="{ row: c }"><span data-no-translate>{{ c.requesterName || '—' }}</span></template>
      <template #cell-actions="{ row: c }">
        <!-- Who may decide, change or withdraw is the server's answer (canDecide, canEdit). -->
        <div v-if="c.canDecide || c.canEdit" class="flex flex-wrap justify-end gap-2">
          <template v-if="c.canDecide">
            <RowActionForm :label="tr('Approve')" look="primary" tone="plain" :testid="`change-approve-${c.id}`" :hint="approveHint(c)" :fields="noteField" :action="(v) => decide(c, true, v)" />
            <RowActionForm :label="tr('Reject')" look="danger" tone="plain" :testid="`change-reject-${c.id}`" :fields="noteField" :action="(v) => decide(c, false, v)" />
          </template>
          <template v-if="c.canEdit">
            <RowActionForm :label="tr('Edit')" tone="plain" size="md" :testid="`change-edit-${c.id}`" :fields="fields(c)" :action="(v) => save(c, v)" />
            <RowActionForm :label="tr('Withdraw')" look="danger" tone="plain" :testid="`change-cancel-${c.id}`" :hint="tr('The change order stays on the list as withdrawn.')" :fields="[]" :action="() => cancel(c)" />
          </template>
        </div>
      </template>
      <template #expanded="{ row: c }">
        <p class="whitespace-pre-line text-sm text-gray-700">{{ c.description }}</p>
        <p v-if="c.reason || c.phaseName" class="mt-1 text-sm text-gray-500">{{ [c.reason ? label(c.reason) : '', c.phaseName || ''].filter(Boolean).join(' · ') }}</p>
        <p v-if="c.deciderName" class="mt-1 text-sm text-gray-500" data-no-translate>{{ decidedLine(c) }}</p>
      </template>
    </DataTable>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import DataTable from '@/shared/components/DataTable.vue'
import RowActionForm from '@/shared/components/RowActionForm.vue'
import { tr, trf } from '@/i18n/autoText'
import { projectWorkApi, type ChangeOrder, type WorkChoices } from '../api/construction.api'
import { body, failure, label, money, options, phaseOptions, formatDate } from './projectWork'

const props = defineProps<{ projectId: string; phases: { id: string; name: string }[]; choices: WorkChoices; currency?: string | null; readOnly?: boolean }>()
/** A change was decided or withdrawn: the budget beside it is read again. */
const emit = defineEmits<{ changed: [] }>()

const changes = ref<ChangeOrder[]>([])
const error = ref('')
const loaded = ref(false)

// Computed, so the label follows the reader's language when it is switched on the page.
const noteField = computed(() => [{ key: 'note', label: tr('Note (optional)'), type: 'textarea' as const, maxlength: 2000 }])
const approveHint = (c: ChangeOrder) =>
  trf('Approving adds {{cost}} to the budget and {{days}} days to the end date.', { cost: money(c.costImpact, props.currency), days: c.timeImpactDays })
const decidedLine = (c: ChangeOrder) =>
  [trf('Decided by {{name}}', { name: c.deciderName }), formatDate(c.decidedAt), c.decisionNote || ''].filter(Boolean).join(' · ')

const columns = computed(() => [
  { key: 'number', label: '#', value: (c: ChangeOrder) => c.number },
  { key: 'title', label: tr('Change') },
  { key: 'costImpact', label: tr('Cost'), value: (c: ChangeOrder) => Number(c.costImpact) },
  { key: 'timeImpactDays', label: tr('Days'), value: (c: ChangeOrder) => c.timeImpactDays },
  { key: 'status', label: tr('Status'), value: (c: ChangeOrder) => label(c.status) },
  { key: 'requesterName', label: tr('Asked by'), value: (c: ChangeOrder) => c.requesterName || '' },
  ...(props.readOnly ? [] : [{ key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }])
])

function fields(c?: ChangeOrder) {
  return [
    { key: 'title', label: tr('Title'), required: true, maxlength: 255, value: c?.title ?? '' },
    { key: 'description', label: tr('What changes and why'), type: 'textarea' as const, required: true, value: c?.description ?? '' },
    { key: 'reason', label: tr('Reason'), type: 'select' as const, options: options(props.choices.changeOrderReasons), value: c?.reason ?? '' },
    { key: 'costImpact', label: tr('Cost change (negative when it saves money)'), type: 'number' as const, required: true, value: c?.costImpact ?? 0 },
    { key: 'timeImpactDays', label: tr('Days added (negative when it saves time)'), type: 'number' as const, step: 1, value: c?.timeImpactDays ?? 0 },
    { key: 'phaseId', label: tr('Phase'), type: 'select' as const, options: phaseOptions(props.phases), value: c?.phaseId ?? '' }
  ]
}

async function load() {
  error.value = ''
  try {
    changes.value = await projectWorkApi.changeOrders(props.projectId)
  } catch (e) {
    error.value = failure(e)
  } finally {
    loaded.value = true
  }
}
// RowActionForm shows a refusal in its pop-up, so these let it through.
async function save(c: ChangeOrder | null, v: Record<string, unknown>) {
  await projectWorkApi.saveChangeOrder(props.projectId, c?.id ?? null, body(v))
  await load()
  emit('changed')
}
async function decide(c: ChangeOrder, approve: boolean, v: Record<string, unknown>) {
  await projectWorkApi.decideChangeOrder(props.projectId, c.id, approve, String(v.note || ''))
  await load()
  emit('changed')
}
async function cancel(c: ChangeOrder) {
  await projectWorkApi.cancelChangeOrder(props.projectId, c.id)
  await load()
  emit('changed')
}

onMounted(load)
watch(() => props.projectId, load)
</script>
