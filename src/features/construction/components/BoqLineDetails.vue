<template>
  <!-- A line's place in the bill (section, number, kind, phase), its wastage, and what one unit costs,
       part by part. The kinds come from the server (`/choices`), the phases from the project. -->
  <div class="space-y-2" :data-testid="`line-details-${index}`">
    <div class="grid grid-cols-2 gap-2 sm:grid-cols-5">
      <label class="block text-xs"><span class="text-gray-500">Section</span>
        <input v-model.trim="line.section" list="boq-sections" maxlength="255" class="mt-0.5 w-full rounded-lg border border-gray-300 px-2 py-1.5 text-sm" :data-testid="`section-${index}`" />
      </label>
      <label class="block text-xs"><span class="text-gray-500">Item no.</span>
        <input v-model.trim="line.itemNumber" maxlength="50" placeholder="Auto" class="mt-0.5 w-full rounded-lg border border-gray-300 px-2 py-1.5 text-sm" :data-testid="`number-${index}`" />
      </label>
      <label class="block text-xs"><span class="text-gray-500">Kind</span>
        <select v-model="line.kind" class="mt-0.5 w-full rounded-lg border border-gray-300 px-2 py-1.5 text-sm" :data-testid="`kind-${index}`">
          <option v-for="k in kinds" :key="k" :value="k">{{ label(k) }}</option>
        </select>
      </label>
      <label class="block text-xs"><span class="text-gray-500">Phase</span>
        <select v-model="line.phaseId" class="mt-0.5 w-full rounded-lg border border-gray-300 px-2 py-1.5 text-sm" :data-testid="`phase-${index}`">
          <option :value="null">—</option>
          <option v-for="p in phases" :key="p.id" :value="p.id">{{ p.name }}</option>
        </select>
      </label>
      <label class="block text-xs"><span class="text-gray-500">Wastage %</span>
        <input v-model.number="line.wastagePercent" type="number" min="0" max="100" step="any" class="mt-0.5 w-full rounded-lg border border-gray-300 px-2 py-1.5 text-sm" :data-testid="`wastage-${index}`" />
      </label>
    </div>

    <button type="button" class="text-xs font-semibold text-primary-700 hover:underline" :data-testid="`breakdown-toggle-${index}`" @click="open = !open">
      {{ breakdownLabel() }}
    </button>
    <div v-if="open" class="space-y-2 rounded-lg bg-gray-50 p-2" :data-testid="`breakdown-${index}`">
      <p class="text-xs text-gray-500">What one unit of this line takes. When there are parts, they set the unit price.</p>
      <div v-for="(p, j) in line.components" :key="j" class="grid grid-cols-2 gap-2 sm:grid-cols-7">
        <select v-model="p.kind" :aria-label="tr('Part')" class="rounded-lg border border-gray-300 px-2 py-1.5 text-sm" :data-testid="`part-kind-${index}-${j}`">
          <option v-for="k in costKinds" :key="k" :value="k">{{ label(k) }}</option>
        </select>
        <input v-model.trim="p.description" :placeholder="tr('Description')" maxlength="255" class="rounded-lg border border-gray-300 px-2 py-1.5 text-sm sm:col-span-2" :data-testid="`part-desc-${index}-${j}`" />
        <input v-model.number="p.quantityPerUnit" type="number" min="0" step="any" :placeholder="tr('Per unit')" class="rounded-lg border border-gray-300 px-2 py-1.5 text-sm" :data-testid="`part-qty-${index}-${j}`" />
        <input v-model.trim="p.unit" maxlength="50" :placeholder="tr('Unit (bag, hour)')" class="rounded-lg border border-gray-300 px-2 py-1.5 text-sm" :data-testid="`part-unit-${index}-${j}`" />
        <input v-model.number="p.rate" type="number" min="0" step="0.01" :placeholder="tr('Rate')" class="rounded-lg border border-gray-300 px-2 py-1.5 text-sm" :data-testid="`part-rate-${index}-${j}`" />
        <button type="button" class="btn btn-ghost btn-sm" @click="line.components.splice(j, 1)">Remove</button>
      </div>
      <div class="flex items-center justify-between gap-2">
        <!-- Without the server's kinds a part would go with none: the button waits for them. -->
        <button type="button" class="btn btn-outline btn-sm" :data-testid="`part-add-${index}`" :disabled="!costKinds.length" @click="line.components.push({ kind: defaultCostKind || costKinds[0], description: '', quantityPerUnit: null, unit: '', rate: null })">Add a cost part</button>
        <span v-if="line.components.length" class="text-xs font-semibold text-gray-700" data-no-translate>{{ unitCost() }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { tr, trf } from '@/i18n/autoText'
import { label, money } from './projectWork'
import { unitPriceOf } from './boqLines'

// The line is the editor's own reactive object: this block fills in its fields.
const props = defineProps<{ line: any; index: number; kinds: string[]; costKinds: string[]; defaultCostKind?: string; phases: { id: string; name: string }[]; currency: string }>()
const open = ref(props.line.components.length > 0)
const breakdownLabel = () => trf('Cost breakdown ({{n}})', { n: props.line.components.length })
const unitCost = () => trf('One unit costs {{price}}', { price: money(unitPriceOf(props.line), props.currency) })
</script>
