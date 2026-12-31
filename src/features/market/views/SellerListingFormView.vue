<template>
  <component :is="adminMode || modal ? 'div' : WorkspaceLayout" v-bind="adminMode || modal ? {} : { active: 'listings' }">
    <div class="rounded-2xl bg-violet-50 px-4 text-gray-900 sm:px-6" :class="modal ? 'py-6' : 'min-h-screen py-8'">
      <div class="mx-auto max-w-4xl space-y-6">
        <div class="flex items-center justify-between gap-3">
          <div>
            <router-link v-if="!modal" :to="adminMode ? '/admin/marketplace' : localized('/workspace/marketplace/listings')" class="text-sm font-semibold text-primary-700 hover:underline">‹ {{ adminMode ? $t('seller.backToAdmin') : $t('seller.backToListings') }}</router-link>
            <h1 class="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">{{ isNew ? $t('seller.newListing') : $t('seller.editListing') }}</h1>
            <p v-if="adminMode" class="mt-1 text-sm text-gray-600">{{ $t('seller.adminModeHint') }}</p>
          </div>
          <span v-if="existing" class="rounded-full px-3 py-1 text-xs font-bold" :class="existing.status === 'PUBLISHED' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'">{{ $t(`seller.status.${existing.status}`) }}</span>
        </div>

        <p v-if="error" class="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" data-testid="error">{{ error }}</p>
        <p v-if="notice" class="rounded-xl bg-green-50 px-4 py-3 text-sm font-medium text-green-800" data-testid="notice">{{ notice }}</p>

        <form class="space-y-6" @submit.prevent="save(false)">
          <!-- Organization (admin only) -->
          <section v-if="adminMode" class="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6" data-testid="organization">
            <h2 class="text-lg font-bold">{{ $t('seller.sectionOrganization') }}</h2>
            <p class="text-sm text-gray-500">{{ $t('seller.sectionOrganizationHint') }}</p>
            <div v-if="existing" class="mt-3 rounded-lg bg-gray-50 px-3 py-2 text-sm">
              <span class="font-semibold text-gray-900">{{ existing.seller?.name }}</span>
              <span class="ml-2 text-xs text-gray-500">{{ existing.seller?.type }}</span>
            </div>
            <OrganizationLookup v-else v-model="organizationId" class="mt-3" @select="onOrganization" />
          </section>

          <!-- Category -->
          <section class="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
            <h2 class="text-lg font-bold">{{ $t('seller.sectionCategory') }}</h2>
            <p class="text-sm text-gray-500">{{ $t('seller.sectionCategoryHint') }}</p>
            <div class="mt-4 grid gap-3 sm:grid-cols-2">
              <label class="block">
                <span class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('seller.group') }}</span>
                <select v-model="groupId" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5" data-testid="group" @change="form.categoryId = ''">
                  <option value="" disabled>{{ $t('seller.chooseGroup') }}</option>
                  <option v-for="g in groups" :key="g.id" :value="g.id">{{ name(g) }}</option>
                </select>
              </label>
              <label class="block">
                <span class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('seller.category') }}</span>
                <select v-model="form.categoryId" required class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5" data-testid="category" :disabled="!groupId">
                  <option value="" disabled>{{ $t('seller.chooseCategory') }}</option>
                  <option v-for="c in groupCategories" :key="c.id" :value="c.id">{{ name(c) }}</option>
                </select>
              </label>
            </div>
            <p v-if="category" class="mt-2 text-xs text-gray-500">{{ category.kind === 'SERVICE' ? $t('seller.kindService') : $t('seller.kindProduct') }}<span v-if="category.baseUnit"> · {{ $t('seller.baseUnit', { unit: category.baseUnit }) }}</span></p>
          </section>

          <!-- Basics -->
          <section class="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
            <h2 class="text-lg font-bold">{{ $t('seller.sectionBasics') }}</h2>
            <div class="mt-4 space-y-4">
              <label class="block">
                <span class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('seller.titleLabel') }}</span>
                <input v-model.trim="form.title" required maxlength="255" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5" data-testid="title" />
              </label>
              <div class="grid gap-4 sm:grid-cols-2">
                <label class="block">
                  <span class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('seller.descriptionEn') }}</span>
                  <textarea v-model="form.descriptionEn" rows="5" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5" />
                </label>
                <label class="block">
                  <span class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('seller.descriptionAm') }}</span>
                  <textarea v-model="form.descriptionAm" rows="5" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5" />
                </label>
              </div>
              <label class="block sm:w-1/2">
                <span class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('market.brand') }}</span>
                <input v-model.trim="form.brand" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5" />
              </label>
            </div>
          </section>

          <!-- Attributes -->
          <section v-if="schema.length" class="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6" data-testid="attributes">
            <h2 class="text-lg font-bold">{{ $t('seller.sectionSpecs') }}</h2>
            <p class="text-sm text-gray-500">{{ $t('seller.sectionSpecsHint') }}</p>
            <div class="mt-4 grid gap-4 sm:grid-cols-2">
              <label v-for="d in schema" :key="d.key" class="block">
                <span class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ (locale === 'am' && d.labelAm) || d.labelEn }}<span v-if="d.unit"> ({{ d.unit }})</span><span v-if="d.required" class="text-red-500"> *</span></span>
                <select v-if="d.type === 'ENUM'" v-model="form.attributes[d.key]" :required="d.required" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5">
                  <option value="">—</option>
                  <option v-for="o in d.options || []" :key="o" :value="o">{{ o }}</option>
                </select>
                <select v-else-if="d.type === 'BOOLEAN'" v-model="form.attributes[d.key]" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5">
                  <option value="">—</option>
                  <option value="true">{{ $t('common.yes') }}</option>
                  <option value="false">{{ $t('common.no') }}</option>
                </select>
                <input v-else :type="d.type === 'NUMBER' ? 'number' : 'text'" step="any" v-model="form.attributes[d.key]" :required="d.required" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5" />
              </label>
            </div>
          </section>

          <!-- Price -->
          <section class="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
            <h2 class="text-lg font-bold">{{ $t('seller.sectionPrice') }}</h2>
            <div class="mt-4 grid gap-4 sm:grid-cols-3">
              <label class="block">
                <span class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('seller.priceModel') }}</span>
                <select v-model="form.priceModel" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5" data-testid="price-model">
                  <option value="PER_UNIT">{{ $t('seller.priceModels.PER_UNIT') }}</option>
                  <option value="FIXED">{{ $t('seller.priceModels.FIXED') }}</option>
                  <option value="RANGE">{{ $t('seller.priceModels.RANGE') }}</option>
                  <option value="ON_REQUEST">{{ $t('seller.priceModels.ON_REQUEST') }}</option>
                </select>
              </label>
              <label v-if="form.priceModel === 'PER_UNIT' || form.priceModel === 'FIXED'" class="block">
                <span class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('seller.unitPrice') }} (ETB)</span>
                <input v-model.number="form.unitPrice" type="number" min="1" step="0.01" required class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5" data-testid="unit-price" />
              </label>
              <template v-if="form.priceModel === 'RANGE'">
                <label class="block">
                  <span class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('seller.priceFrom') }}</span>
                  <input v-model.number="form.priceFrom" type="number" min="1" step="0.01" required class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5" />
                </label>
                <label class="block">
                  <span class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('seller.priceTo') }}</span>
                  <input v-model.number="form.priceTo" type="number" min="1" step="0.01" required class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5" />
                </label>
              </template>
              <label v-if="form.priceModel !== 'ON_REQUEST' && form.priceModel !== 'FIXED'" class="block">
                <span class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('market.unit') }}</span>
                <input v-model.trim="form.unit" :placeholder="category?.baseUnit || ''" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5" />
              </label>
              <label class="inline-flex items-center gap-2 self-end pb-2 text-sm"><input v-model="form.vatInclusive" type="checkbox" class="accent-primary-600" /> {{ $t('seller.vatInclusive') }}</label>
            </div>
          </section>

          <!-- Availability -->
          <section class="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
            <h2 class="text-lg font-bold">{{ isService ? $t('seller.sectionCoverage') : $t('seller.sectionAvailability') }}</h2>
            <div class="mt-4 grid gap-4 sm:grid-cols-3">
              <label v-if="!isService" class="block">
                <span class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('seller.stockQty') }}</span>
                <input v-model.number="form.stockQty" type="number" min="0" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5" />
              </label>
              <label v-if="!isService" class="block">
                <span class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('seller.minOrderQty') }}</span>
                <input v-model.number="form.minOrderQty" type="number" min="0" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5" />
              </label>
              <label class="block">
                <span class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('seller.leadTimeDays') }}</span>
                <input v-model.number="form.leadTimeDays" type="number" min="0" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5" />
              </label>
              <!-- Optional. Left empty, delivery stays "quoted per order" and the product page
                   publishes no shipping rate or transit time. -->
              <label v-if="!isService" class="block">
                <span class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('seller.deliveryFee') }}</span>
                <input v-model.number="form.deliveryFee" type="number" min="0" step="0.01" data-testid="delivery-fee" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5" />
                <span class="mt-1 block text-xs text-gray-500">{{ $t('seller.deliveryFeeHint') }}</span>
              </label>
              <label v-if="!isService" class="block">
                <span class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('seller.deliveryDays') }}</span>
                <input v-model.number="form.deliveryDays" type="number" min="0" step="1" data-testid="delivery-days" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5" />
                <span class="mt-1 block text-xs text-gray-500">{{ $t('seller.deliveryDaysHint') }}</span>
              </label>
              <label v-if="!isService" class="block sm:col-span-3">
                <span class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('seller.deliveryAreas') }}</span>
                <input v-model.trim="deliveryAreasText" :placeholder="$t('seller.deliveryAreasHint')" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5" />
              </label>
              <label v-else class="block sm:col-span-3">
                <span class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('market.serviceArea') }}</span>
                <input v-model.trim="form.serviceArea" :placeholder="$t('seller.serviceAreaHint')" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5" />
              </label>
            </div>
          </section>

          <!-- Professional details (services) -->
          <section v-if="isService" class="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6" data-testid="professional">
            <h2 class="text-lg font-bold">{{ $t('seller.sectionProfessional') }}</h2>
            <p class="text-sm text-gray-500">{{ $t('seller.sectionProfessionalHint') }}</p>
            <div class="mt-4 grid gap-4 sm:grid-cols-2">
              <label class="block">
                <span class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('seller.scopeOfWork') }}</span>
                <textarea v-model="form.scopeOfWork" rows="4" :placeholder="$t('seller.scopeOfWorkHint')" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5" data-testid="scope" />
              </label>
              <label class="block">
                <span class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('seller.deliverables') }}</span>
                <textarea v-model="form.deliverables" rows="4" :placeholder="$t('seller.deliverablesHint')" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5" data-testid="deliverables" />
              </label>
              <label class="block">
                <span class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('seller.professionalLicence') }}</span>
                <input v-model.trim="form.professionalLicence" maxlength="100" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5" />
              </label>
              <label class="block">
                <span class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('seller.yearsExperience') }}</span>
                <input v-model.number="form.yearsExperience" type="number" min="0" max="80" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5" />
              </label>
              <label class="block sm:col-span-2">
                <span class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('seller.portfolioUrl') }}</span>
                <input v-model.trim="form.portfolioUrl" type="url" placeholder="https://" maxlength="500" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5" />
              </label>
            </div>
          </section>

          <!-- Designs, drawings and documents (existing listings only) -->
          <section v-if="existing" class="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6" data-testid="documents">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 class="text-lg font-bold">{{ isService ? $t('seller.sectionDrawings') : $t('seller.sectionDocuments') }}</h2>
                <p class="text-sm text-gray-500">{{ isService ? $t('seller.sectionDrawingsHint') : $t('seller.sectionDocumentsHint') }}</p>
              </div>
              <label v-if="!readOnly" class="cursor-pointer btn btn-outline btn-sm">
                {{ uploadingDocs ? $t('admin.outreach.uploading') : $t('seller.addDocuments') }}
                <input type="file" :accept="DOC_ACCEPT" multiple class="hidden" :disabled="uploadingDocs" data-testid="doc-input" @change="uploadDocuments" />
              </label>
            </div>
            <ul v-if="documents.length" class="mt-4 divide-y divide-gray-100 rounded-xl border border-gray-200">
              <li v-for="d in documents" :key="d.id" class="flex items-center gap-3 px-3 py-2.5 text-sm">
                <span class="material-icons !text-xl text-primary-600" aria-hidden="true">{{ docIcon(d) }}</span>
                <a :href="mediaUrl(d.url)" target="_blank" rel="noopener" class="min-w-0 flex-1 truncate font-medium text-gray-900 hover:underline">{{ d.caption || d.fileName }}</a>
                <span class="hidden text-xs uppercase text-gray-400 sm:inline">{{ docExt(d) }}</span>
                <button v-if="!readOnly" type="button" class="rounded-full px-2 text-xs text-gray-500 hover:text-red-600" :aria-label="$t('common.remove')" @click="removeDocument(d)">✕</button>
              </li>
            </ul>
            <p v-else class="mt-3 text-sm text-gray-500">{{ isService ? $t('seller.noDrawings') : $t('seller.noDocuments') }}</p>
          </section>

          <!-- Images (existing listings only) -->
          <section v-if="existing" class="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6" data-testid="images">
            <div class="flex items-center justify-between gap-3">
              <h2 class="text-lg font-bold">{{ $t('seller.sectionImages') }}</h2>
              <label v-if="!readOnly" class="cursor-pointer btn btn-outline btn-sm">
                {{ uploading ? $t('admin.outreach.uploading') : $t('seller.addImages') }}
                <input type="file" accept="image/*" multiple class="hidden" :disabled="uploading" @change="upload" />
              </label>
            </div>
            <div v-if="existing.images.length" class="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-6">
              <div v-for="img in existing.images" :key="img.id" class="relative aspect-square overflow-hidden rounded-lg border border-gray-200 bg-gray-100">
                <img :src="mediaUrl(img.imageUrl)" :alt="img.caption || ''" class="h-full w-full object-cover" />
                <button v-if="!readOnly" type="button" class="absolute right-1 top-1 rounded-full bg-white/90 px-1.5 text-xs shadow" :aria-label="$t('common.remove')" @click="removeImage(img)">✕</button>
              </div>
            </div>
            <p v-else class="mt-3 text-sm text-gray-500">{{ $t('seller.noImages') }}</p>
          </section>
          <p v-else class="text-xs text-gray-500">{{ $t('seller.imagesAfterSave') }}</p>

          <div class="flex flex-wrap gap-3">
            <button type="submit" class="btn btn-outline" :disabled="readOnly || saving" data-testid="save-draft">{{ $t('seller.saveDraft') }}</button>
            <button type="button" class="btn btn-primary" :disabled="readOnly || saving" data-testid="save-publish" @click="save(true)">{{ $t('seller.saveAndPublish') }}</button>
          </div>
        </form>
      </div>
    </div>
  </component>
