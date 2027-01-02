<template>
  <!-- A company's registration read from the Ministry of Trade's eTrade by its TIN. One block for
       every screen: the button, what came back, and how it compares with what the company wrote. -->
  <section class="space-y-3 rounded-lg border p-3 text-sm" :class="look.box" data-testid="etrade-check">
    <div v-if="!record" class="flex flex-wrap items-center justify-between gap-2">
      <p class="text-xs" :class="look.soft">{{ tr('Checks the TIN against the eTrade record of the Ministry of Trade.') }}</p>
      <button type="button" class="btn btn-outline btn-sm" :disabled="loading || !canCheck" data-testid="etrade-check-button" @click="check">
        {{ loading ? tr('Checking…') : tr('Check on eTrade') }}
      </button>
    </div>
    <p v-if="!record && !canCheck" class="text-xs" :class="look.soft" data-testid="etrade-no-tin">{{ tr('No TIN is written for this organization.') }}</p>
    <p v-if="error" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert" data-testid="etrade-error">{{ error }}</p>
    <p v-if="notFound" class="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900" data-testid="etrade-not-found">{{ tr('eTrade has no business registered under this TIN.') }}</p>

    <div v-if="details" class="space-y-3" data-testid="etrade-card">
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p class="text-base font-semibold" :class="look.strong" data-testid="etrade-business-name">{{ details.businessName || '—' }}</p>
          <p v-if="details.businessNameAmharic" :class="look.soft">{{ details.businessNameAmharic }}</p>
        </div>
        <span class="rounded-full px-2.5 py-0.5 text-xs font-semibold" :class="details.hasActiveLicense ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-800'" data-testid="etrade-license-summary">
          {{ details.hasActiveLicense ? tr('Licence valid today') : tr('No licence valid today') }}
        </span>
      </div>

      <ul v-if="checkRows.length" class="flex flex-wrap gap-2" data-testid="etrade-checks">
        <li v-for="c in checkRows" :key="c.key" class="rounded-md px-2 py-0.5 text-xs font-semibold" :class="c.value === true ? 'bg-green-100 text-green-700' : c.value === false ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-600'" :data-testid="`etrade-check-${c.key}`">
          {{ c.label }}: {{ c.value === true ? tr('matches') : c.value === false ? tr('does not match') : tr('not compared') }}
        </li>
      </ul>

      <dl class="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2">
        <div class="flex gap-2"><dt :class="look.soft">{{ tr('TIN') }}</dt><dd class="font-mono">{{ details.tin }}</dd></div>
        <div class="flex gap-2"><dt :class="look.soft">{{ tr('Legal form') }}</dt><dd>{{ details.legalCondition?.name || details.legalCondition?.nameAmharic || '—' }}</dd></div>
        <div class="flex gap-2"><dt :class="look.soft">{{ tr('Registration number') }}</dt><dd class="break-all font-mono" data-testid="etrade-reg-no">{{ details.registrationNumber || '—' }}</dd></div>
        <div class="flex gap-2"><dt :class="look.soft">{{ tr('Registered on') }}</dt><dd data-testid="etrade-reg-date">{{ day(details.registrationDate, details.registrationDateRaw, details.registrationDateEthiopian) }}</dd></div>
        <div v-if="addressLine(details.address)" class="flex gap-2 sm:col-span-2"><dt :class="look.soft">{{ tr('Address') }}</dt><dd data-testid="etrade-address">{{ addressLine(details.address) }}</dd></div>
        <div v-if="details.associates?.length" class="flex gap-2 sm:col-span-2">
          <dt :class="look.soft">{{ tr('Managers') }}</dt>
          <dd>{{ details.associates.map((a) => a.name || a.nameAmharic).filter(Boolean).join(', ') || '—' }}</dd>
        </div>
      </dl>

      <!-- The licences under the TIN: the shared table, as every list in a portal. -->
      <DataTable :tone="tone" :columns="licenceColumns" :rows="details.businesses || []" :searchable="false" :empty-text="tr('eTrade lists no licence under this TIN.')" :row-test-id="(b) => `etrade-license-${b.licenseNumber}`" />

      <div class="flex flex-wrap items-center justify-between gap-2 text-xs" :class="look.soft">
        <!-- The record on the ministry's own site: another website, not a page of ours. -->
        <a v-if="details.sourceUrl" :href="details.sourceUrl" target="_blank" rel="noopener" class="underline">{{ tr('Open on eTrade') }}</a>
        <button v-if="applicable" type="button" class="btn btn-primary btn-sm" data-testid="etrade-apply" @click="$emit('apply', details)">{{ tr('Use these details') }}</button>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import DataTable from './DataTable.vue'
