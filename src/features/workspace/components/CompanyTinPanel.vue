<template>
  <!-- A company's TIN: the one in force, checking it on eTrade, changing it, and the documents
       eTrade can give. A TIN others rely on is not typed over: it changes with a request. -->
  <section class="space-y-3" data-testid="company-tin-panel">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h3 class="text-sm font-semibold text-gray-900">{{ tr('Tax identification number (TIN)') }}</h3>
        <p class="text-xs text-gray-500">{{ tr('Ten digits. eTrade helps fill in and check the details of the company; it does not prove who owns the company or that its taxes are paid.') }}</p>
      </div>
      <span v-if="status" class="font-mono text-sm font-semibold text-gray-900" data-testid="tin-current">{{ status.tin || tr('Not written yet') }}</span>
    </div>

    <p v-if="error" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert" data-testid="tin-error">{{ error }}</p>
    <p v-if="note" class="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800" data-testid="tin-note">{{ note }}</p>
    <p v-if="loading" class="text-xs text-gray-500">{{ tr('Loading…') }}</p>

    <template v-else-if="status">
      <!-- A request that waits: the active TIN stays until an admin decides. -->
      <div v-if="status.pending" class="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900" data-testid="tin-pending">
        <p>{{ pendingLine }}</p>
        <p class="mt-1 text-xs">{{ trv(etradeOutcomeWords(status.pending)) }}<span v-if="status.pending.etradeBusinessName">: {{ status.pending.etradeBusinessName }}</span></p>
        <button type="button" class="btn btn-outline btn-sm mt-2" :disabled="busy" data-testid="tin-cancel" @click="cancel">{{ tr('Withdraw the request') }}</button>
      </div>

      <div class="flex flex-wrap items-center gap-2" data-testid="tin-actions">
        <!-- Not relied on yet: written directly. Verified: a request an admin reviews. -->
        <RowActionForm v-if="!status.locked" :label="status.tin ? tr('Change the TIN') : tr('Write the TIN')" testid="tin-set" :fields="[{ key: 'tin', label: tr('TIN (ten digits)'), value: status.tin || '', required: true, maxlength: 20 }]" :action="(typed) => setTin(String(typed.tin || ''))" />
        <RowActionForm
          v-else-if="!status.pending"
          :label="tr('Ask to change the TIN')"
          :hint="tr('Your company is verified, so the TIN in use stays until our team has checked the new one. We look the new TIN up on eTrade and keep the answer with your request.')"
          testid="tin-request"
          :fields="[
            { key: 'tin', label: tr('New TIN (ten digits)'), required: true, maxlength: 20 },
            { key: 'reason', label: tr('Why it changes'), type: 'textarea', required: true, maxlength: 2000 }
          ]"
          :action="(typed) => request(String(typed.tin || ''), String(typed.reason || ''))"
        />
        <button v-if="status.tin" type="button" class="btn btn-outline btn-sm" :disabled="busy" data-testid="tin-documents" @click="documents">{{ tr('Get documents from eTrade') }}</button>
      </div>

      <!-- The company's own record at the Ministry of Trade, read by its TIN. -->
      <EtradeCheck v-if="status.tin" :tin="status.tin" :applicable="applicable" @apply="(d) => $emit('apply', d)" />

      <DataTable v-if="status.history.length" tone="plain" :columns="columns" :rows="status.history" :searchable="false" :row-test-id="(c) => `tin-change-${c.id}`">
        <template #cell-status="{ row }">
          <span class="rounded-full px-2 py-0.5 text-[11px] font-semibold" :class="TIN_CHANGE_STATUS_CLASS[row.status]">{{ trv(words(row.status)) }}</span>
        </template>
      </DataTable>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import DataTable from '@/shared/components/DataTable.vue'
import RowActionForm from '@/shared/components/RowActionForm.vue'
import EtradeCheck from '@/shared/components/EtradeCheck.vue'
import { tr, trf, trv } from '@/i18n/autoText'
import type { EtradeBusinessDetails } from '@/shared/api/etrade'
import { companyTinApi, etradeOutcomeWords, TIN_CHANGE_STATUS_CLASS, type TinChange, type TinStatus } from '../api/companyTin.api'