</template>

<script setup>
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { mediaUrl } from '@/shared/api/client'
import OrganizationLookup from '@/shared/components/OrganizationLookup.vue'
import { sellerApi, adminMarketApi } from '../api/market.api'
import { pendingJoinRequest } from '@/features/workspace/pendingMembership'

const DOC_ACCEPT = '.pdf,.dwg,.dxf,.dwf,.ifc,.rvt,.skp,.pln,.zip,.png,.jpg,.jpeg,.webp,.svg'

/** Shown as a pop-up over the list: no page chrome of its own. */
defineProps({ modal: Boolean })
defineEmits(['close'])
const route = useRoute()
const router = useRouter()
const { t, locale } = useI18n()

const isNew = computed(() => !route.params.id || route.params.id === 'new')
/** Admin entering a listing on behalf of a company (/admin/marketplace/listings/...). */
const adminMode = computed(() => route.meta.adminListing === true)
// Waiting for the company admin's approval: shown, nothing can be changed.
const readOnly = computed(() => !!pendingJoinRequest.value)
const organizationId = ref('')
const existing = ref(null)
const categories = ref([])
const groupId = ref('')
const error = ref('')
const notice = ref('')
const saving = ref(false)
const uploading = ref(false)
const uploadingDocs = ref(false)
const deliveryAreasText = ref('')

