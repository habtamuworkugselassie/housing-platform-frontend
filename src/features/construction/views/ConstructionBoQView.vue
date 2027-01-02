<template>
  <WorkspaceLayout active="projects">
    <div class="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <router-link :to="`/workspace/construction/projects/${projectId}`" class="text-sm font-semibold text-primary-700 hover:underline">‹ {{ project?.name || $t('construction.project') }}</router-link>
        <h1 class="mt-1 text-3xl font-bold text-gray-900">{{ $t('boq.title') }}</h1>
        <p class="mt-2 text-sm text-gray-600">{{ $t('boq.subtitle') }}</p>
      </div>
      <button v-if="!editing && !readOnly" type="button" class="btn btn-primary" data-testid="new-boq" @click="startNew"><span class="material-icons" aria-hidden="true">add</span>{{ $t('boq.newBill') }}</button>
    </div>

    <p v-if="error" class="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert" data-testid="error">{{ error }}</p>
    <p v-if="choicesError" class="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800" role="alert" data-testid="choices-error">{{ choicesError }}</p>
    <p v-if="notice" class="mb-4 rounded-xl bg-green-50 px-4 py-3 text-sm font-medium text-green-800" role="status" data-testid="notice">{{ notice }}</p>

    <!-- Editor -->
    <PopUp v-if="editing" size="xl" :title="editing.id ? $t('common.edit') : $t('boq.newBill')" :closeable="!saving" :close-label="$t('common.close')" testid="boq-popup" @close="cancel">
    <form class="min-w-0 space-y-5" data-testid="boq-editor" @submit.prevent="save">
      <p v-if="error" class="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">{{ error }}</p>
      <div class="grid gap-4 sm:grid-cols-2">
        <label class="block text-sm">
          <span class="font-semibold text-gray-700">{{ $t('boq.name') }}</span>
          <input v-model.trim="form.name" required maxlength="255" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" data-testid="boq-name" />
        </label>
        <label class="block text-sm">
          <span class="font-semibold text-gray-700">{{ $t('boq.description') }}</span>
          <input v-model.trim="form.description" maxlength="1000" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" />
        </label>
      </div>
      <!-- Added on top of the lines' total. -->
      <div class="grid grid-cols-3 gap-4">
        <label class="block text-sm"><span class="font-semibold text-gray-700">Overhead %</span>
          <input v-model.number="form.overheadPercent" type="number" min="0" max="100" step="any" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" data-testid="overhead" />
        </label>
        <label class="block text-sm"><span class="font-semibold text-gray-700">Profit %</span>
          <input v-model.number="form.profitPercent" type="number" min="0" max="100" step="any" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" data-testid="profit" />
        </label>
        <label class="block text-sm"><span class="font-semibold text-gray-700">Contingency %</span>
          <input v-model.number="form.contingencyPercent" type="number" min="0" max="100" step="any" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" data-testid="contingency" />
        </label>
      </div>
      <label class="block text-sm">
        <span class="font-semibold text-gray-700">Design it is measured from</span>
        <select v-model="form.designDocumentId" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" data-testid="boq-design">
          <option :value="null">—</option>
          <option v-for="d in designs" :key="d.id" :value="d.id">{{ designOption(d) }}</option>
        </select>
        <span v-if="!designs.length" class="mt-1 block text-xs text-gray-500">Upload a plan, drawing or model on the project's Documents tab to choose it here.</span>
      </label>
      <label class="block text-sm">
        <span class="font-semibold text-gray-700">How the percentages are added</span>
        <select v-model="form.markupMethod" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" data-testid="markup-method">
          <option value="ON_LINES">Each on the lines' total</option>
          <option value="COMPOUNDED">Profit on cost and overhead, contingency on all</option>
        </select>
      </label>
      <datalist id="boq-sections"><option v-for="s in sectionNames" :key="s" :value="s" /></datalist>

      <!-- Lines: cards on phones, a table from md -->
      <div class="space-y-3 md:hidden">
        <div v-for="(line, i) in form.items" :key="line.key" class="min-w-0 rounded-xl border border-gray-200 p-3">
          <div class="flex items-start justify-between gap-2">
            <input v-model.trim="line.itemName" :placeholder="$t('boq.itemName')" class="min-w-0 flex-1 rounded-lg border border-gray-300 px-2 py-1.5 text-sm" />
            <button type="button" class="btn btn-ghost btn-sm" :aria-label="$t('common.remove')" @click="removeLine(i)"><span class="material-icons" aria-hidden="true">delete_outline</span></button>
          </div>
          <div class="mt-2 grid grid-cols-3 gap-2">
            <input v-model.number="line.quantity" type="number" min="0.01" step="any" :placeholder="$t('boq.qty')" class="w-full min-w-0 rounded-lg border border-gray-300 px-2 py-1.5 text-sm" />
            <input v-model.trim="line.unit" :placeholder="$t('market.unit')" class="w-full min-w-0 rounded-lg border border-gray-300 px-2 py-1.5 text-sm" />
            <input v-if="!line.components.length" v-model.number="line.unitPrice" type="number" min="0" step="0.01" :placeholder="$t('boq.price')" class="w-full min-w-0 rounded-lg border border-gray-300 px-2 py-1.5 text-sm" />
            <span v-else class="self-center text-sm font-semibold text-gray-700" data-no-translate>{{ money(unitPriceOf(line), currency) }}</span>
          </div>
          <div class="mt-2 flex items-center justify-between gap-2 text-xs">
            <button type="button" class="btn btn-outline btn-sm" @click="openPicker(i)"><span class="material-icons" aria-hidden="true">storefront</span>{{ line.listingId ? $t('boq.change') : $t('boq.pickFromCatalogue') }}</button>
            <span class="font-semibold text-gray-900">{{ money(lineTotal(line), currency) }}</span>
          </div>
          <p v-if="line.listingId" class="mt-2 flex min-w-0 items-center gap-1 text-xs text-gray-600">
            <span class="material-icons shrink-0 !text-[14px] text-primary-600" aria-hidden="true">link</span>
            <span class="min-w-0 flex-1 truncate">{{ line.listingTitle }} · {{ line.sellerName }}</span>
            <span v-if="drift(line) != null" class="shrink-0 font-semibold" :class="drift(line) > 0 ? 'text-amber-700' : 'text-green-700'">{{ $t('boq.nowPrice', { price: money(line.currentUnitPrice, currency) }) }}</span>
          </p>
          <BoqLineDetails class="mt-2" :line="line" :index="i" :kinds="kinds" :cost-kinds="costKinds" :default-cost-kind="choices?.defaults?.boqCostKind" :phases="phases" :currency="currency" />
        </div>
      </div>
      <div class="hidden overflow-x-auto md:block">
        <table class="w-full text-sm" data-testid="lines">
          <thead class="text-left text-xs uppercase tracking-wide text-gray-500">
            <tr><th class="w-8 py-2">#</th><th class="py-2">{{ $t('boq.itemName') }}</th><th class="w-24 py-2">{{ $t('boq.qty') }}</th><th class="w-24 py-2">{{ $t('market.unit') }}</th><th class="w-32 py-2">{{ $t('boq.unitPrice') }}</th><th class="w-32 py-2 text-right">{{ $t('boq.total') }}</th><th class="w-10"></th></tr>
          </thead>
          <tbody>
            <template v-for="(line, i) in form.items" :key="line.key">
            <tr class="border-t border-gray-100 align-top" :data-testid="`line-${i}`">
              <td class="py-2 text-gray-400">{{ i + 1 }}</td>
              <td class="py-2 pe-2">
                <input v-model.trim="line.itemName" :placeholder="$t('boq.itemName')" class="w-full rounded-lg border border-gray-300 px-2 py-1.5" :data-testid="`name-${i}`" />
                <div class="mt-1 flex flex-wrap items-center gap-2 text-xs">
                  <button type="button" class="btn btn-outline btn-sm" :data-testid="`pick-${i}`" @click="openPicker(i)"><span class="material-icons" aria-hidden="true">storefront</span>{{ line.listingId ? $t('boq.change') : $t('boq.pickFromCatalogue') }}</button>
                  <template v-if="line.listingId">
                    <router-link v-if="line.listingSlug" :to="`/marketplace/listings/${line.listingSlug}`" class="truncate text-primary-700 hover:underline">{{ line.listingTitle }} · {{ line.sellerName }}</router-link>
                    <span v-else class="text-gray-500">{{ line.listingTitle }}</span>
                    <span v-if="drift(line) != null" class="rounded-full px-2 py-0.5 font-semibold" :class="drift(line) > 0 ? 'bg-amber-100 text-amber-800' : 'bg-green-100 text-green-800'" :data-testid="`drift-${i}`">{{ $t('boq.nowPrice', { price: money(line.currentUnitPrice, currency) }) }}</span>
                    <span v-if="line.listingAvailable === false" class="rounded-full bg-gray-100 px-2 py-0.5 text-gray-600">{{ $t('boq.unavailable') }}</span>
                  </template>
                </div>
              </td>
              <td class="py-2 pe-2"><input v-model.number="line.quantity" type="number" min="0.01" step="any" required class="w-full rounded-lg border border-gray-300 px-2 py-1.5" :data-testid="`qty-${i}`" /></td>
              <td class="py-2 pe-2"><input v-model.trim="line.unit" class="w-full rounded-lg border border-gray-300 px-2 py-1.5" :data-testid="`unit-${i}`" /></td>
              <td class="py-2 pe-2">
                <input v-if="!line.components.length" v-model.number="line.unitPrice" type="number" min="0" step="0.01" class="w-full rounded-lg border border-gray-300 px-2 py-1.5" :data-testid="`price-${i}`" />
                <span v-else class="block py-1.5 font-semibold text-gray-700" :data-testid="`price-${i}`" data-no-translate>{{ money(unitPriceOf(line), currency) }}</span>
              </td>
              <td class="py-2 text-right font-semibold text-gray-900">{{ money(lineTotal(line), currency) }}</td>
              <td class="py-2 text-right"><button type="button" class="btn btn-ghost btn-sm" :aria-label="$t('common.remove')" @click="removeLine(i)"><span class="material-icons" aria-hidden="true">delete_outline</span></button></td>
            </tr>
            <tr class="align-top"><td></td><td colspan="6" class="pb-3 pe-2"><BoqLineDetails :line="line" :index="i" :kinds="kinds" :cost-kinds="costKinds" :default-cost-kind="choices?.defaults?.boqCostKind" :phases="phases" :currency="currency" /></td></tr>
            </template>
          </tbody>
          <tfoot>
            <tr class="border-t border-gray-200"><td colspan="5" class="py-3 text-right text-sm font-semibold text-gray-600">{{ $t('boq.estimatedTotal') }} <span class="font-normal text-gray-400">(estimate while typing; the saved bill shows the server's figure)</span></td><td class="py-3 text-right text-lg font-extrabold text-primary-800" data-testid="grand-total">{{ money(grandTotal, currency) }}</td><td></td></tr>
          </tfoot>
        </table>
      </div>
      <p class="flex items-baseline justify-between gap-2 md:hidden"><span class="text-sm font-semibold text-gray-600">{{ $t('boq.estimatedTotal') }}</span><span class="text-lg font-extrabold text-primary-800">{{ money(grandTotal, currency) }}</span></p>

      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn btn-outline" data-testid="add-line" @click="addLine()"><span class="material-icons" aria-hidden="true">add</span>{{ $t('boq.addLine') }}</button>
        <button type="button" class="btn btn-secondary" data-testid="add-from-catalogue" @click="openPicker(null)"><span class="material-icons" aria-hidden="true">storefront</span>{{ $t('boq.addFromCatalogue') }}</button>
        <span class="flex-1"></span>
        <button type="button" class="btn btn-ghost" @click="cancel">{{ $t('common.cancel') }}</button>
        <button type="submit" class="btn btn-primary" :disabled="saving" data-testid="save-boq"><span class="material-icons" aria-hidden="true">save</span>{{ saving ? $t('common.saving') : $t('common.save') }}</button>
      </div>
    </form>
    </PopUp>

    <!-- List (stays in place behind the editor pop-up) -->
    <div>
      <div v-if="loading" class="h-40 animate-pulse rounded-2xl bg-white" />
      <div v-else-if="!bills.length" class="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center" data-testid="boq-empty">
        <span class="material-icons !text-5xl text-gray-300" aria-hidden="true">receipt_long</span>
        <p class="mt-2 font-semibold text-gray-900">{{ $t('boq.emptyTitle') }}</p>
        <p class="mt-1 text-sm text-gray-500">{{ $t('boq.emptyText') }}</p>
      </div>
      <!-- The shared table; a bill's lines open under its row. -->
      <DataTable v-else tone="plain" :columns="columns" :rows="bills" :row-test-id="(b) => `bill-${b.id}`" min-width="640px">
        <template #cell-name="{ row: b }">
          <p class="font-bold text-gray-900">{{ b.name }}</p>
          <p class="text-xs text-gray-500">{{ $t('boq.lines', { n: b.items.length }) }} · {{ $t('boq.fromCatalogue', { n: b.items.filter((i) => i.listingId).length }) }}</p>
          <p v-if="b.designDocumentId" class="mt-1 text-xs">
            <button type="button" class="font-semibold text-primary-700 hover:underline" :data-testid="`design-${b.id}`" @click="openDesign(b)">{{ measuredFrom(b) }}</button>
            <span v-if="b.designDocumentLatest === false" class="ms-1 rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800" :data-testid="`design-newer-${b.id}`">A newer version of the design was uploaded after this bill was made.</span>
          </p>
        </template>
        <template #cell-status="{ row: b }">
          <span class="rounded-full px-2 py-0.5 text-[11px] font-bold" :class="b.status === 'APPROVED' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-700'">{{ label(b.status) }}</span>
          <p v-if="b.approvedAt" class="mt-1 text-[11px] text-gray-500" data-no-translate :data-testid="`approved-by-${b.id}`">{{ approvedOn(b) }}</p>
          <p v-if="b.preparedByName" class="mt-1 text-[11px] text-gray-500" data-no-translate>{{ preparedBy(b) }}</p>
          <p v-if="b.status === 'DRAFT' && !b.canApprove" class="mt-1 text-[11px] text-amber-700" :data-testid="`waiting-${b.id}`">Waiting for the project's manager or a company admin who did not prepare it to approve</p>
          <p v-if="b.status === 'REPLACED'" class="mt-1 text-[11px] text-gray-500">Replaced by a later approved bill</p>
        </template>
        <template #cell-total="{ row: b }">
          <p class="font-extrabold text-primary-800">{{ money(b.summary?.total ?? b.totalEstimatedCost, currency) }}</p>
          <p v-if="driftTotal(b) !== 0" class="mt-1 text-xs font-semibold" :class="driftTotal(b) > 0 ? 'text-amber-700' : 'text-green-700'" data-testid="bill-drift">{{ $t('boq.driftTotal', { amount: money(Math.abs(driftTotal(b)), currency), direction: driftTotal(b) > 0 ? $t('boq.up') : $t('boq.down') }) }}</p>
        </template>
        <template #cell-actions="{ row: b }">
          <div class="flex flex-wrap justify-end gap-2">
            <button v-if="orderable(b).length && !readOnly" type="button" class="btn btn-primary btn-sm" :data-testid="`order-${b.id}`" @click="ordering = b"><span class="material-icons" aria-hidden="true">local_shipping</span>{{ $t('boq.orderFromSuppliers') }}</button>
            <router-link :to="`/workspace/construction/projects/${projectId}/orders`" class="btn btn-outline btn-sm"><span class="material-icons" aria-hidden="true">receipt_long</span>{{ $t('projectOrders.title') }}</router-link>
            <button v-if="b.canApprove && !readOnly" type="button" class="btn btn-primary btn-sm" :data-testid="`approve-${b.id}`" @click="approve(b)">Approve</button>
            <template v-if="!readOnly && b.status === 'DRAFT'">
              <button type="button" class="btn btn-outline btn-sm" :data-testid="`edit-${b.id}`" @click="startEdit(b)"><span class="material-icons" aria-hidden="true">edit</span>{{ $t('common.edit') }}</button>
              <button type="button" class="btn btn-danger btn-sm" @click="remove(b)"><span class="material-icons" aria-hidden="true">delete_outline</span>{{ $t('common.delete') }}</button>
            </template>
          </div>
        </template>
        <!-- Every line of the bill; a line from the catalogue also shows how much was ordered and delivered. -->
        <template #expanded="{ row: b }">
          <p v-if="b.description" class="mb-3 text-sm text-gray-600">{{ b.description }}</p>
          <!-- The server's figures: the lines by kind, what is added on top, and where the money goes. -->
          <div v-if="b.summary" class="mb-4 grid gap-4 sm:grid-cols-3" :data-testid="`summary-${b.id}`">
            <dl class="space-y-1 text-xs">
              <div v-for="r in totals(b)" :key="r.label" class="flex justify-between gap-2" :class="r.strong ? 'border-t border-gray-200 pt-1 font-bold text-gray-900' : 'text-gray-600'">
                <dt>{{ r.label }}</dt><dd data-no-translate>{{ money(r.amount, currency) }}</dd>
              </div>
            </dl>
            <dl class="space-y-1 text-xs text-gray-600">
              <p class="font-semibold text-gray-800">By part of cost</p>
              <div v-for="c in b.summary.byCost" :key="c.key" class="flex justify-between gap-2"><dt>{{ label(c.key) }}</dt><dd data-no-translate>{{ money(c.amount, currency) }}</dd></div>
            </dl>
            <dl class="space-y-1 text-xs text-gray-600">
              <p class="font-semibold text-gray-800">By phase</p>
              <div v-for="ph in b.summary.byPhase" :key="ph.key || 'none'" class="flex justify-between gap-2"><dt>{{ ph.label || tr('No phase') }}</dt><dd data-no-translate>{{ money(ph.amount, currency) }}</dd></div>
            </dl>
          </div>
          <div class="space-y-3" :data-testid="`progress-${b.id}`">
            <div v-for="s in sectionsOf(b)" :key="s.name || 'none'">
            <p v-if="s.name" class="mb-1 flex justify-between text-xs font-bold uppercase tracking-wide text-gray-500"><span>{{ s.name }}</span><span data-no-translate :data-testid="`section-total-${b.id}-${s.name}`">{{ money(sectionTotal(b, s.name), currency) }}</span></p>
            <div v-for="i in s.items" :key="i.id" class="mb-2 text-xs text-gray-600">
              <div class="flex justify-between gap-2">
                <span class="min-w-0 truncate font-semibold text-gray-800"><span class="me-1 text-gray-400" data-no-translate>{{ i.itemNumber }}</span>{{ i.itemName }}<span v-if="i.kind && i.kind !== 'MEASURED'" class="ms-1 rounded bg-amber-50 px-1 text-amber-800">{{ label(i.kind) }}</span><span v-if="i.phaseName" class="ms-1 text-gray-400">· {{ i.phaseName }}</span></span>
                <span v-if="i.listingId" class="shrink-0">{{ $t('boq.progress', { ordered: Number(i.orderedQuantity || 0), delivered: Number(i.deliveredQuantity || 0), total: i.quantity, unit: i.unit }) }}</span>
                <span v-else class="shrink-0">{{ i.quantity }} {{ i.unit }}</span>
              </div>
              <p v-if="i.unitPrice != null" class="text-gray-500">{{ i.quantity }} × {{ money(i.unitPrice, currency) }} = {{ money(i.totalPrice, currency) }}</p>
              <p v-for="(c, j) in i.components || []" :key="j" class="ps-3 text-gray-500" data-no-translate>{{ label(c.kind) }}: {{ c.description }} · {{ c.quantityPerUnit }}{{ c.unit ? ' ' + c.unit : '' }} × {{ money(c.rate, currency) }}</p>
              <div v-if="i.listingId" class="mt-1 h-1.5 overflow-hidden rounded-full bg-gray-100"><div class="h-full bg-primary-500" :style="{ width: pct(i) + '%' }"></div></div>
            </div>
            </div>
          </div>
        </template>
      </DataTable>
    </div>

    <CataloguePickerSheet v-if="pickerOpen" @close="pickerOpen = false" @pick="onPick" />
    <BoqOrderSheet v-if="ordering" :bill="ordering" :project="project" @close="ordering = null" @placed="onPlaced" />
  </WorkspaceLayout>
</template>

<script setup>
import { confirmDialog } from '@/shared/dialogs'
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { boqApi, constructionApi, projectWorkApi } from '../api/construction.api'
import BoqLineDetails from '../components/BoqLineDetails.vue'
import { lineTotal, unitPriceOf } from '../components/boqLines'
import { failure, label } from '../components/projectWork'
import { openProtectedFile } from '@/shared/api/protectedFile'
import { money } from '@/features/market/api/market.api'
import CataloguePickerSheet from '../components/CataloguePickerSheet.vue'
import BoqOrderSheet from '../components/BoqOrderSheet.vue'
import PopUp from '@/shared/components/PopUp.vue'
import DataTable from '@/shared/components/DataTable.vue'
import { tr, trf } from '@/i18n/autoText'
import { formatDate } from '../components/projectWork'
import { membershipReadOnly } from '@/features/workspace/pendingMembership'

// Waiting for the company admin's approval: shown, nothing can be changed.
const readOnly = membershipReadOnly

const route = useRoute()
const { t } = useI18n()
const projectId = computed(() => String(route.params.id))

const project = ref(null)
const bills = ref([])
const loading = ref(true)
const saving = ref(false)
const error = ref('')
const notice = ref('')
const editing = ref(null)
const pickerOpen = ref(false)
const ordering = ref(null)
const pickerTarget = ref(null)
const form = reactive({ name: '', description: '', designDocumentId: null, markupMethod: 'ON_LINES', overheadPercent: null, profitPercent: null, contingencyPercent: null, items: [] })
const choices = ref(null)
const choicesError = ref('')
const documents = ref([])
/** The project's plans, drawings and models, every version; the server says which types those are. */
const designs = computed(() => documents.value.filter((d) => (choices.value?.designDocumentTypes || []).includes(d.documentType)))
const designOption = (d) => trf('{{name}} (version {{n}})', { name: d.name, n: d.versionNumber })
const measuredFrom = (b) => trf('Measured from {{name}} (version {{n}})', { name: b.designDocumentName, n: b.designDocumentVersion })
async function openDesign(b) {
  error.value = ''
  try {
    await openProtectedFile(projectWorkApi.documentFilePath(projectId.value, b.designDocumentId))
  } catch (e) {
    error.value = failure(e)
  }
}
const kinds = computed(() => choices.value?.boqItemKinds || [])
const costKinds = computed(() => choices.value?.boqCostKinds || [])
const phases = computed(() => project.value?.phases || [])
const sectionNames = computed(() => [...new Set(form.items.map((l) => l.section).filter(Boolean))])
let keySeq = 0

const currency = computed(() => project.value?.currency || 'ETB')
// `value` is what a column is searched and sorted by when that is not the field itself.
const columns = computed(() => [
  { key: 'name', label: t('boq.name') },
  { key: 'status', label: tr('Status') },
  { key: 'total', label: t('boq.estimatedTotal'), align: 'right', nowrap: true, value: (b) => Number(b.totalEstimatedCost ?? 0), searchable: false },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])
/** A preview while typing: the lines with overhead, profit and contingency. */
const grandTotal = computed(() => {
  const lines = form.items.reduce((s, l) => s + lineTotal(l), 0)
  const pct = ['overheadPercent', 'profitPercent', 'contingencyPercent'].reduce((s, k) => s + (Number(form[k]) || 0), 0)
  return lines * (1 + pct / 100)
})
/** The summary's rows, as the server worked them out; a kind of line nobody used is left out. */
function totals(b) {
  const s = b.summary
  const rows = [{ label: tr('Measured work'), amount: s.measured }]
  if (s.provisionalSums) rows.push({ label: tr('Provisional sums'), amount: s.provisionalSums })
  if (s.primeCost) rows.push({ label: tr('Prime cost sums'), amount: s.primeCost })
  if (s.daywork) rows.push({ label: tr('Daywork'), amount: s.daywork })
  if (s.overhead) rows.push({ label: trf('Overhead ({{pct}}%)', { pct: b.overheadPercent }), amount: s.overhead })
  if (s.profit) rows.push({ label: trf('Profit ({{pct}}%)', { pct: b.profitPercent }), amount: s.profit })
  if (s.contingency) rows.push({ label: trf('Contingency ({{pct}}%)', { pct: b.contingencyPercent }), amount: s.contingency })
  rows.push({ label: tr('Total'), amount: s.total, strong: true })
  return rows
}
const approvedOn = (b) => trf('Approved by {{name}} on {{day}}', { name: b.approvedByName || '—', day: formatDate(b.approvedAt) })
const preparedBy = (b) => trf('Prepared by {{name}}', { name: b.preparedByName })
const sectionTotal = (b, name) => b.summary?.bySection?.find((x) => (x.key ?? null) === name)?.amount
/** The bill's lines under their sections, in the order the sections first appear. */
function sectionsOf(b) {
  const out = []
  for (const i of b.items) {
    const name = i.section || null
    let s = out.find((x) => x.name === name)
    if (!s) out.push((s = { name, items: [] }))
    s.items.push(i)
  }
  return out
}
/** Today's catalogue price minus the line's price, when the line is linked and the listing is priced. */
function drift(l) {
  if (!l.listingId || l.currentUnitPrice == null || l.unitPrice == null) return null
  const d = Math.round((l.currentUnitPrice - l.unitPrice) * 100) / 100
  return d === 0 ? null : d
}
function driftTotal(b) {
  return b.items.reduce((s, l) => s + (drift(l) || 0) * (Number(l.quantity) || 0), 0)
}
/** Lines of the bill that are linked to a listing and still have quantity left to order. */
function orderable(b) {
  return b.items.filter((i) => i.listingId && i.listingAvailable !== false && remaining(i) > 0)
}
function remaining(i) {
  return Math.round((Number(i.orderQuantity ?? i.quantity) - Number(i.orderedQuantity || 0)) * 100) / 100
}
function pct(i) {
  return Math.min(100, Math.round((Number(i.orderedQuantity || 0) / (Number(i.orderQuantity ?? i.quantity) || 1)) * 100))
}
async function onPlaced(n) {
  ordering.value = null
  notice.value = t('boq.ordersPlaced', { n })
  await load()
}
function blankLine(extra = {}) {
  return { key: ++keySeq, id: null, itemName: '', description: '', unit: '', quantity: null, unitPrice: null, listingId: null, categoryId: null, materialId: null, listingTitle: '', listingSlug: '', sellerName: '', currentUnitPrice: null, listingAvailable: null, section: '', itemNumber: '', kind: choices.value?.defaults?.boqItemKind ?? kinds.value[0] ?? null, phaseId: null, wastagePercent: null, ...extra, components: (extra.components || []).map((c) => ({ ...c })) }
}
function addLine(extra) {
  form.items.push(blankLine(extra))
}
function removeLine(i) {
  form.items.splice(i, 1)
}
function openPicker(i) {
  pickerTarget.value = i
  pickerOpen.value = true
}
function onPick({ listing, unitPrice, unit, categoryId }) {
  const patch = { listingId: listing.id, categoryId, materialId: null, itemName: listing.title, unit, unitPrice, listingTitle: listing.title, listingSlug: listing.slug, sellerName: listing.seller?.name || '', currentUnitPrice: unitPrice, listingAvailable: true }
  if (pickerTarget.value == null) addLine(patch)
  else Object.assign(form.items[pickerTarget.value], patch)
  pickerOpen.value = false
}
function startNew() {
  editing.value = { id: null }
  form.name = ''
  form.description = ''
  form.designDocumentId = null
  form.markupMethod = 'ON_LINES'
  form.overheadPercent = null
  form.profitPercent = null
  form.contingencyPercent = null
  form.items = [blankLine()]
  notice.value = ''
}
function startEdit(b) {
  editing.value = b
  form.name = b.name
  form.description = b.description || ''
  form.designDocumentId = b.designDocumentId || null
  form.markupMethod = b.markupMethod || 'ON_LINES'
  form.overheadPercent = b.overheadPercent ?? null
  form.profitPercent = b.profitPercent ?? null
  form.contingencyPercent = b.contingencyPercent ?? null
  form.items = b.items.map((l) => blankLine({ ...l, itemNumber: l.itemNumber || '' }))
  notice.value = ''
}
function cancel() {
  editing.value = null
}
async function save() {
  error.value = ''
  const blank = (v) => v === '' || v == null
  const items = form.items.map((l, i) => ({
    itemName: l.itemName || undefined, description: l.description || undefined, unit: l.unit || undefined, quantity: Number(l.quantity),
    // With cost parts the server sets the unit price from them.
    unitPrice: l.components.length || blank(l.unitPrice) ? null : Number(l.unitPrice),
    // A kept line goes back with its id, so its orders and links stay.
    id: l.id || null,
    listingId: l.listingId || null, categoryId: l.categoryId || null, materialId: l.materialId || null, sequence: i + 1,
    section: l.section || null, itemNumber: l.itemNumber || null, kind: l.kind || null, phaseId: l.phaseId || null, wastagePercent: blank(l.wastagePercent) ? null : Number(l.wastagePercent),
    components: l.components.map((c) => ({ kind: c.kind, description: c.description, quantityPerUnit: Number(c.quantityPerUnit), unit: c.unit || null, rate: Number(c.rate), listingId: c.listingId || null }))
  }))
  if (!items.length) {
    error.value = t('boq.needLine')
    return
  }
  saving.value = true
  try {
    const pct = (v) => (v === '' || v == null ? null : Number(v))
    const body = { name: form.name, description: form.description, projectId: projectId.value, designDocumentId: form.designDocumentId || null, markupMethod: form.markupMethod, overheadPercent: pct(form.overheadPercent), profitPercent: pct(form.profitPercent), contingencyPercent: pct(form.contingencyPercent), items }
    if (editing.value?.id) await boqApi.update(editing.value.id, body)
    else await boqApi.create(body)
    editing.value = null
    notice.value = t('boq.saved')
    await load()
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    saving.value = false
  }
}
async function remove(b) {
  if (!await confirmDialog(t('boq.confirmDelete', { name: b.name }))) return
  try {
    await boqApi.remove(b.id)
    await load()
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  }
}
/** The question names what approving does: each phase's budget now and after, and what it replaces. */
async function approve(b) {
  error.value = ''
  let preview
  try {
    preview = await boqApi.approvalPreview(b.id)
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
    return
  }
  const lines = preview.phases.map((p) => trf('{{phase}}: {{from}} becomes {{to}}', { phase: p.phaseName, from: money(p.currentBudget, currency.value), to: money(p.newBudget, currency.value) }))
  if (preview.replacesName) lines.push(trf('It replaces "{{name}}", which is kept.', { name: preview.replacesName }))
  if (Number(preview.unallocated) > 0) lines.push(trf('{{amount}} names no phase and is in no budget.', { amount: money(preview.unallocated, currency.value) }))
  const question = [trf('Approve "{{name}}"? It can no longer be changed.', { name: b.name }), ...lines].join('\n')
  if (!await confirmDialog(question)) return
  try {
    await boqApi.approve(b.id, b.version)
    notice.value = tr('The bill of quantities is approved.')
    await load()
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  }
}
async function load() {
  loading.value = true
  try {
    bills.value = await boqApi.list(projectId.value)
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    loading.value = false
  }
}
onMounted(async () => {
  constructionApi.getProjectById(projectId.value).then((p) => (project.value = p)).catch(() => {})
  projectWorkApi.choices(projectId.value).then((c) => (choices.value = c)).catch(() => {
    choicesError.value = tr('The kinds of line and of cost could not be loaded, so cost parts cannot be added. Reload the page to try again.')
  })
  projectWorkApi.documents(projectId.value).then((d) => (documents.value = d)).catch(() => {})
  await load()
})
</script>
