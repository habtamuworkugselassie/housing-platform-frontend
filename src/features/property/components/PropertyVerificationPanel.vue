<template>
  <!-- The seller's side of a listing's verification: what the title deed says, where it stands,
       and sending it to the reviewers. The documents themselves are the panel above. -->
  <section class="space-y-3" data-testid="property-verification-panel">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h4 class="text-sm font-medium text-gray-700">{{ tr('Verification') }}</h4>
        <p class="text-xs text-gray-500">{{ tr('Our team checks the papers of the property against what you write here. A verified property shows a badge and can be bought on the site. The badge is our own check, not a legal guarantee of title.') }}</p>
      </div>
      <span v-if="v" class="rounded-full px-2 py-0.5 text-[11px] font-semibold" :class="VERIFICATION_STATUS_CLASS[v.status]" data-testid="verification-status">{{ trv(statusWords(v.status)) }}</span>
    </div>

    <p v-if="error" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert" data-testid="verification-error">{{ error }}</p>
    <p v-if="loading" class="text-xs text-gray-500">{{ tr('Loading…') }}</p>

    <template v-else-if="v">
      <p v-if="v.status === 'NEEDS_INFO' && v.infoRequest" class="rounded-lg bg-orange-50 px-3 py-2 text-sm text-orange-900" data-testid="verification-info-request">
        <strong>{{ tr('Our team asks:') }}</strong> {{ v.infoRequest }}
      </p>
      <p v-if="v.status === 'REJECTED' && v.rejectionReason" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800" data-testid="verification-rejection">
        <strong>{{ tr('Not verified:') }}</strong> {{ v.rejectionReason }}
      </p>
      <p v-if="v.status === 'VERIFIED'" class="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800" data-testid="verification-valid">
        {{ validNote }}
      </p>
      <p v-if="v.status === 'PENDING' || v.status === 'IN_REVIEW'" class="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
        {{ tr('Sent to our team. It cannot be changed while it is being reviewed.') }}
      </p>
      <p v-if="closed" class="text-xs text-gray-500">{{ tr('Changing the details below starts a new verification.') }}</p>

      <!-- A plain block, not a <form>: it sits inside the listing's own form. -->
      <div class="grid gap-2 sm:grid-cols-2">
        <label v-for="f in fields" :key="f.key" class="text-xs text-gray-600">
          {{ f.label }}<span v-if="f.required" class="text-red-500"> *</span>
          <input v-model="form[f.key]" type="text" :maxlength="f.max" :disabled="locked" class="mt-1 block w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm disabled:bg-gray-50" :data-testid="`verification-${f.key}`" />
          <span v-if="f.hint" class="mt-0.5 block text-[11px] text-gray-400">{{ f.hint }}</span>
        </label>
        <label class="flex items-start gap-2 text-xs text-gray-600 sm:col-span-2">
          <input v-model="form.listedByRepresentative" type="checkbox" class="mt-0.5" :disabled="locked" data-testid="verification-representative" />
          <span>{{ tr('I list this property for its owner (an agent or a representative). A power of attorney is then needed.') }}</span>
        </label>
      </div>

      <ul v-if="v.editable && v.missing?.length" class="list-disc space-y-0.5 ps-5 text-xs text-amber-800" data-testid="verification-missing">
        <li v-for="m in v.missing" :key="m">{{ trv(m) }}</li>
      </ul>

      <div v-if="!locked" class="flex flex-wrap items-center justify-end gap-2">
        <span v-if="saved" class="text-xs text-green-700">{{ tr('Saved') }}</span>
        <button type="button" class="btn btn-outline btn-sm" :disabled="busy" data-testid="verification-save" @click="save">{{ tr('Save details') }}</button>
        <button type="button" class="btn btn-primary btn-sm" :disabled="busy" data-testid="verification-submit" @click="submit">{{ tr('Send for verification') }}</button>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { tr, trf, trv } from '@/i18n/autoText'
import { statusWords, VERIFICATION_STATUS_CLASS, verificationApi, type PropertyVerification, type VerificationDetails } from '../api/verification.api'

const props = defineProps<{ propertyId: string }>()

const v = ref<PropertyVerification | null>(null)
const loading = ref(false)
const busy = ref(false)
const saved = ref(false)
const error = ref('')
const form = reactive<VerificationDetails>({ subCity: '', woreda: '', houseNumber: '', parcelUpic: '', unitNumber: '', titleDeedRef: '', ownerName: '', ownerFaydaNumber: '', listedByRepresentative: false })

type TextKey = Exclude<keyof VerificationDetails, 'listedByRepresentative'>
const fields = computed<{ key: TextKey; label: string; max: number; required?: boolean; hint?: string }[]>(() => [
  { key: 'parcelUpic', label: tr('Parcel number on the title deed'), max: 120, required: true },
  { key: 'titleDeedRef', label: tr('Title deed number'), max: 120 },
  { key: 'ownerName', label: tr("Owner's name, as on the title deed"), max: 255, required: true },
  // Fayda is for a person's property (one a company lists for its owner); a company's own is
  // checked by the company's TIN.
  ...(v.value?.sellerKind === 'COMPANY' && !form.listedByRepresentative ? [] : [{ key: 'ownerFaydaNumber' as TextKey, label: tr("Owner's Fayda number"), max: 40, hint: tr('Optional for now.') }]),
  { key: 'subCity', label: tr('Sub-city or town'), max: 120, required: true },
  { key: 'woreda', label: tr('Woreda'), max: 60 },
  { key: 'houseNumber', label: tr('House number'), max: 60 },
  { key: 'unitNumber', label: tr('Unit number'), max: 60 }
])
// Being reviewed: nothing can be changed. A closed case can: that starts a new one.
const locked = computed(() => v.value?.status === 'PENDING' || v.value?.status === 'IN_REVIEW')
const closed = computed(() => ['VERIFIED', 'REJECTED', 'EXPIRED', 'REVOKED'].includes(v.value?.status || ''))

const day = (iso?: string) => (iso ? new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '—')
const validNote = computed(() => trf('Verified on {{from}}, valid until {{until}}.', { from: day(v.value?.verifiedAt), until: day(v.value?.expiresAt) }))
const message = (e: any, fallback: string) => e?.response?.data?.message || fallback

function show(next: PropertyVerification) {
  v.value = next
  for (const f of ['subCity', 'woreda', 'houseNumber', 'parcelUpic', 'unitNumber', 'titleDeedRef', 'ownerName', 'ownerFaydaNumber'] as TextKey[]) form[f] = next[f] || ''
  form.listedByRepresentative = !!next.listedByRepresentative
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    show(await verificationApi.current(props.propertyId))
  } catch (e) {
    error.value = message(e, tr('The verification could not be loaded.'))
  } finally {
    loading.value = false
  }
}

async function save() {
  busy.value = true
  saved.value = false
  error.value = ''
  try {
    show(await verificationApi.save(props.propertyId, { ...form }))
    saved.value = true
    return true
  } catch (e) {
    error.value = message(e, tr('The details could not be saved.'))
    return false
  } finally {
    busy.value = false
  }
}

/** Saves what is typed, then sends it: the reviewers get what the seller sees. */
async function submit() {
  if (!(await save())) return
  busy.value = true
  saved.value = false
  try {
    show(await verificationApi.submit(props.propertyId))
  } catch (e) {
    error.value = message(e, tr('It could not be sent for verification.'))
  } finally {
    busy.value = false
  }
}

onMounted(load)
// The documents panel calls this after an upload or a removal: what is missing has changed.
defineExpose({ reload: load })
</script>
