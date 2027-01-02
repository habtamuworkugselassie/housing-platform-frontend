<template>
  <!-- A timeline of the dates the project already holds: each phase from its start to its end,
       its tasks under it, and the milestones. A picture of the schedule, not a list of records. -->
  <div class="bg-white rounded-lg shadow p-6" data-testid="project-schedule">
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h3 class="text-lg font-semibold text-gray-900">Schedule</h3>
        <p class="text-sm text-gray-500">Phases and their tasks from start to due date, with the milestones. Red is late.</p>
      </div>
      <div class="flex flex-wrap gap-3 text-xs text-gray-600">
        <span class="flex items-center gap-1"><span class="inline-block h-2 w-4 rounded bg-primary-500" />Phase</span>
        <span class="flex items-center gap-1"><span class="inline-block h-2 w-4 rounded bg-sky-400" />Task</span>
        <span class="flex items-center gap-1"><span class="inline-block h-2.5 w-2.5 rotate-45 bg-amber-500" />Milestone</span>
        <span class="flex items-center gap-1"><span class="inline-block h-3 w-0.5 bg-red-500" />Today</span>
      </div>
    </div>
    <p v-if="error" class="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert" data-testid="schedule-error">{{ error }}</p>
    <p v-else-if="!dated" class="py-8 text-center text-sm text-gray-500" data-testid="schedule-empty">Give the phases, tasks or milestones dates to see them here.</p>
    <div v-else class="overflow-x-auto">
      <div class="min-w-[760px]">
        <!-- Months along the top -->
        <div class="relative ml-56 h-6 border-b border-gray-200 text-xs text-gray-500">
          <span v-for="m in months" :key="m.left" class="absolute top-0 whitespace-nowrap border-l border-gray-200 pl-1" :style="{ left: m.left + '%' }" data-no-translate>{{ m.label }}</span>
        </div>
        <div class="relative">
          <div v-if="todayAt >= 0 && todayAt <= 100" class="pointer-events-none absolute bottom-0 top-0 z-10 w-0.5 bg-red-500" :style="{ left: `calc(14rem + (100% - 14rem) * ${todayAt / 100})` }" data-testid="schedule-today" />
          <div v-for="r in rows" :key="r.key" class="flex items-center border-b border-gray-100 py-1.5" :data-testid="`schedule-${r.key}`">
            <div class="w-56 shrink-0 truncate pr-3 text-sm" :class="r.kind === 'phase' ? 'font-semibold text-gray-900' : 'pl-4 text-gray-700'" :title="r.name">{{ r.name }}</div>
            <div class="relative h-5 flex-1">
              <span
                v-if="r.kind === 'milestone'"
                class="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rotate-45"
                :class="r.late ? 'bg-red-500' : 'bg-amber-500'"
                :style="{ left: r.left + '%' }"
                :title="r.title"
              />
              <span
                v-else-if="r.width != null"
                class="absolute top-1/2 h-3 -translate-y-1/2 rounded"
                :class="r.late ? 'bg-red-400' : r.kind === 'phase' ? 'bg-primary-500' : 'bg-sky-400'"
                :style="{ left: r.left + '%', width: r.width + '%' }"
                :title="r.title"
                :data-testid="r.late ? `schedule-late-${r.key}` : undefined"
              >
                <span v-if="r.done" class="absolute inset-y-0 left-0 rounded bg-black/20" :style="{ width: r.done + '%' }" />
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { day, today as todayIso } from '@/shared/utils/deviceTime'
import { projectWorkApi, type Milestone, type ProjectTask } from '../api/construction.api'
import { failure, formatDate } from './projectWork'

interface Phase {
  id: string
  name: string
  sequence?: number
  status?: string
  startDate?: string | null
  plannedEndDate?: string | null
  actualEndDate?: string | null
  completionPercentage?: number | null
  /** The server's answer: not done and past its planned end. */
  overdue?: boolean
}
const props = defineProps<{ projectId: string; phases: Phase[] }>()

const tasks = ref<ProjectTask[]>([])
const milestones = ref<Milestone[]>([])
const error = ref('')

const DAY = 86_400_000
/** A day the server sends, at the reader's midnight (the shared reader also takes a date and time). */
const at = (d: string) => day(d)?.getTime() ?? NaN
const today = at(todayIso())

