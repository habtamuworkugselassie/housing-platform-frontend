<template>
  <!-- Planned against spent, revised by the approved change orders. Every figure is the server's. -->
  <div class="bg-white rounded-lg shadow p-6" data-testid="project-budget">
    <h3 class="text-lg font-semibold text-gray-900">Budget</h3>
    <p v-if="error" class="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert" data-testid="budget-error">{{ error }}</p>
    <template v-else-if="b">
      <p v-if="b.overBudget" class="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700" role="alert" data-testid="budget-over">
        {{ overText }}
      </p>
      <dl class="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <div v-for="f in figures" :key="f.key" class="rounded-lg border border-gray-200 p-3" :data-testid="`budget-${f.key}`">
          <dt class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ f.label }}</dt>
          <dd class="mt-1 text-lg font-bold" :class="f.warn ? 'text-red-700' : 'text-gray-900'" data-no-translate>{{ f.value }}</dd>
        </div>
      </dl>
      <p v-if="b.plannedEndDate" class="mt-3 text-sm text-gray-600" data-testid="budget-end">{{ endText }}</p>
      <h4 class="mt-6 mb-2 text-sm font-semibold text-gray-900">By phase</h4>
      <DataTable tone="plain" :columns="columns" :rows="b.phases" :searchable="false" :empty-text="tr('No phases yet.')" :row-test-id="(p) => `budget-phase-${p.phaseId}`" min-width="760px">
        <template #cell-name="{ row: p }"><span class="font-semibold text-gray-900">{{ p.name }}</span></template>
        <template #cell-budget="{ row: p }"><span data-no-translate>{{ money(p.budget, b.currency) }}</span></template>
        <template #cell-approvedChanges="{ row: p }"><span data-no-translate>{{ money(p.approvedChanges, b.currency) }}</span></template>
        <template #cell-revisedBudget="{ row: p }"><span data-no-translate>{{ money(p.revisedBudget, b.currency) }}</span></template>
        <template #cell-actualCost="{ row: p }"><span data-no-translate>{{ money(p.actualCost, b.currency) }}</span></template>
        <template #cell-variance="{ row: p }">
          <span :class="p.overBudget ? 'font-semibold text-red-700' : 'text-gray-900'" data-no-translate>{{ money(p.variance, b.currency) }}</span>
          <span v-if="p.overBudget" class="ml-2 rounded bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700" :data-testid="`budget-phase-over-${p.phaseId}`">Over budget</span>
        </template>
      </DataTable>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import DataTable from '@/shared/components/DataTable.vue'
import { tr, trf } from '@/i18n/autoText'
import { projectWorkApi, type BudgetSummary, type PhaseBudget } from '../api/construction.api'
import { failure, formatDate, money } from './projectWork'

const props = defineProps<{ projectId: string }>()

const b = ref<BudgetSummary | null>(null)
const error = ref('')

const figures = computed(() => {
  const s = b.value!
  return [
    { key: 'original', label: tr('Original budget'), value: money(s.originalBudget, s.currency) },
    { key: 'approved', label: tr('Approved changes'), value: money(s.approvedChanges, s.currency) },
    { key: 'revised', label: tr('Revised budget'), value: money(s.revisedBudget, s.currency) },
    { key: 'spent', label: tr('Spent'), value: money(s.spent, s.currency), warn: s.overBudget },
    { key: 'committed', label: tr('Materials ordered'), value: money(s.committed, s.currency) },
    { key: 'remaining', label: tr('Remaining'), value: money(s.remaining, s.currency), warn: s.overBudget },
    { key: 'pending', label: tr('Changes waiting for a decision'), value: money(s.pendingChanges, s.currency) }
  ]
})
const overText = computed(() =>
  trf('Spending is over the revised budget by {{amount}}.', { amount: money(-(b.value?.remaining ?? 0), b.value?.currency) })
)
const endText = computed(() => {
  const s = b.value!
  return s.approvedDays
    ? trf('Planned end {{planned}}; with the approved changes ({{days}} days) it is {{revised}}.', {
        planned: formatDate(s.plannedEndDate),
        days: s.approvedDays,
        revised: formatDate(s.revisedEndDate)
      })
    : trf('Planned end {{planned}}.', { planned: formatDate(s.plannedEndDate) })
})
const columns = computed(() => [
  { key: 'name', label: tr('Phase') },
  { key: 'budget', label: tr('Budget'), value: (p: PhaseBudget) => Number(p.budget ?? 0) },
  { key: 'approvedChanges', label: tr('Approved changes'), value: (p: PhaseBudget) => Number(p.approvedChanges) },
  { key: 'revisedBudget', label: tr('Revised budget'), value: (p: PhaseBudget) => Number(p.revisedBudget ?? 0) },
  { key: 'actualCost', label: tr('Spent'), value: (p: PhaseBudget) => Number(p.actualCost) },
  { key: 'variance', label: tr('Left'), value: (p: PhaseBudget) => Number(p.variance ?? 0) }
])

async function load() {
  error.value = ''
  try {
    b.value = await projectWorkApi.budget(props.projectId)
  } catch (e) {
    error.value = failure(e)
  }
}

onMounted(load)
watch(() => props.projectId, load)
defineExpose({ load })
</script>
