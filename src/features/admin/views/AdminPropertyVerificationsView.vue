<template>
  <AdminLayout>
    <div class="space-y-6">
      <div>
        <h1 class="text-2xl sm:text-3xl font-bold text-admin-fg">{{ tr('Property verification') }}</h1>
        <p class="mt-2 text-sm text-admin-subtle">{{ tr('Sellers send a property with its papers; a reviewer checks them and decides. The oldest waiting is first.') }}</p>
      </div>

      <!-- The shared table: the server searches, filters, sorts and pages the queue. -->
      <DataTable v-bind="table" :columns="columns" :empty-text="tr('No verification matches.')" :row-test-id="(v) => `verification-${v.id}`" min-width="64rem" @query="loadTable">
        <template #toolbar>
          <div class="flex flex-wrap gap-2" role="tablist">
            <button
              v-for="s in TABS"
              :key="s ?? 'ALL'"
              type="button"
              role="tab"
              :aria-selected="status === s"
              class="rounded-full px-3 py-1 text-xs font-semibold"
              :class="status === s ? 'bg-admin-accent text-admin-accent-fg' : 'border border-admin-line/20 bg-admin-surface text-admin-muted hover:text-admin-fg'"
              :data-testid="`tab-${s ?? 'ALL'}`"
              @click="setStatus(s)"
            >
              {{ s ? trv(statusWords(s)) : tr('All') }}
            </button>
          </div>
        </template>
        <template #cell-propertyTitle="{ row }">
          <span class="font-semibold text-admin-fg">{{ row.propertyTitle }}</span>
          <span v-if="row.duplicateParcel" class="ms-2 rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-700" data-testid="flag-duplicate">{{ tr('Parcel listed twice') }}</span>
        </template>
        <template #cell-status="{ row }">
          <span class="rounded-full px-2 py-0.5 text-[11px] font-semibold" :class="VERIFICATION_STATUS_CLASS[row.status]">{{ trv(statusWords(row.status)) }}</span>
        </template>
        <template #cell-actions="{ row }">
          <button type="button" class="btn-primary" :data-testid="`review-${row.id}`" @click="open(row)">{{ tr('Review') }}</button>
        </template>
      </DataTable>
    </div>

    <!-- The case: read and decided in a pop-up; a failure is shown inside it. -->
    <PopUp v-if="opened" :title="opened.propertyTitle || tr('Property verification')" size="xl" tone="admin" testid="verification-popup" @close="close">
      <div class="space-y-5 text-sm text-admin-fg" data-testid="verification-case">
        <p v-if="caseError" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert" data-testid="case-error">{{ caseError }}</p>

        <div class="flex flex-wrap items-center gap-2">
          <span class="rounded-full px-2 py-0.5 text-[11px] font-semibold" :class="VERIFICATION_STATUS_CLASS[opened.status]" data-testid="case-status">{{ trv(statusWords(opened.status)) }}</span>
          <span v-if="opened.manualOverride" class="rounded-full bg-purple-100 px-2 py-0.5 text-[11px] font-semibold text-purple-800" data-testid="case-override">{{ tr('Verified by the decision of a super admin') }}</span>
          <span v-if="opened.verifiedAt" class="text-xs text-admin-subtle">{{ validNote }}</span>
        </div>
        <p v-if="opened.overrideReason" class="text-xs text-admin-muted">{{ tr('Reason') }}: {{ opened.overrideReason }}</p>
        <p v-if="opened.infoRequest" class="rounded-lg bg-orange-50 px-3 py-2 text-orange-900">{{ tr('Asked of the seller') }}: {{ opened.infoRequest }}</p>
        <p v-if="opened.rejectionReason" class="rounded-lg bg-red-50 px-3 py-2 text-red-800">{{ tr('Reason') }}: {{ opened.rejectionReason }}</p>

        <!-- Another listing states the same parcel: how double selling shows. -->
        <div v-if="opened.sameParcel?.length" class="rounded-lg bg-red-50 px-3 py-2 text-red-800" data-testid="case-same-parcel">
          <p class="font-semibold">{{ tr('The same parcel and unit are stated on another listing:') }}</p>
          <ul class="mt-1 list-disc ps-5">
            <li v-for="o in opened.sameParcel" :key="o.verificationId">{{ o.propertyTitle }} ({{ trv(statusWords(o.status)) }})</li>
          </ul>
        </div>

        <section>
          <h3 class="mb-2 text-xs font-semibold uppercase tracking-wide text-admin-subtle">{{ tr('What the seller states') }}</h3>
          <dl class="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2">
            <div v-for="f in stated" :key="f.label" class="flex gap-2"><dt class="text-admin-subtle">{{ f.label }}</dt><dd class="break-all">{{ f.value || '—' }}</dd></div>
          </dl>
        </section>

        <section data-testid="case-seller">
          <h3 class="mb-2 text-xs font-semibold uppercase tracking-wide text-admin-subtle">{{ tr('Who sells') }}</h3>
          <!-- A developer is checked by its TIN on eTrade; a person by Fayda, which is optional for now. -->
          <template v-if="opened.companyId">
            <p>{{ opened.companyName }} · {{ tr('TIN') }} {{ opened.companyTin || '—' }} · {{ tr('Company verification') }}: {{ trv(statusWords(opened.companyVerificationLevel)) }}</p>
            <EtradeCheck class="mt-2" tone="admin" :organization-id="opened.companyId" :has-tin="!!opened.companyTin" />
          </template>
          <!-- Listed for its owner, a person: Fayda applies, and the company above only lists it. -->
          <p v-if="opened.sellerKind !== 'COMPANY'" class="mt-2" data-testid="case-individual">
            {{ tr('The owner is a person, not the company that lists it.') }}
            <span v-if="opened.ownerFaydaNumber">{{ tr('Fayda number') }}: {{ opened.ownerFaydaNumber }}. {{ tr('It has not been checked with Fayda: that is not connected yet.') }}</span>
            <span v-else>{{ tr('No Fayda number was given (optional for now).') }}</span>
          </p>
        </section>

        <section>
          <h3 class="mb-2 text-xs font-semibold uppercase tracking-wide text-admin-subtle">{{ tr('Documents of this case') }}</h3>
          <DataTable :columns="documentColumns" :rows="opened.documents || []" :searchable="false" :empty-text="tr('No document was sent with this case.')" :row-test-id="(d) => `case-doc-${d.document.id}`">
            <template #cell-file="{ row }">
              {{ row.document.fileName }}
              <span v-if="row.changedSinceSubmitted" class="ms-2 rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-700" data-testid="doc-changed">{{ tr('Changed after it was sent') }}</span>
            </template>
            <template #cell-actions="{ row }">
              <button type="button" :data-testid="`open-doc-${row.document.id}`" @click="openFile(row.document.id)">{{ tr('Open') }}</button>
            </template>
            <template #expanded="{ row }">
              <p class="break-all font-mono text-[10px] text-admin-subtle">SHA-256 {{ row.document.sha256 || '—' }}</p>
            </template>
          </DataTable>
        </section>

        <!-- The decision. What needs typing opens its own pop-up above this one. -->
        <section class="flex flex-wrap items-center justify-end gap-2 border-t border-admin-line/10 pt-4" data-testid="case-actions">
          <RowActionForm :label="tr('Notes')" :title="tr('Notes of the reviewers')" :hint="tr('For the reviewers only; the seller never sees them.')" testid="case-notes" tone="admin" :fields="[{ key: 'note', label: tr('Notes'), type: 'textarea', value: opened.internalNotes || '', maxlength: 4000 }]" :action="(typed) => saveNotes(String(typed.note || ''))" />
          <button v-if="opened.status === 'PENDING'" type="button" class="btn btn-outline btn-sm" :disabled="busy" data-testid="case-start" @click="step('start-review')">{{ tr('Take into review') }}</button>
          <RowActionForm v-if="waiting" :label="tr('Ask for information')" :hint="tr('The seller sees this and can send the case again.')" testid="case-info" tone="admin" :fields="[{ key: 'note', label: tr('What is needed'), type: 'textarea', required: true, maxlength: 2000 }]" :action="(typed) => step('request-info', { note: String(typed.note || '') })" />
          <RowActionForm v-if="waiting || opened.status === 'NEEDS_INFO'" :label="tr('Reject')" look="danger" :hint="tr('The seller sees the reason.')" testid="case-reject" tone="admin" :fields="[{ key: 'note', label: tr('Reason'), type: 'textarea', required: true, maxlength: 2000 }]" :action="(typed) => step('reject', { note: String(typed.note || '') })" />
          <RowActionForm v-if="waiting" :label="tr('Verify')" look="primary" :hint="tr('Confirm each point you checked. The badge is our own check, not a legal guarantee of title.')" testid="case-verify" tone="admin" :fields="checklist" :action="(typed) => step('verify', decision(typed))" />
          <!-- Only a super admin goes around the checklist or takes a verification back. -->
          <RowActionForm v-if="superAdmin && canOverride" :label="tr('Verify without the checklist')" :hint="tr('For a record that cannot be checked the usual way. The reason is kept with the case.')" testid="case-override-form" tone="admin" :fields="[{ key: 'note', label: tr('Reason'), type: 'textarea', required: true, maxlength: 2000 }, months]" :action="(typed) => step('override', { note: String(typed.note || ''), validMonths: Number(typed.validMonths) || undefined })" />
          <RowActionForm v-if="superAdmin && opened.status === 'VERIFIED'" :label="tr('Withdraw verification')" look="danger" testid="case-revoke" tone="admin" :fields="[{ key: 'note', label: tr('Reason'), type: 'textarea', required: true, maxlength: 2000 }]" :action="(typed) => step('revoke', { note: String(typed.note || '') })" />
        </section>

        <section>
          <h3 class="mb-2 text-xs font-semibold uppercase tracking-wide text-admin-subtle">{{ tr('History') }}</h3>
          <DataTable :columns="historyColumns" :rows="opened.auditLog || []" :searchable="false" :empty-text="tr('Nothing has happened to this case yet.')" :row-test-id="(a) => `audit-${a.createdAt}`" />
        </section>
      </div>
    </PopUp>
  </AdminLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AdminLayout from '../components/AdminLayout.vue'
