<template>
  <component :is="modal ? 'div' : WorkspaceLayout" v-bind="modal ? {} : { active: 'myTenders' }">
    <div class="rounded-2xl bg-violet-50 px-4 text-gray-900 sm:px-6" :class="modal ? 'py-6' : 'min-h-screen py-8'">
      <div class="mx-auto max-w-4xl space-y-5">
        <router-link v-if="!modal" :to="localized('/workspace/my-tenders')" class="inline-flex items-center gap-1 text-sm font-medium text-gray-600 hover:text-primary-700">← {{ $t('tender.myTenders') }}</router-link>
        <div class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <p class="text-xs font-semibold uppercase tracking-[0.2em] text-primary-700">{{ $t('tender.devEyebrow') }}</p>
          <h1 class="text-2xl font-extrabold tracking-tight">{{ isNew ? $t('tender.postTender') : $t('tender.editTender') }}</h1>
          <p class="mt-1 text-sm text-gray-600">{{ $t('tender.formSubtitle') }}</p>
        </div>

        <div v-if="loading" class="h-64 animate-pulse rounded-2xl bg-white" />
        <form v-else class="space-y-5" data-testid="tender-form" @submit.prevent="save(false)">
          <!-- 1 basics -->
          <section class="rounded-2xl border border-gray-200 bg-white p-5">
            <h2 class="font-bold">{{ $t('tender.step.basics') }}</h2>
            <div class="mt-3 grid gap-3 sm:grid-cols-2">
              <label class="block text-sm sm:col-span-2"><span class="font-semibold text-gray-700">{{ $t('tender.title') }}</span><input v-model.trim="form.title" type="text" required class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" data-testid="title" /></label>
              <label class="block text-sm"><span class="font-semibold text-gray-700">{{ $t('seller.colCategory') }}</span>
                <select v-model="form.categoryId" required class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" data-testid="category" :disabled="!isNew && form.status !== 'DRAFT'">
                  <option value="" disabled>{{ $t('tender.chooseCategory') }}</option>
                  <optgroup v-for="g in groups" :key="g.id" :label="(locale === 'am' && g.nameAm) || g.nameEn">
                    <option v-for="c in g.children" :key="c.id" :value="c.id">{{ (locale === 'am' && c.nameAm) || c.nameEn }}</option>
                  </optgroup>
                </select>
              </label>
              <label class="block text-sm"><span class="font-semibold text-gray-700">{{ $t('tender.siteLocation') }}</span><input v-model.trim="form.siteLocation" type="text" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" /></label>
              <label class="block text-sm"><span class="font-semibold text-gray-700">{{ $t('quotes.deliveryRegion') }}</span><input v-model.trim="form.region" type="text" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" /></label>
              <label class="block text-sm"><span class="font-semibold text-gray-700">{{ $t('tender.visibility') }}</span>
                <select v-model="form.visibility" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" :disabled="!isNew && form.status !== 'DRAFT'"><option value="PUBLIC">{{ $t('tender.visibilityPublic') }}</option><option value="INVITED">{{ $t('tender.visibilityInvited') }}</option></select>
              </label>
            </div>
          </section>

          <!-- 2 scope & documents -->
          <section class="rounded-2xl border border-gray-200 bg-white p-5">
            <h2 class="font-bold">{{ $t('tender.step.scope') }}</h2>
            <div class="mt-3 grid gap-3 sm:grid-cols-2">
              <label class="block text-sm"><span class="font-semibold text-gray-700">{{ $t('tender.scopeEn') }}</span><textarea v-model="form.scopeEn" rows="6" required class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" data-testid="scope" /></label>
              <label class="block text-sm"><span class="font-semibold text-gray-700">{{ $t('tender.scopeAm') }}</span><textarea v-model="form.scopeAm" rows="6" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" /></label>
            </div>
            <div v-if="!isNew" class="mt-4">
              <p class="text-sm font-semibold text-gray-700">{{ $t('tender.documents') }}</p>
              <ul v-if="documents.length" class="mt-2 divide-y divide-gray-100 text-sm">
                <li v-for="d in documents" :key="d.id" class="flex items-center justify-between py-1.5"><span>{{ d.caption || d.fileName }}</span><button v-if="!readOnly" type="button" class="text-xs text-red-600 hover:underline" @click="removeDoc(d)">{{ $t('common.remove') }}</button></li>
              </ul>
              <div class="mt-2 flex flex-wrap items-center gap-2">
                <input type="file" multiple accept="application/pdf,image/*,.doc,.docx,.xls,.xlsx,.dwg,.zip" class="text-xs" data-testid="doc-files" @change="onFiles" />
                <button type="button" class="btn btn-outline btn-sm" :disabled="readOnly || !files.length || busy" @click="uploadDocs">{{ $t('tender.uploadDocuments') }}</button>
              </div>
              <p class="mt-1 text-xs text-gray-500">{{ $t('tender.documentsHint') }}</p>
            </div>
            <p v-else class="mt-3 text-xs text-gray-500">{{ $t('tender.documentsAfterSave') }}</p>
          </section>

          <!-- 3 eligibility & budget -->
          <section class="rounded-2xl border border-gray-200 bg-white p-5">
            <h2 class="font-bold">{{ $t('tender.step.eligibility') }}</h2>
            <div class="mt-3 grid gap-3 sm:grid-cols-2">
              <fieldset class="text-sm sm:col-span-2"><legend class="font-semibold text-gray-700">{{ $t('tender.eligibleTypes') }}</legend>
                <div class="mt-1 flex flex-wrap gap-3">
                  <label v-for="o in ORG_TYPES" :key="o" class="flex items-center gap-1.5"><input v-model="form.eligibleOrgTypes" type="checkbox" :value="o" :disabled="!isNew && form.status !== 'DRAFT'" /> {{ $t(`tender.orgType.${o}`) }}</label>
                </div>
              </fieldset>
              <label class="block text-sm"><span class="font-semibold text-gray-700">{{ $t('tender.minVerification') }}</span>
                <select v-model="form.minVerification" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" :disabled="!isNew && form.status !== 'DRAFT'"><option v-for="v in ['HALF', 'FULL']" :key="v" :value="v">{{ $t(`tender.verification.${v}`) }}</option></select>
              </label>
              <label class="block text-sm"><span class="font-semibold text-gray-700">{{ $t('tender.requiredDocuments') }}</span><input v-model.trim="requiredDocsText" type="text" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" :placeholder="$t('tender.requiredDocumentsHint')" /></label>
              <label class="block text-sm"><span class="font-semibold text-gray-700">{{ $t('tender.budgetMin') }}</span><input v-model.number="form.budgetMin" type="number" min="0" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" /></label>
              <label class="block text-sm"><span class="font-semibold text-gray-700">{{ $t('tender.budgetMax') }}</span><input v-model.number="form.budgetMax" type="number" min="0" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" /></label>
              <label class="flex items-center gap-2 text-sm sm:col-span-2"><input v-model="form.budgetVisible" type="checkbox" /> {{ $t('tender.budgetVisible') }}</label>
            </div>
          </section>

          <!-- 4 evaluation & timeline -->
          <section class="rounded-2xl border border-gray-200 bg-white p-5">
            <h2 class="font-bold">{{ $t('tender.step.evaluation') }}</h2>
            <div class="mt-3 grid gap-3 sm:grid-cols-2">
              <label class="block text-sm sm:col-span-2"><span class="font-semibold text-gray-700">{{ $t('tender.evaluation') }}</span>
                <select v-model="form.evaluationMethod" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" :disabled="!isNew && form.status !== 'DRAFT'"><option value="LOWEST_PRICE">{{ $t('tender.method.LOWEST_PRICE') }}</option><option value="WEIGHTED">{{ $t('tender.method.WEIGHTED') }}</option></select>
              </label>
              <template v-if="form.evaluationMethod === 'WEIGHTED'">
                <label v-for="w in ['weightPrice', 'weightExperience', 'weightDuration', 'weightQuality']" :key="w" class="block text-sm"><span class="font-semibold text-gray-700">{{ $t(`tender.${w}`) }} (%)</span><input v-model.number="form[w]" type="number" min="0" max="100" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" :data-testid="w" /></label>
                <p class="text-xs sm:col-span-2" :class="weightSum === 100 ? 'text-green-700' : 'text-red-600'">{{ $t('tender.weightSum', { n: weightSum }) }}</p>
              </template>
              <label class="block text-sm"><span class="font-semibold text-gray-700">{{ $t('tender.tl.questionsClose') }}</span><input v-model="form.questionsDeadline" type="datetime-local" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" /></label>
              <label class="block text-sm"><span class="font-semibold text-gray-700">{{ $t('tender.tl.submission') }}</span><input v-model="form.submissionDeadline" type="datetime-local" required class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" data-testid="deadline" /></label>
              <label class="block text-sm"><span class="font-semibold text-gray-700">{{ $t('tender.tl.opening') }}</span><input v-model="form.openingAt" type="datetime-local" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" /><span class="text-xs text-gray-500">{{ $t('tender.openingHint') }}</span></label>
              <label class="block text-sm"><span class="font-semibold text-gray-700">{{ $t('tender.tl.award') }}</span><input v-model="form.expectedAwardAt" type="date" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" /></label>
            </div>
          </section>

          <p v-if="error" class="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert" data-testid="error">{{ error }}</p>
          <div class="flex flex-wrap justify-end gap-2">
            <button type="submit" class="btn btn-outline disabled:opacity-50" :disabled="readOnly || busy" data-testid="save-draft">{{ $t('tender.saveDraft') }}</button>
            <button v-if="isNew || form.status === 'DRAFT'" type="button" class="btn btn-primary" :disabled="readOnly || busy" data-testid="publish" @click="save(true)">{{ $t('tender.publish') }}</button>
          </div>
        </form>
      </div>
    </div>
  </component>
