<template>
  <WorkspaceLayout active="myTenders">
    <div class="min-h-screen bg-violet-50 py-8 px-4 text-gray-900 sm:px-6">
      <div class="mx-auto max-w-6xl space-y-5">
        <router-link :to="localized('/workspace/my-tenders')" class="inline-flex items-center gap-1 text-sm font-medium text-gray-600 hover:text-primary-700">← {{ $t('tender.myTenders') }}</router-link>
        <div v-if="loading" class="h-64 animate-pulse rounded-2xl bg-white" />
        <p v-else-if="error && !tender" class="rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{{ error }}</p>

        <template v-else-if="tender">
          <section class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ tender.reference }}</p>
                <h1 class="mt-1 text-2xl font-extrabold tracking-tight">{{ tender.title }}</h1>
                <p class="text-sm text-gray-600">{{ (locale === 'am' && tender.categoryNameAm) || tender.categoryNameEn }}<span v-if="tender.siteLocation"> · {{ tender.siteLocation }}</span> · {{ $t(`tender.visibility${tender.visibility === 'PUBLIC' ? 'Public' : 'Invited'}`) }}</p>
              </div>
              <TenderStatusBadge :status="tender.status" :deadline="tender.submissionDeadline" :bids="tender.bidCount ?? null" />
            </div>
            <div class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div class="rounded-xl bg-gray-50 p-3"><p class="text-xs text-gray-500">{{ $t('tender.deadline') }}</p><p class="font-semibold">{{ tender.submissionDeadline ? new Date(tender.submissionDeadline).toLocaleString() : '—' }}</p></div>
              <div class="rounded-xl bg-gray-50 p-3"><p class="text-xs text-gray-500">{{ $t('tender.tl.opening') }}</p><p class="font-semibold">{{ tender.openingAt ? new Date(tender.openingAt).toLocaleString() : '—' }}</p></div>
              <div class="rounded-xl bg-gray-50 p-3"><p class="text-xs text-gray-500">{{ $t('tender.invitedCount') }}</p><p class="font-semibold">{{ tender.invitationCount }}</p></div>
              <div class="rounded-xl bg-gray-50 p-3"><p class="text-xs text-gray-500">{{ $t('tender.bids') }}</p><p class="font-semibold">{{ tender.bidCount }}</p></div>
            </div>
            <div class="mt-4 flex flex-wrap gap-2">
              <template v-if="!readOnly">
                <router-link v-if="tender.status === 'DRAFT' || tender.status === 'OPEN'" :to="localized(`/workspace/my-tenders/${tender.id}/edit`)" class="btn btn-outline btn-sm">{{ $t('common.edit') }}</router-link>
                <button v-if="tender.status === 'DRAFT'" type="button" class="btn btn-primary btn-sm" :disabled="busy" data-testid="publish" @click="act(() => developerTenderApi.publish(tender.id))">{{ $t('tender.publish') }}</button>
                <button v-if="tender.status === 'OPEN'" type="button" class="btn btn-outline btn-sm" :disabled="busy" @click="confirmThen(() => developerTenderApi.close(tender.id), $t('tender.confirmClose'))">{{ $t('tender.closeNow') }}</button>
                <PopUpForm v-if="canReopen" :label="tr('Reopen for bids')" :title="tr('Reopen for bids')" testid="reopen" button-class="btn btn-primary btn-sm" size="md" :closeable="!reopening" @open="startReopen">
                  <template #default="{ close }">
                    <form class="space-y-3" @submit.prevent="reopen(close)">
                      <p class="text-sm text-gray-600">Choose a new deadline. The tender goes back on the board, companies that can bid are told, and bids stay sealed until the deadline.</p>
                      <label class="block text-sm font-medium text-gray-700">
                        <span>New submission deadline</span>
                        <input v-model="reopenAt" type="datetime-local" required :min="reopenMin" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" data-testid="reopen-deadline" />
                      </label>
                      <p v-if="reopenError" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert" data-testid="reopen-error">{{ reopenError }}</p>
                      <div class="flex justify-end gap-2">
                        <button type="button" class="btn btn-outline btn-sm" :disabled="reopening" @click="close">{{ $t('common.cancel') }}</button>
                        <button type="submit" class="btn btn-primary btn-sm" :disabled="reopening" data-testid="reopen-submit"><span v-if="reopening">Reopening...</span><span v-else>Reopen for bids</span></button>
                      </div>
                    </form>
                  </template>
                </PopUpForm>
                <button v-if="tender.status !== 'AWARDED' && tender.status !== 'CANCELLED'" type="button" class="btn btn-danger btn-sm" :disabled="busy" @click="cancel">{{ $t('tender.cancelTender') }}</button>
              </template>
              <router-link v-if="tender.status !== 'DRAFT'" :to="localized(`/workspace/tenders/${tender.reference}`)" class="btn btn-outline btn-sm">{{ $t('tender.viewPublic') }}</router-link>
            </div>
            <p v-if="canReopen && tender.bidCount === 0" class="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800" data-testid="no-bids-note">The deadline passed and no bid came in, so there is nothing to evaluate. Reopen it for bids with a new deadline, or cancel it.</p>
            <p v-if="tender.status === 'AWARDED'" class="mt-3 rounded-lg bg-primary-50 px-3 py-2 text-sm font-semibold text-primary-800">{{ $t('tender.awardedTo', { name: tender.awardedTo || '—' }) }}<span v-if="tender.awardReason" class="font-normal"> — {{ tender.awardReason }}</span></p>
            <p v-if="notice" class="mt-3 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800" role="status">{{ notice }}</p>
            <p v-if="error" class="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{{ error }}</p>
          </section>

          <div class="flex gap-2" role="tablist">
            <button v-for="tab in ['bids', 'invitations', 'questions']" :key="tab" type="button" role="tab" :aria-selected="activeTab === tab" class="rounded-full px-4 py-2 text-sm font-semibold" :class="activeTab === tab ? 'bg-primary-600 text-white' : 'border border-gray-300 bg-white text-gray-700'" :data-testid="`tab-${tab}`" @click="activeTab = tab">{{ $t(`tender.tab.${tab}`) }}</button>
          </div>

          <!-- Bids -->
          <section v-show="activeTab === 'bids'" class="space-y-4" data-testid="bids-panel">
            <div v-if="!tender.openedAt" class="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm" data-testid="sealed-notice">
              <p class="font-semibold">{{ $t('tender.sealedTitle', { n: bids.length }) }}</p>
              <p class="text-gray-700">{{ $t('tender.sealedText', { date: tender.openingAt ? new Date(tender.openingAt).toLocaleString() : '—' }) }}</p>
              <ul class="mt-2 flex flex-wrap gap-2"><li v-for="b in bids" :key="b.id" class="rounded-full bg-white px-3 py-1 text-xs font-semibold">{{ b.bidder.name }}</li></ul>
            </div>
            <template v-else>
              <div v-if="!bids.length" class="rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">{{ $t('tender.noBids') }}</div>
              <!-- The shared table: search, sort and paging are its own; it stacks into cards on a phone. -->
              <div v-else data-testid="bids-table">
                <DataTable tone="plain" :columns="bidColumns" :rows="bids" :row-test-id="(b) => `bid-${b.id}`" :row-class="(b) => (b.status === 'AWARDED' ? 'bg-primary-50' : '')" min-width="860px">
                  <template #cell-bidder="{ row: b }">
                    <p class="font-semibold">{{ b.bidder.name }}</p>
                    <p class="text-xs text-gray-500">v{{ b.versionNo }} · {{ b.submittedAt ? new Date(b.submittedAt).toLocaleDateString() : '' }}</p>
                    <button type="button" class="mt-1 text-xs font-semibold text-primary-700 hover:underline" data-testid="bid-details" @click="expanded = b.id">{{ $t('tender.showDetails') }}</button>
                  </template>
                  <template #cell-totalAmount="{ row: b }">
                    <span class="font-extrabold text-primary-800">{{ money(b.totalAmount, b.currency) }}</span>
                    <p class="text-[11px] font-normal text-gray-500">{{ b.vatInclusive ? $t('market.vatIncl') : $t('market.vatExcl') }}</p>
                  </template>
                  <template #cell-durationDays="{ row: b }">{{ b.durationDays != null ? $t('market.leadDays', { n: b.durationDays }) : '—' }}</template>
                  <!-- Scores are read here; the inputs open in a pop-up (docs/BOUNDARIES.md, rule 4). -->
                  <template #cell-scoreOther="{ row: b }">
                    <div class="flex items-center justify-end gap-2">
                      <span :data-testid="`scores-${b.id}`">{{ scoreLine(b) }}</span>
                      <PopUpForm v-if="!readOnly" :label="$t('tender.score')" :title="`${$t('tender.score')} · ${b.bidder.name}`" :testid="`score-${b.id}`" button-class="rounded-full bg-gray-800 px-2 py-0.5 text-[11px] font-bold text-white" size="sm" :disabled="busy" :closeable="!busy" @open="openScore(b)">
                        <template #default="{ close }">
                            <form class="space-y-3 text-left text-sm" data-testid="score-form" @submit.prevent="submitScore(b, close)">
                              <p v-if="scoreError" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert" data-testid="score-error">{{ scoreError }}</p>
                              <div class="grid grid-cols-3 gap-2">
                                <label class="block text-xs font-medium text-gray-600">{{ $t('tender.weightExperience') }}<input v-model.number="scores[b.id].experience" type="number" min="0" max="100" class="mt-1 w-full rounded border border-gray-300 px-2 py-1.5 text-sm" data-testid="score-experience" /></label>
                                <label class="block text-xs font-medium text-gray-600">{{ $t('tender.weightDuration') }}<input v-model.number="scores[b.id].duration" type="number" min="0" max="100" class="mt-1 w-full rounded border border-gray-300 px-2 py-1.5 text-sm" data-testid="score-duration" /></label>
                                <label class="block text-xs font-medium text-gray-600">{{ $t('tender.weightQuality') }}<input v-model.number="scores[b.id].quality" type="number" min="0" max="100" class="mt-1 w-full rounded border border-gray-300 px-2 py-1.5 text-sm" data-testid="score-quality" /></label>
                              </div>
                              <div class="flex flex-wrap gap-2">
                                <button type="submit" class="btn btn-primary btn-sm" :disabled="busy" data-testid="score-submit">{{ $t('tender.score') }}</button>
                                <button type="button" class="btn btn-outline btn-sm" :disabled="busy" @click="close">{{ $t('common.cancel') }}</button>
                              </div>
                            </form>
                        </template>
                      </PopUpForm>
                    </div>
                  </template>
                  <template #cell-scoreTotal="{ row: b }"><span class="font-bold">{{ b.scoreTotal ?? '—' }}</span></template>
                  <template #cell-status="{ row: b }"><span class="rounded-full px-2 py-0.5 text-[11px] font-bold" :class="bidCls(b.status)">{{ $t(`tender.bidStatus.${b.status}`) }}</span></template>
                  <template #cell-actions="{ row: b }">
                    <div v-if="tender.status !== 'AWARDED' && tender.status !== 'CANCELLED' && !readOnly" class="flex justify-end gap-1">
                      <button v-if="b.status !== 'REJECTED'" type="button" class="rounded-full border border-gray-300 px-2.5 py-1 text-[11px] font-semibold" :disabled="busy" @click="actBid(() => developerTenderApi.shortlist(tender.id, b.id, b.status !== 'SHORTLISTED'))">{{ b.status === 'SHORTLISTED' ? $t('tender.unshortlist') : $t('tender.shortlist') }}</button>
                      <button v-if="b.status !== 'REJECTED'" type="button" class="rounded-full bg-primary-600 px-2.5 py-1 text-[11px] font-bold text-white" :disabled="busy" :data-testid="`award-${b.id}`" @click="award(b)">{{ $t('tender.award') }}</button>
                      <button v-if="b.status !== 'REJECTED'" type="button" class="btn btn-danger btn-sm" :disabled="busy" @click="rejectBid(b)">{{ $t('orders.reject') }}</button>
                    </div>
                  </template>
                </DataTable>
              </div>
              <!-- A bid's details open in a pop-up: under the table they were out of sight. -->
              <PopUp v-if="expandedBid" size="xl" :title="`${expandedBid.bidder.name} · ${money(expandedBid.totalAmount, expandedBid.currency)}`" :close-label="$t('common.close')" testid="bid-details-popup" @close="expanded = null">
                <div class="text-sm">
                          <div class="grid gap-4 md:grid-cols-3">
                            <div><p class="text-xs font-semibold uppercase text-gray-500">{{ $t('tender.methodology') }}</p><p class="mt-1 whitespace-pre-line">{{ expandedBid.methodology || '—' }}</p></div>
                            <div><p class="text-xs font-semibold uppercase text-gray-500">{{ $t('tender.team') }}</p><p class="mt-1 whitespace-pre-line">{{ expandedBid.team || '—' }}</p></div>
                            <div><p class="text-xs font-semibold uppercase text-gray-500">{{ $t('tender.references') }}</p><p class="mt-1 whitespace-pre-line">{{ expandedBid.referencesText || '—' }}</p></div>
                          </div>
                          <div v-if="expandedBid.items.length" class="mt-3">
                            <DataTable tone="plain" :searchable="false" :columns="itemColumns" :rows="expandedBid.items">
                              <template #cell-quantity="{ row: i }">{{ i.quantity }} {{ i.unit || '' }}</template>
                              <template #cell-unitPrice="{ row: i }">{{ money(i.unitPrice, expandedBid.currency) }}</template>
                              <template #cell-lineTotal="{ row: i }">{{ money(i.lineTotal, expandedBid.currency) }}</template>
                            </DataTable>
                          </div>
                          <p v-if="expandedBid.versions.length" class="mt-2 text-xs text-gray-500">{{ $t('tender.previousVersions') }}: {{ expandedBid.versions.map((v) => `v${v.versionNo} ${money(v.totalAmount, expandedBid.currency)}`).join(' · ') }}</p>
                          <p v-if="expandedBid.evaluatorNotes" class="mt-2 text-xs"><strong>{{ $t('tender.evaluatorNotes') }}:</strong> {{ expandedBid.evaluatorNotes }}</p>
                </div>
              </PopUp>
            </template>
          </section>

          <!-- Invitations -->
          <section v-show="activeTab === 'invitations'" class="space-y-4" data-testid="invitations-panel">
            <div v-if="!readOnly" class="rounded-2xl border border-gray-200 bg-white p-4">
              <p class="text-sm font-semibold">{{ $t('tender.inviteMore') }}</p>
              <div class="mt-2 flex flex-wrap gap-2">
                <input v-model.trim="inviteQuery" type="search" class="min-w-[14rem] flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm" :placeholder="$t('tender.inviteSearch')" @keyup.enter="searchOrgs" />
                <button type="button" class="btn btn-outline" @click="searchOrgs">{{ $t('common.search') }}</button>
              </div>
              <ul v-if="invitable.length" class="mt-2 divide-y divide-gray-100 text-sm">
                <li v-for="o in invitable" :key="o.id" class="flex items-center justify-between py-1.5"><span>{{ o.name }} <span class="text-xs text-gray-500">· {{ o.type }}</span></span><button type="button" class="btn btn-primary btn-sm" :disabled="busy" @click="invite(o)">{{ $t('tender.invite') }}</button></li>
              </ul>
            </div>
            <DataTable tone="plain" :columns="invitationColumns" :rows="invitations" :empty-text="$t('tender.noInvitations')" min-width="640px">
              <template #cell-organizationName="{ row: i }">
                <p class="font-semibold">{{ i.organizationName }}</p>
                <p class="text-xs text-gray-500">{{ $t(`tender.orgType.${i.organizationType}`, i.organizationType) }} · {{ i.verificationLevel }}</p>
              </template>
              <template #cell-source="{ row: i }"><span class="text-xs">{{ $t(`tender.sourceLabel.${i.source}`) }}</span></template>
              <template #cell-viewedAt="{ row: i }"><span class="text-xs">{{ i.viewedAt ? new Date(i.viewedAt).toLocaleDateString() : '—' }}</span></template>
              <template #cell-bidStatus="{ row: i }">
                <span class="text-xs"><span v-if="i.declinedAt" class="text-red-600">{{ $t('tender.declined') }}</span><span v-else-if="i.bidSubmitted" class="font-semibold text-green-700">{{ $t('tender.bidSubmitted') }}</span><span v-else class="text-gray-500">{{ $t('tender.noBidYet') }}</span></span>
              </template>
            </DataTable>
          </section>

          <!-- Questions -->
          <section v-show="activeTab === 'questions'" class="space-y-3" data-testid="questions-panel">
            <div v-if="!tender.questions?.length" class="rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">{{ $t('tender.noQuestions') }}</div>
            <div v-for="q in tender.questions" :key="q.id" class="rounded-2xl border border-gray-200 bg-white p-4 text-sm">
              <p class="font-semibold">{{ q.question }}</p>
              <p class="text-xs text-gray-500">{{ q.organizationName }} · {{ new Date(q.askedAt).toLocaleString() }}</p>
              <p v-if="q.answer" class="mt-2 rounded-lg bg-primary-50 px-3 py-2">{{ q.answer }} <span class="text-xs text-gray-500">({{ q.published ? $t('tender.publishedAnswer') : $t('tender.privateAnswer') }})</span></p>
              <form v-else-if="!readOnly" class="mt-2 flex flex-col gap-2 sm:flex-row" @submit.prevent="answer(q)">
                <input v-model.trim="answers[q.id]" type="text" required class="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm" :placeholder="$t('tender.answerPlaceholder')" />
                <button type="submit" class="btn btn-primary" :disabled="busy">{{ $t('tender.answerPublish') }}</button>
              </form>
            </div>
          </section>
        </template>
      </div>
    </div>
  </WorkspaceLayout>
