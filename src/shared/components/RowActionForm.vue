<template>
  <!-- A row's action that needs something typed (a note, a reference, a quantity, a record's own
       fields). A table only shows records: nothing is typed in a cell. The row keeps a button, the
       fields open in the shared pop-up, and a failure is shown there (docs/BOUNDARIES.md). -->
  <PopUpForm ref="form" :label="label" :title="title || label" :testid="testid" :tone="tone" :size="size" top :button-class="look === 'primary' ? 'btn-primary' : look === 'danger' ? 'btn-danger' : ''" :disabled="disabled" :closeable="!busy" @open="start">
    <form class="space-y-3 text-left" novalidate :data-testid="`${testid}-form`" @submit.prevent="submit">
      <p v-if="hint" class="text-sm" :class="soft">{{ hint }}</p>
      <label v-for="f in fields" :key="f.key" class="block text-xs font-semibold" :class="f.type === 'checkbox' ? 'flex items-center gap-2 ' + soft : soft">
        <template v-if="f.type !== 'checkbox'">{{ f.label }}<span v-if="f.required" class="ml-0.5 text-red-600" aria-hidden="true">*</span></template>
        <textarea v-if="f.type === 'textarea'" v-model="values[f.key]" rows="3" :maxlength="f.maxlength" :aria-required="f.required || undefined" :class="box" :data-testid="`${testid}-${f.key}`" />
        <input v-else-if="f.type === 'checkbox'" v-model="values[f.key]" type="checkbox" :data-testid="`${testid}-${f.key}`" />
        <input v-else-if="f.type === 'number'" v-model.number="values[f.key]" type="number" :min="f.min" :max="f.max" :step="f.step ?? 'any'" :aria-required="f.required || undefined" :class="box" :data-testid="`${testid}-${f.key}`" @input="unreadable[f.key] = ($event.target as HTMLInputElement).validity?.badInput === true" />
        <select v-else-if="f.type === 'select'" v-model="values[f.key]" :aria-required="f.required || undefined" :class="box" :data-testid="`${testid}-${f.key}`">
          <option v-if="f.required" value="" disabled>{{ tr('Choose…') }}</option>
          <option v-else value="">—</option>
          <option v-for="o in f.options || []" :key="o.value" :value="o.value">{{ o.label }}</option>
        </select>
        <input v-else-if="f.type === 'file'" type="file" :accept="f.accept" :class="box" :data-testid="`${testid}-${f.key}`" @change="values[f.key] = ($event.target as HTMLInputElement).files?.[0] ?? null" />
        <input v-else-if="f.type === 'date'" v-model="values[f.key]" type="date" :max="f.max" :aria-required="f.required || undefined" :class="box" :data-testid="`${testid}-${f.key}`" @input="unreadable[f.key] = ($event.target as HTMLInputElement).validity?.badInput === true" />
        <input v-else v-model="values[f.key]" type="text" :maxlength="f.maxlength" :aria-required="f.required || undefined" :class="box" :data-testid="`${testid}-${f.key}`" />
        <template v-if="f.type === 'checkbox'">{{ f.label }}</template>
        <span v-if="fieldError(f)" class="mt-1 block font-normal text-red-600" role="alert" :data-testid="`${testid}-${f.key}-error`">{{ fieldError(f) }}</span>
      </label>
      <p v-if="missing" class="text-xs" :class="soft" :data-testid="`${testid}-missing`">Fill in the fields marked *.</p>
      <p v-if="error" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert" :data-testid="`${testid}-error`">{{ error }}</p>
      <div class="flex justify-end">
        <button type="submit" class="btn btn-sm" :class="look === 'danger' ? 'btn-danger' : 'btn-primary'" :disabled="busy || missing || invalid" :data-testid="`${testid}-submit`">{{ submitLabel || label }}</button>
      </div>
    </form>
  </PopUpForm>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import PopUpForm from './PopUpForm.vue'
import { tr, trf } from '@/i18n/autoText'