const form = reactive({
  categoryId: '',
  title: '',
  descriptionEn: '',
  descriptionAm: '',
  brand: '',
  priceModel: 'PER_UNIT',
  unitPrice: null,
  priceFrom: null,
  priceTo: null,
  unit: '',
  vatInclusive: true,
  stockQty: null,
  minOrderQty: null,
  leadTimeDays: null,
  deliveryFee: null,
  deliveryDays: null,
  serviceArea: '',
  scopeOfWork: '',
  deliverables: '',
  professionalLicence: '',
  yearsExperience: null,
  portfolioUrl: '',
  attributes: {}
})

const documents = computed(() => existing.value?.documents || [])

const groups = computed(() => categories.value)
const groupCategories = computed(() => groups.value.find((g) => g.id === groupId.value)?.children || [])
const category = computed(() => groups.value.flatMap((g) => g.children).find((c) => c.id === form.categoryId))
const schema = computed(() => category.value?.attributes || [])
const isService = computed(() => category.value?.kind === 'SERVICE')

function onOrganization(o) {
  organizationId.value = o?.id || ''
}
function docExt(d) {
  const n = d.fileName || ''
  return n.includes('.') ? n.slice(n.lastIndexOf('.') + 1) : ''
}
function docIcon(d) {
  const e = docExt(d).toLowerCase()
  if (['png', 'jpg', 'jpeg', 'webp', 'svg'].includes(e)) return 'image'
  if (e === 'pdf') return 'picture_as_pdf'
  if (e === 'zip') return 'folder_zip'
  return 'architecture'
}