</template>

<script setup>
import { toInput, fromInput } from '@/shared/utils/deviceTime'
import { confirmDialog, promptDialog } from '@/shared/dialogs'
import PopUp from '@/shared/components/PopUp.vue'
import PopUpForm from '@/shared/components/PopUpForm.vue'
import DataTable from '@/shared/components/DataTable.vue'
import { tr } from '@/i18n/autoText'
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import api from '@/shared/api/client'
import { money } from '../api/market.api'
import { developerTenderApi, ORG_TYPES } from '../api/tender.api'
import TenderStatusBadge from '../components/TenderStatusBadge.vue'
import { pendingJoinRequest } from '@/features/workspace/pendingMembership'

const route = useRoute()
const { t, locale } = useI18n()
// Waiting for the company admin's approval: shown, nothing can be changed.
const readOnly = computed(() => !!pendingJoinRequest.value)
const tender = ref(null)
const bids = ref([])
const invitations = ref([])
const loading = ref(true)
const busy = ref(false)
const error = ref('')
const notice = ref('')
const activeTab = ref('bids')
const expanded = ref(null)
const scores = reactive({})
const scoreError = ref('')
const answers = reactive({})
const inviteQuery = ref('')
const orgResults = ref([])
// A company already invited is not offered again: it used to stay in the results with its button.
const invitable = computed(() => orgResults.value.filter((o) => !invitations.value.some((i) => i.organizationId === o.id)))
const expandedBid = computed(() => bids.value.find((b) => b.id === expanded.value))