import DataTable from '@/shared/components/DataTable.vue'
import PopUp from '@/shared/components/PopUp.vue'
import RowActionForm from '@/shared/components/RowActionForm.vue'
import EtradeCheck from '@/shared/components/EtradeCheck.vue'
import { tr, trf, trv } from '@/i18n/autoText'
import { useAuthStore } from '@/features/auth'
import { useServerTable } from '@/shared/api/serverTable'
import { openProtectedFile } from '@/shared/api/protectedFile'
import { documentsApi } from '@/features/property/api/documents.api'
import { statusWords, VERIFICATION_STATUS_CLASS, verificationApi, type PropertyVerification, type VerificationDecision, type VerificationStatus } from '@/features/property/api/verification.api'
import { refreshAdminBadges } from '../composables/useAdmin'

/** The reviewers' queue of property verifications and the case each one opens. */
const { t } = useI18n()
const auth = useAuthStore()
const superAdmin = computed(() => auth.hasRole('SUPER_ADMIN'))

const TABS: (VerificationStatus | null)[] = ['PENDING', 'IN_REVIEW', 'NEEDS_INFO', 'VERIFIED', 'REJECTED', null]
const status = ref<VerificationStatus | null>('PENDING')
const { table, load: loadTable } = useServerTable((params: Record<string, unknown>) => verificationApi.adminList(params), {
  sort: { key: 'submittedAt', dir: 'asc' },
  extra: () => ({ status: status.value }),
  failed: tr('The verifications could not be loaded.')
})