</template>

<script setup>
import { toInput, fromInput } from '@/shared/utils/deviceTime'
import { confirmDialog } from '@/shared/dialogs'
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { marketApi } from '../api/market.api'
import { developerTenderApi, ORG_TYPES } from '../api/tender.api'
import { pendingJoinRequest } from '@/features/workspace/pendingMembership'

/** Shown as a pop-up over the list: no page chrome of its own. */
defineProps({ modal: Boolean })
defineEmits(['close'])
const route = useRoute()
const router = useRouter()
const { t, locale } = useI18n()
// Waiting for the company admin's approval: shown, nothing can be changed.
const readOnly = computed(() => !!pendingJoinRequest.value)
const isNew = computed(() => route.params.id === 'new' || !route.params.id)
const loading = ref(true)
const busy = ref(false)
const error = ref('')
const groups = ref([])
const documents = ref([])
const files = ref([])
const requiredDocsText = ref('')
const form = reactive({
  status: 'DRAFT', title: '', categoryId: '', siteLocation: '', region: '', visibility: 'PUBLIC', scopeEn: '', scopeAm: '',
  eligibleOrgTypes: ['CONTRACTOR'], minVerification: 'HALF', budgetMin: null, budgetMax: null, budgetVisible: false,
  evaluationMethod: 'LOWEST_PRICE', weightPrice: 60, weightExperience: 20, weightDuration: 10, weightQuality: 10,
  questionsDeadline: '', submissionDeadline: '', openingAt: '', expectedAwardAt: ''
})
const weightSum = computed(() => (form.weightPrice || 0) + (form.weightExperience || 0) + (form.weightDuration || 0) + (form.weightQuality || 0))