// `value` is what a column is searched and sorted by when that is not the field itself.
const num = (v) => (v == null ? null : Number(v))
const bidColumns = computed(() =>
  [
    { key: 'bidder', label: t('tender.bidder'), value: (b) => b.bidder?.name },
    { key: 'totalAmount', label: t('tender.amount'), align: 'right', nowrap: true, value: (b) => num(b.totalAmount), searchable: false },
    { key: 'durationDays', label: t('tender.duration'), align: 'right', value: (b) => num(b.durationDays), searchable: false },
    { key: 'scorePrice', label: t('tender.scorePrice'), align: 'right', searchable: false },
    { key: 'scoreOther', label: t('tender.scoreOther'), align: 'right', weighted: true, sortable: false, searchable: false },
    { key: 'scoreTotal', label: t('tender.scoreTotal'), align: 'right', searchable: false },
    { key: 'status', label: t('quotes.statusLabel'), value: (b) => t(`tender.bidStatus.${b.status}`) },
    { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
  ].filter((c) => !c.weighted || tender.value?.evaluationMethod === 'WEIGHTED')
)
const itemColumns = computed(() => [
  { key: 'description', label: t('tender.item') },
  { key: 'quantity', label: t('orders.quantity'), align: 'right', value: (i) => num(i.quantity) },
  { key: 'unitPrice', label: t('orders.unitPrice'), align: 'right', value: (i) => num(i.unitPrice) },
  { key: 'lineTotal', label: t('orders.lineTotal'), align: 'right', value: (i) => num(i.lineTotal) }
])
const invitationColumns = computed(() => [
  { key: 'organizationName', label: t('tender.organization') },
  { key: 'source', label: t('tender.source'), value: (i) => t(`tender.sourceLabel.${i.source}`) },
  { key: 'viewedAt', label: t('tender.viewed'), searchable: false },
  { key: 'bidStatus', label: t('tender.bidStatusCol'), value: (i) => (i.declinedAt ? t('tender.declined') : i.bidSubmitted ? t('tender.bidSubmitted') : t('tender.noBidYet')) }
])

function localized(p) {
  return `${locale.value === 'am' ? '/am' : ''}${p}`
}
function bidCls(s) {
  return { SUBMITTED: 'bg-gray-100 text-gray-700', SHORTLISTED: 'bg-amber-100 text-amber-800', AWARDED: 'bg-primary-100 text-primary-800', REJECTED: 'bg-red-50 text-red-700' }[s] || ''
}
function syncScores() {
  for (const b of bids.value) if (!scores[b.id]) scores[b.id] = { experience: b.scoreExperience, duration: b.scoreDuration, quality: b.scoreQuality }
}
async function loadAll() {
  const id = String(route.params.id)
  tender.value = await developerTenderApi.one(id)
  ;[bids.value, invitations.value] = await Promise.all([developerTenderApi.bids(id), developerTenderApi.invitations(id)])
  syncScores()
}
async function act(fn) {
  busy.value = true
  error.value = ''
  try {
    tender.value = await fn()
    notice.value = t('tender.updated')
    await loadAll()
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    busy.value = false
  }
}
// Taking bids again after the deadline. Allowed while the bids are still sealed, or when none
// came in; once bids were opened and read the server refuses, and says so in the pop-up.
const canReopen = computed(() => !!tender.value && (tender.value.status === 'CLOSED' || (tender.value.status === 'UNDER_EVALUATION' && tender.value.bidCount === 0)))
const reopenAt = ref('')
const reopenError = ref('')
const reopening = ref(false)
const local = (d) => toInput(d)
const reopenMin = computed(() => local(new Date(Date.now() + 24 * 3600 * 1000)))
function startReopen() {
  reopenError.value = ''
  reopenAt.value = local(new Date(Date.now() + 14 * 24 * 3600 * 1000))
}
async function reopen(close) {
  reopening.value = true
  reopenError.value = ''
  try {
    tender.value = await developerTenderApi.reopen(tender.value.id, fromInput(reopenAt.value))
    // Reopening invites companies: read the invitations and bids again, or the list under
    // "Invitations" stays as it was before (empty) while the count above it says 4.
    await loadAll()
    notice.value = tr('The tender is open for bids again.')
    close()
  } catch (e) {
    reopenError.value = e?.response?.data?.message || tr('Could not reopen the tender.')
  } finally {
    reopening.value = false
  }
}

async function confirmThen(fn, msg) {
  if (await confirmDialog(msg)) act(fn)
}
async function cancel() {
  const reason = await promptDialog(t('tender.cancelReason'))
  if (reason === null) return
  act(() => developerTenderApi.cancel(tender.value.id, reason || undefined))
}
async function actBid(fn) {
  busy.value = true
  error.value = ''
  try {
    const u = await fn()
    const i = bids.value.findIndex((b) => b.id === u.id)
    if (i >= 0) bids.value[i] = u
    bids.value = await developerTenderApi.bids(tender.value.id)
    syncScores()
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    busy.value = false
  }
}
/** The three scores as the page shows them, read-only: experience / duration / quality. */
function scoreLine(b) {
  return [b.scoreExperience, b.scoreDuration, b.scoreQuality].map((v) => v ?? '—').join(' / ')
}
/** The score pop-up starts from the saved scores each time, not from an abandoned edit. */
function openScore(b) {
  scores[b.id] = { experience: b.scoreExperience, duration: b.scoreDuration, quality: b.scoreQuality }
  scoreError.value = ''
}
/** A failure stays in the score pop-up; it closes only once the scores are saved. */
async function submitScore(b, close) {
  const s = scores[b.id]
  busy.value = true
  scoreError.value = ''
  try {
    await developerTenderApi.score(tender.value.id, b.id, { experience: s.experience, duration: s.duration, quality: s.quality })
    close()
    bids.value = await developerTenderApi.bids(tender.value.id)
    syncScores()
  } catch (e) {
    scoreError.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    busy.value = false
  }
}
async function award(b) {
  const reason = await promptDialog(t('tender.awardReason', { name: b.bidder.name }))
  if (reason === null) return
  act(() => developerTenderApi.award(tender.value.id, b.id, reason || undefined))
}
async function rejectBid(b) {
  const reason = await promptDialog(t('tender.rejectReason'))
  if (reason === null) return
  actBid(() => developerTenderApi.rejectBid(tender.value.id, b.id, reason || undefined))
}
function answer(q) {
  act(() => developerTenderApi.answer(tender.value.id, q.id, answers[q.id], true))
}
async function searchOrgs() {
  try {
    // The marketplace list needs the company types and does not search by name, so the name is matched here.
    const types = tender.value.eligibleOrgTypes?.length ? tender.value.eligibleOrgTypes : ORG_TYPES
    const res = await api.get('/organizations/marketplace', { params: { type: types.join(',') } })
    const list = Array.isArray(res.data) ? res.data : res.data.content || []
    const q = inviteQuery.value.toLowerCase()
    orgResults.value = list
      .filter((o) => o.id !== tender.value.developer.id && (!q || (o.name || '').toLowerCase().includes(q)))
      .slice(0, 10)
  } catch {
    orgResults.value = []
  }
}
function invite(o) {
  act(() => developerTenderApi.invite(tender.value.id, [o.id]))
}
onMounted(async () => {
  try {
    await loadAll()
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    loading.value = false
  }
})
</script>