interface Field {
  key: string
  label: string
  type?: 'text' | 'textarea' | 'number' | 'checkbox' | 'select' | 'date' | 'file'
  /** A file field's accepted kinds, as the input's `accept`. It holds the chosen File, or null. */
  accept?: string
  /** A select's choices; an optional select also offers "—" (no value). */
  options?: { value: string; label: string }[]
  /** What the field holds when the form opens. */
  value?: unknown
  required?: boolean
  maxlength?: number
  min?: number
  /** A number field's highest value, or a date field's last day (`2027-01-02`). */
  max?: number | string
  /** A number field's step: 1 takes whole numbers only. */
  step?: number
}

const props = withDefaults(
  defineProps<{
    /** The row's button, and the pop-up's title unless `title` is given. */
    label: string
    title?: string
    hint?: string
    submitLabel?: string
    testid?: string
    tone?: 'admin' | 'plain'
    size?: 'sm' | 'md' | 'lg'
    /** How the row's button looks: the main action, one that removes or refuses, or neither. */
    look?: 'primary' | 'danger' | ''
    fields: Field[]
    disabled?: boolean
    /** Does the work with what was typed. The pop-up closes when it resolves; when it rejects, the
        server's words (or `failed`) are shown in the pop-up. */
    action: (values: Record<string, any>) => Promise<unknown>
    failed?: string
  }>(),
  { title: '', hint: '', submitLabel: '', testid: 'row-form', tone: 'admin', size: 'sm', look: '', disabled: false, failed: '' }
)

const form = ref<InstanceType<typeof PopUpForm> | null>(null)
const values = reactive<Record<string, any>>({})
const busy = ref(false)
const error = ref('')
const soft = computed(() => (props.tone === 'admin' ? 'text-admin-subtle' : 'text-gray-600'))
const box = computed(() =>
  props.tone === 'admin'
    ? 'mt-1 w-full rounded-lg border border-admin-line/30 bg-transparent px-3 py-2 text-sm font-normal text-admin-fg'
    : 'mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-normal text-gray-900'
)
const empty = (v: unknown) => v === null || v === undefined || String(v).trim() === ''
const missing = computed(() => props.fields.some((f) => f.required && empty(values[f.key])))
// A number or date box holding what the browser cannot read (a half-typed date) reports itself
// empty: sending that would clear the stored value, so it is refused here, as is a value outside
// the field's range or between its steps.
const unreadable = reactive<Record<string, boolean>>({})
function fieldError(f: Field): string {
  if (f.type === 'date') {
    if (unreadable[f.key]) return tr('Enter the whole date.')
    const d = values[f.key]
    if (typeof f.max === 'string' && typeof d === 'string' && d && d > f.max) return trf('Choose {{max}} or earlier.', { max: f.max })
    return ''
  }
  if (f.type !== 'number') return ''
  if (unreadable[f.key]) return tr('Enter a number.')
  const v = values[f.key]
  if (typeof v !== 'number') return ''
  if (f.min != null && v < f.min) return trf('Enter {{min}} or more.', { min: f.min })
  if (typeof f.max === 'number' && v > f.max) return trf('Enter {{max}} or less.', { max: f.max })
  if (f.step === 1 && !Number.isInteger(v)) return tr('Enter a whole number.')
  return ''
}
const invalid = computed(() => props.fields.some((f) => fieldError(f) !== ''))

function start() {
  error.value = ''
  for (const k of Object.keys(unreadable)) delete unreadable[k]
  for (const f of props.fields) values[f.key] = f.value ?? (f.type === 'checkbox' ? false : f.type === 'number' || f.type === 'file' ? null : '')
}

async function submit() {
  if (busy.value || missing.value || invalid.value) return
  busy.value = true
  error.value = ''
  try {
    const typed: Record<string, any> = {}
    for (const f of props.fields) typed[f.key] = typeof values[f.key] === 'string' ? values[f.key].trim() : values[f.key]
    await props.action(typed)
    form.value?.close()
  } catch (e: any) {
    // The server's words; what the screen itself refused; else the screen's wording for a failure.
    error.value = e?.response?.data?.message || (!e?.isAxiosError && !e?.request && e?.message) || props.failed || tr('The action could not be completed')
  } finally {
    busy.value = false
  }
}
</script>