function localized(p) {
  return `${locale.value === 'am' ? '/am' : ''}${p}`
}
function fill(x) {
  Object.assign(form, {
    status: x.status, title: x.title, categoryId: x.categoryId, siteLocation: x.siteLocation || '', region: x.region || '', visibility: x.visibility, scopeEn: x.scopeEn || '', scopeAm: x.scopeAm || '',
    eligibleOrgTypes: x.eligibleOrgTypes, minVerification: x.minVerification, budgetMin: x.budgetMin, budgetMax: x.budgetMax, budgetVisible: x.budgetVisible,
    evaluationMethod: x.evaluationMethod, weightPrice: x.weightPrice, weightExperience: x.weightExperience, weightDuration: x.weightDuration, weightQuality: x.weightQuality,
    questionsDeadline: toInput(x.questionsDeadline), submissionDeadline: toInput(x.submissionDeadline), openingAt: toInput(x.openingAt), expectedAwardAt: x.expectedAwardAt || ''
  })
  requiredDocsText.value = x.requiredDocuments.join(', ')
  documents.value = x.documents
}
function body(publish) {
  return {
    categoryId: form.categoryId, title: form.title, scopeEn: form.scopeEn, scopeAm: form.scopeAm || undefined, siteLocation: form.siteLocation || undefined, region: form.region || undefined,
    budgetMin: form.budgetMin || null, budgetMax: form.budgetMax || null, budgetVisible: form.budgetVisible, eligibleOrgTypes: form.eligibleOrgTypes, minVerification: form.minVerification,
    requiredDocuments: requiredDocsText.value ? requiredDocsText.value.split(',').map((s) => s.trim()).filter(Boolean) : [], visibility: form.visibility, evaluationMethod: form.evaluationMethod,
    weightPrice: form.weightPrice, weightExperience: form.weightExperience, weightDuration: form.weightDuration, weightQuality: form.weightQuality,
    questionsDeadline: fromInput(form.questionsDeadline), submissionDeadline: fromInput(form.submissionDeadline), openingAt: fromInput(form.openingAt), expectedAwardAt: form.expectedAwardAt || null, publish
  }
}
async function save(publish) {
  busy.value = true
  error.value = ''
  try {
    const x = isNew.value ? await developerTenderApi.create(body(publish)) : await developerTenderApi.update(String(route.params.id), body(publish))
    router.push(localized(`/workspace/my-tenders/${x.id}`))
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    busy.value = false
  }
}
function onFiles(e) {
  files.value = Array.from(e.target.files || [])
}
async function uploadDocs() {
  busy.value = true
  try {
    // Only the documents change: filling the whole form again would wipe what was typed and not saved.
    documents.value = (await developerTenderApi.addDocuments(String(route.params.id), files.value)).documents
    files.value = []
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    busy.value = false
  }
}
async function removeDoc(d) {
  if (!await confirmDialog(t('tender.confirmRemoveDoc'))) return
  try {
    documents.value = (await developerTenderApi.removeDocument(String(route.params.id), d.id)).documents
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  }
}
onMounted(async () => {
  try {
    const tree = await marketApi.categories()
    groups.value = tree.map((g) => ({ ...g, children: g.children.filter((c) => c.tenderable) })).filter((g) => g.children.length)
    if (!isNew.value) fill(await developerTenderApi.one(String(route.params.id)))
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    loading.value = false
  }
})
</script>