const day = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '—')
const when = (iso?: string | null) => (iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—')

const columns = computed(() => [
  // The property's title is not a field of the case: it is shown, not filtered or sorted by.
  { key: 'propertyTitle', label: tr('Property'), sortable: false, filter: false },
  { key: 'parcelUpic', label: tr('Parcel number') },
  { key: 'jurisdictionCode', label: tr('Jurisdiction') },
  { key: 'ownerName', label: tr('Owner') },
  { key: 'method', label: tr('Method'), value: (v: PropertyVerification) => trv(statusWords(v.method)) },
  { key: 'submittedAt', label: tr('Sent'), nowrap: true, value: (v: PropertyVerification) => when(v.submittedAt), exportValue: (v: PropertyVerification) => v.submittedAt || '' },
  // The state is chosen with the tabs above the table.
  { key: 'status', label: tr('Status'), filter: false, value: (v: PropertyVerification) => trv(statusWords(v.status)) },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])
const documentColumns = computed(() => [
  { key: 'type', label: tr('Document'), value: (d: any) => t(`documents.types.${d.document.documentType}`) },
  { key: 'number', label: tr('Number'), value: (d: any) => d.document.documentNumber || '' },
  { key: 'file', label: tr('File'), value: (d: any) => d.document.fileName },
  { key: 'status', label: tr('Status'), value: (d: any) => trv(statusWords(d.document.status)) },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])
const historyColumns = computed(() => [
  { key: 'createdAt', label: tr('When'), nowrap: true, value: (a: any) => when(a.createdAt) },
  { key: 'toStatus', label: tr('Became'), value: (a: any) => trv(statusWords(a.toStatus)) },
  { key: 'actor', label: tr('By'), value: (a: any) => [a.actorName, trv(statusWords(a.actorRole))].filter(Boolean).join(' · ') },
  { key: 'notes', label: tr('Note') }
])

function setStatus(s: VerificationStatus | null) {
  status.value = s
  loadTable({ page: 0 })
}

// ---- the opened case
const opened = ref<PropertyVerification | null>(null)
const caseError = ref('')
const busy = ref(false)
const waiting = computed(() => opened.value?.status === 'PENDING' || opened.value?.status === 'IN_REVIEW')
const canOverride = computed(() => !!opened.value && !['VERIFIED', 'DRAFT'].includes(opened.value.status))
const hasPoa = computed(() => !!opened.value?.listedByRepresentative || (opened.value?.documents || []).some((d) => d.document.documentType === 'POWER_OF_ATTORNEY'))
const validNote = computed(() => trf('Verified on {{from}}, valid until {{until}}.', { from: day(opened.value?.verifiedAt), until: day(opened.value?.expiresAt) }))
const stated = computed(() => {
  const v = opened.value
  if (!v) return []
  return [
    { label: tr('Parcel number'), value: v.parcelUpic },
    { label: tr('Title deed number'), value: v.titleDeedRef },
    { label: tr('Owner'), value: v.ownerName },
    { label: tr('Jurisdiction'), value: v.jurisdictionCode },
    { label: tr('Sub-city or town'), value: v.subCity },
    { label: tr('Woreda'), value: v.woreda },
    { label: tr('House number'), value: v.houseNumber },
    { label: tr('Unit number'), value: v.unitNumber },
    { label: tr('Listed for the owner by a representative'), value: v.listedByRepresentative ? tr('Yes') : tr('No') },
    { label: tr('Sent by'), value: v.submittedByName },
    { label: tr('Sent'), value: when(v.submittedAt) }
  ]
})
const months = computed(() => ({ key: 'validMonths', label: tr('Valid for (months)'), type: 'number' as const, value: 12, min: 1, max: 24, step: 1 }))
const checklist = computed(() => [
  { key: 'ownerMatch', label: tr('The owner matches the title'), type: 'checkbox' as const, value: false },
  { key: 'parcelMatch', label: tr('The parcel matches the title'), type: 'checkbox' as const, value: false },
  { key: 'encumbranceChecked', label: tr('Mortgages, liens and court orders were checked'), type: 'checkbox' as const, value: false },
  ...(hasPoa.value ? [{ key: 'poaValid', label: tr('The power of attorney is valid'), type: 'checkbox' as const, value: false }] : []),
  months.value,
  { key: 'note', label: tr('Note'), type: 'textarea' as const, maxlength: 2000 }
])
const decision = (typed: Record<string, unknown>): VerificationDecision => ({
  ownerMatch: !!typed.ownerMatch,
  parcelMatch: !!typed.parcelMatch,
  encumbranceChecked: !!typed.encumbranceChecked,
  poaValid: !!typed.poaValid,
  validMonths: Number(typed.validMonths) || undefined,
  note: String(typed.note || '')
})

async function open(row: PropertyVerification) {
  caseError.value = ''
  opened.value = row
  try {
    opened.value = await verificationApi.adminGet(row.id as string)
  } catch (e: any) {
    caseError.value = e?.response?.data?.message || tr('The case could not be loaded.')
  }
}

function close() {
  opened.value = null
}

/** A step on the case. A failure is thrown to the form that asked, which shows it. */
async function step(name: string, body: VerificationDecision = {}) {
  if (!opened.value?.id) return
  busy.value = true
  caseError.value = ''
  try {
    opened.value = await verificationApi.act(opened.value.id, name, body)
    refreshAdminBadges()
    await loadTable()
  } catch (e: any) {
    // The step's own form shows it; a step with no form (Take into review) shows it here.
    if (name === 'start-review') caseError.value = e?.response?.data?.message || tr('The case could not be changed.')
    else throw e
  } finally {
    busy.value = false
  }
}

async function saveNotes(note: string) {
  if (!opened.value?.id) return
  opened.value = await verificationApi.saveNotes(opened.value.id, note)
}

async function openFile(documentId: string) {
  try {
    await openProtectedFile(documentsApi.adminFilePath(documentId))
  } catch {
    caseError.value = tr('The file could not be opened.')
  }
}

onMounted(() => loadTable())
</script>