function localized(p) {
  return `${locale.value === 'am' ? '/am' : ''}${p}`
}
function name(c) {
  return (locale.value === 'am' && c.nameAm) || c.nameEn
}
function fail(e) {
  error.value = e?.response?.data?.message || t('market.loadError')
}

watch(schema, (defs) => {
  for (const d of defs) if (!(d.key in form.attributes)) form.attributes[d.key] = ''
})

function payload(publish) {
  const attrs = {}
  for (const [k, v] of Object.entries(form.attributes)) attrs[k] = v === '' ? null : v
  return {
    categoryId: form.categoryId,
    title: form.title,
    descriptionEn: form.descriptionEn,
    descriptionAm: form.descriptionAm,
    brand: form.brand,
    priceModel: form.priceModel,
    unitPrice: form.priceModel === 'PER_UNIT' || form.priceModel === 'FIXED' ? form.unitPrice : null,
    priceFrom: form.priceModel === 'RANGE' ? form.priceFrom : null,
    priceTo: form.priceModel === 'RANGE' ? form.priceTo : null,
    unit: form.unit || category.value?.baseUnit || '',
    vatInclusive: form.vatInclusive,
    stockQty: isService.value ? null : form.stockQty,
    minOrderQty: isService.value ? null : form.minOrderQty,
    leadTimeDays: form.leadTimeDays,
    // v-model.number yields '' for a cleared input; the API wants a number or nothing.
    deliveryFee: isService.value || typeof form.deliveryFee !== 'number' ? null : form.deliveryFee,
    deliveryDays: isService.value || typeof form.deliveryDays !== 'number' ? null : form.deliveryDays,
    deliveryAreas: isService.value ? [] : deliveryAreasText.value.split(',').map((s) => s.trim()).filter(Boolean),
    serviceArea: isService.value ? form.serviceArea : '',
    scopeOfWork: isService.value ? form.scopeOfWork : '',
    deliverables: isService.value ? form.deliverables : '',
    professionalLicence: isService.value ? form.professionalLicence : '',
    yearsExperience: isService.value && form.yearsExperience !== '' ? form.yearsExperience : null,
    portfolioUrl: isService.value ? form.portfolioUrl : '',
    attributes: attrs,
    publish
  }
}