const props = withDefaults(
  defineProps<{
    organizationId: string
    /** The screen has a form that can take eTrade's details ("Use these details"). */
    applicable?: boolean
  }>(),
  { applicable: false }
)
const emit = defineEmits<{
  /** The TIN in force changed, or documents were added: the screen reads the company again. */
  changed: []
  /** Whether the TIN needs a request to change: a form shows its own TIN box read-only. */
  locked: [locked: boolean]
  apply: [details: EtradeBusinessDetails]
}>()

const status = ref<TinStatus | null>(null)
const loading = ref(false)
const busy = ref(false)
const error = ref('')
const note = ref('')

const words = (s?: string | null) => {
  const w = (s || '').toLowerCase().replace(/_/g, ' ')
  return w ? w[0].toUpperCase() + w.slice(1) : ''
}
const day = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '')
const message = (e: any, fallback: string) => e?.response?.data?.message || fallback
const pendingLine = computed(() =>
  status.value?.pending ? trf('You asked to change the TIN to {{tin}} on {{date}}. Our team is checking it; the TIN in use stays until then.', { tin: status.value.pending.requestedTin, date: day(status.value.pending.createdAt) }) : ''
)
const columns = computed(() => [
  { key: 'createdAt', label: tr('Asked on'), nowrap: true, value: (c: TinChange) => day(c.createdAt) },
  { key: 'currentTin', label: tr('From') },
  { key: 'requestedTin', label: tr('To') },
  { key: 'etrade', label: tr('eTrade'), value: (c: TinChange) => trv(etradeOutcomeWords(c)) },
  { key: 'status', label: tr('Status'), value: (c: TinChange) => trv(words(c.status)) },
  { key: 'reviewNote', label: tr('Note') }
])

async function load() {
  loading.value = true
  error.value = ''
  try {
    status.value = await companyTinApi.status(props.organizationId)
    emit('locked', status.value.locked)
  } catch (e) {
    error.value = message(e, tr('The TIN could not be loaded.'))
  } finally {
    loading.value = false
  }
}

/** The forms show their own failure: these throw to them. */
async function setTin(tin: string) {
  status.value = await companyTinApi.setTin(props.organizationId, tin)
  emit('changed')
}

async function request(tin: string, reason: string) {
  await companyTinApi.request(props.organizationId, tin, reason)
  await load()
}

async function cancel() {
  if (!status.value?.pending) return
  busy.value = true
  error.value = ''
  try {
    await companyTinApi.cancel(props.organizationId, status.value.pending.id)
    await load()
  } catch (e) {
    error.value = message(e, tr('The request could not be withdrawn.'))
  } finally {
    busy.value = false
  }
}

/** eTrade down or unknown TIN: nothing is stored, and the company uploads by hand as before. */
async function documents() {
  busy.value = true
  error.value = ''
  note.value = ''
  try {
    const made = await companyTinApi.documentsFromEtrade(props.organizationId)
    note.value = made.added.length
      ? tr('Your registration and licence records from eTrade were added to the documents of the company for our team to check. The TIN and VAT certificates are not on eTrade: upload them yourself.')
      : tr('The company already has these documents; nothing was replaced. The TIN and VAT certificates are not on eTrade: upload them yourself.')
    if (made.added.length) emit('changed')
  } catch (e: any) {
    const code = e?.response?.status
    error.value =
      code === 404
        ? tr('eTrade has no business registered under this TIN. Upload the documents yourself.')
        : code === 502 || code === 503 || code === 504
          ? tr('eTrade could not be reached. Upload the documents yourself, or try again later.')
          : message(e, tr('The documents could not be added.'))
  } finally {
    busy.value = false
  }
}

onMounted(load)
watch(() => props.organizationId, load)
defineExpose({ reload: load })
</script>