import { tr } from '@/i18n/autoText'
import { etradeApi, etradeErrorMessage, normalizeTin, type EtradeAddress, type EtradeBusinessDetails, type EtradeLicensedBusiness, type EtradeVerificationChecks } from '@/shared/api/etrade'
import { day as calendarDay } from '@/shared/utils/deviceTime'

const props = withDefaults(
  defineProps<{
    /** One of ours: its stored TIN is checked and its name and numbers are compared. */
    organizationId?: string | null
    /** Whether that organization has a TIN (the button is off without one). */
    hasTin?: boolean
    /** Or a TIN typed in a form: looked up as it is. */
    tin?: string | null
    tone?: 'admin' | 'plain'
    /** A record read earlier and kept (a snapshot): it is shown as it is and eTrade is not asked. */
    record?: EtradeBusinessDetails | null
    /** Offers "Use these details", for a form that can take them. */
    applicable?: boolean
  }>(),
  { organizationId: null, hasTin: true, tin: null, record: null, tone: 'plain', applicable: false }
)
defineEmits<{ apply: [details: EtradeBusinessDetails] }>()

const loading = ref(false)
const error = ref('')
const notFound = ref(false)
const fetched = ref<EtradeBusinessDetails | null>(null)
const details = computed({ get: () => props.record || fetched.value, set: (v) => (fetched.value = v) })
const checks = ref<EtradeVerificationChecks | null>(null)

const look = computed(() =>
  props.tone === 'admin'
    ? { box: 'border-admin-line/15 text-admin-fg', soft: 'text-admin-subtle', strong: 'text-admin-fg' }
    : { box: 'border-gray-200 text-gray-800', soft: 'text-gray-500', strong: 'text-gray-900' }
)
const canCheck = computed(() => (props.organizationId ? props.hasTin : !!(props.tin || '').trim()))
const checkRows = computed(() => {
  const c = checks.value
  if (!c) return []
  return [
    { key: 'name', label: tr('Name'), value: c.nameMatches },
    { key: 'license', label: tr('Licence number'), value: c.licenseNumberMatches },
    { key: 'registration', label: tr('Registration number'), value: c.registrationNumberMatches }
  ]
})
const licenceColumns = computed(() => [
  { key: 'tradeName', label: tr('Trade name'), value: (b: EtradeLicensedBusiness) => b.tradeName || b.tradeNameAmharic || '' },
  { key: 'licenseNumber', label: tr('Licence number') },
  { key: 'licenseStatus', label: tr('Status'), value: (b: EtradeLicensedBusiness) => b.statusDescription || statusLabel(b.licenseStatus) },
  { key: 'renewedTo', label: tr('Valid until'), value: (b: EtradeLicensedBusiness) => day(b.renewedTo, b.renewedToRaw, b.renewedToEthiopian) },
  { key: 'sectors', label: tr('Sectors'), value: (b: EtradeLicensedBusiness) => (b.sectors || []).map((s) => s.description).filter(Boolean).join('; ') }
])

function addressLine(a?: EtradeAddress | null) {
  if (!a) return ''
  return [a.region, a.zone !== a.region ? a.zone : null, a.woreda, a.kebele, a.houseNumber].filter(Boolean).join(', ')
}

function statusLabel(status?: string | null) {
  if (status === 'ACTIVE') return tr('Valid')
  if (status === 'EXPIRED') return tr('Expired')
  if (status === 'NOT_YET_VALID') return tr('Not yet valid')
  return tr('Unknown')
}

// eTrade's Amharic page shows the Ethiopian date; a reader comparing the two finds it here beside ours.
function day(iso?: string | null, raw?: string | null, ethiopian?: string | null) {
  if (iso) {
    const d = calendarDay(iso)
    if (d && !Number.isNaN(d.getTime())) {
      const ours = d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
      return ethiopian ? `${ours} · ${ethiopian}` : ours
    }
  }
  return raw || '—'
}

function reset() {
  loading.value = false
  error.value = ''
  notFound.value = false
  details.value = null
  checks.value = null
}

async function check() {
  reset()
  loading.value = true
  try {
    if (props.organizationId) {
      const result = await etradeApi.verifyOrganization(props.organizationId)
      notFound.value = !result.found
      details.value = result.details || null
      checks.value = result.checks || null
    } else {
      const tin = normalizeTin(props.tin)
      if (!tin) {
        error.value = tr('The TIN must be ten digits.')
        return
      }
      details.value = await etradeApi.lookupBusiness(tin)
    }
  } catch (e) {
    error.value = etradeErrorMessage(e)
  } finally {
    loading.value = false
  }
}

// Another organization or another TIN: what was shown no longer belongs to it.
watch(() => [props.organizationId, props.tin], reset)
</script>