async function save(publish) {
  error.value = ''
  notice.value = ''
  if (!form.categoryId || !form.title) {
    error.value = t('seller.missingBasics')
    return
  }
  if (adminMode.value && isNew.value && !organizationId.value) {
    error.value = t('seller.organizationRequired')
    return
  }
  saving.value = true
  try {
    const body = payload(publish)
    let saved
    if (!isNew.value) saved = await sellerApi.update(existing.value.id, body)
    else if (adminMode.value) saved = await adminMarketApi.create({ ...body, organizationId: organizationId.value })
    else saved = await sellerApi.create(body)
    existing.value = saved
    notice.value = saved.status === 'PUBLISHED' ? t('seller.published') : saved.status === 'PENDING_REVIEW' ? t('seller.sentForReview') : t('seller.saved')
    if (isNew.value) router.replace(adminMode.value ? `/admin/marketplace/listings/${saved.id}` : localized(`/workspace/marketplace/listings/${saved.id}`))
  } catch (e) {
    fail(e)
  } finally {
    saving.value = false
  }
}

async function upload(ev) {
  const files = Array.from(ev.target.files || [])
  ev.target.value = ''
  if (!files.length || !existing.value) return
  uploading.value = true
  try {
    existing.value = await sellerApi.addImages(existing.value.id, files)
  } catch (e) {
    fail(e)
  } finally {
    uploading.value = false
  }
}