/**
 * Every dated thing, so the axis covers them all. Today is added only when it is near: a project
 * far from today would otherwise be squeezed into slivers. The today line shows only inside.
 */
const span = computed(() => {
  const days: number[] = []
  for (const p of props.phases) [p.startDate, p.plannedEndDate, p.actualEndDate].forEach((d) => d && days.push(at(d)))
  for (const t of tasks.value) [t.startDate, t.dueDate].forEach((d) => d && days.push(at(d)))
  for (const m of milestones.value) days.push(at(m.targetDate))
  const known = days.filter((d) => !Number.isNaN(d))
  if (!known.length) known.push(today)
  const first = Math.min(...known)
  const last = Math.max(...known)
  const near = Math.max(30 * DAY, (last - first) / 2)
  const from = Math.min(first, today >= first - near ? today : first) - 3 * DAY
  const to = Math.max(last, today <= last + near ? today : last) + 3 * DAY
  return { from, length: to - from }
})
const pos = (t: number) => ((t - span.value.from) / span.value.length) * 100
const todayAt = computed(() => pos(today))

/** Month labels, about twelve at most whatever the length, the first one always shown. */
const months = computed(() => {
  const end = span.value.from + span.value.length
  const count = Math.max(1, Math.round(span.value.length / (30.4 * DAY)))
  const step = Math.max(1, Math.ceil(count / 12))
  const label = (d: Date) => d.toLocaleDateString(undefined, { month: 'short', year: '2-digit' })
  const out: { left: number; label: string }[] = [{ left: 0, label: label(new Date(span.value.from)) }]
  const d = new Date(span.value.from)
  d.setDate(1)
  d.setMonth(d.getMonth() + step)
  while (d.getTime() < end) {
    const left = pos(d.getTime())
    if (left - out[out.length - 1].left > 4) out.push({ left, label: label(d) })
    d.setMonth(d.getMonth() + step)
  }
  return out
})

/** A bar from start to end; with only one of them, a short mark at that day. */
function bar(start?: string | null, end?: string | null) {
  const s = start ? at(start) : end ? at(end) - DAY : null
  const e = end ? at(end) : start ? at(start) + DAY : null
  if (s === null || e === null) return null
  return { left: pos(Math.min(s, e)), width: Math.max(0.6, pos(Math.max(s, e) + DAY) - pos(Math.min(s, e))) }
}

const rows = computed(() => {
  const out: any[] = []
  for (const p of [...props.phases].sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0))) {
    const end = p.actualEndDate || p.plannedEndDate
    const b = bar(p.startDate, end)
    // Always the phase's row, with no bar when it has no dates, so its tasks are drawn under it.
    out.push({ key: `phase-${p.id}`, kind: 'phase', name: p.name, ...(b ?? {}), late: !!p.overdue, done: p.completionPercentage || 0, title: `${p.name}: ${formatDate(p.startDate)} – ${formatDate(end)}` })
    for (const t of tasks.value.filter((x) => x.phaseId === p.id)) {
      const tb = bar(t.startDate, t.dueDate)
      if (tb) out.push({ key: `task-${t.id}`, kind: 'task', name: t.name, ...tb, late: t.overdue, done: t.completionPercentage || 0, title: `${t.name}: ${formatDate(t.startDate)} – ${formatDate(t.dueDate)}` })
    }
  }
  for (const m of milestones.value) {
    if (Number.isNaN(at(m.targetDate))) continue
    out.push({ key: `milestone-${m.id}`, kind: 'milestone', name: m.name, left: pos(at(m.targetDate) + DAY / 2), late: m.overdue, title: `${m.name}: ${formatDate(m.targetDate)}` })
  }
  return out
})

/** Something has a date: phases without any are listed but draw nothing. */
const dated = computed(() => rows.value.some((r) => r.width != null || r.kind === 'milestone'))

async function load() {
  error.value = ''
  try {
    const [ts, ms] = await Promise.all([projectWorkApi.tasks(props.projectId), projectWorkApi.milestones(props.projectId)])
    tasks.value = ts
    milestones.value = ms
  } catch (e) {
    error.value = failure(e)
  }
}

onMounted(load)
watch(() => props.projectId, load)
</script>