async function uploadDocuments(ev) {
  const files = Array.from(ev.target.files || [])
  ev.target.value = ''
  if (!files.length || !existing.value) return
  uploadingDocs.value = true
  try {
    existing.value = await sellerApi.addDocuments(existing.value.id, files)
  } catch (e) {
    fail(e)
  } finally {
    uploadingDocs.value = false
  }
}

async function removeDocument(d) {
  try {
    existing.value = await sellerApi.removeDocument(existing.value.id, d.id)
  } catch (e) {
    fail(e)
  }
}

async function removeImage(img) {
  try {
    existing.value = await sellerApi.removeImage(existing.value.id, img.id)
  } catch (e) {
    fail(e)
  }
}

function fill(l) {
  Object.assign(form, {
    categoryId: l.categoryId,
    title: l.title,
    descriptionEn: l.descriptionEn || '',
    descriptionAm: l.descriptionAm || '',
    brand: l.brand || '',
    priceModel: l.priceModel,
    unitPrice: l.unitPrice,
    priceFrom: l.priceFrom,
    priceTo: l.priceTo,
    unit: l.unit || '',
    vatInclusive: l.vatInclusive,
    stockQty: l.stockQty,
    minOrderQty: l.minOrderQty,
    leadTimeDays: l.leadTimeDays,
    deliveryFee: l.deliveryFee ?? null,
    deliveryDays: l.deliveryDays ?? null,
    serviceArea: l.serviceArea || '',
    scopeOfWork: l.scopeOfWork || '',
    deliverables: l.deliverables || '',
    professionalLicence: l.professionalLicence || '',
    yearsExperience: l.yearsExperience ?? null,
    portfolioUrl: l.portfolioUrl || '',
    attributes: Object.fromEntries(Object.entries(l.attributes || {}).map(([k, v]) => [k, String(v)]))
  })
  deliveryAreasText.value = (l.deliveryAreas || []).join(', ')
  groupId.value = categories.value.find((g) => g.children.some((c) => c.id === l.categoryId))?.id || ''
}

onMounted(async () => {
  try {
    categories.value = adminMode.value ? await adminMarketApi.categories() : await sellerApi.categories()
  } catch (e) {
    if (e?.response?.status === 403) error.value = e.response.data?.message || t('seller.notSeller')
    else fail(e)
  }
  if (!isNew.value) {
    try {
      existing.value = await sellerApi.one(String(route.params.id))
      fill(existing.value)
    } catch (e) {
      fail(e)
    }
  }
})
</script>
