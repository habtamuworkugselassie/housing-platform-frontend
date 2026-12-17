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
              <TenderStatusBadge :status="tender.status" :deadline="tender.submissionDeadline" />
            </div>
            <div class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div class="rounded-xl bg-gray-50 p-3"><p class="text-xs text-gray-500">{{ $t('tender.deadline') }}</p><p class="font-semibold">{{ tender.submissionDeadline ? new Date(tender.submissionDeadline).toLocaleString() : '—' }}</p></div>
              <div class="rounded-xl bg-gray-50 p-3"><p class="text-xs text-gray-500">{{ $t('tender.tl.opening') }}</p><p class="font-semibold">{{ tender.openingAt ? new Date(tender.openingAt).toLocaleString() : '—' }}</p></div>
              <div class="rounded-xl bg-gray-50 p-3"><p class="text-xs text-gray-500">{{ $t('tender.invitedCount') }}</p><p class="font-semibold">{{ tender.invitationCount }}</p></div>
              <div class="rounded-xl bg-gray-50 p-3"><p class="text-xs text-gray-500">{{ $t('tender.bids') }}</p><p class="font-semibold">{{ tender.bidCount }}</p></div>
            </div>
            <div class="mt-4 flex flex-wrap gap-2">
              <router-link v-if="tender.status === 'DRAFT' || tender.status === 'OPEN'" :to="localized(`/workspace/my-tenders/${tender.id}/edit`)" class="btn btn-outline btn-sm">{{ $t('common.edit') }}</router-link>
              <button v-if="tender.status === 'DRAFT'" type="button" class="btn btn-primary btn-sm" :disabled="busy" data-testid="publish" @click="act(() => developerTenderApi.publish(tender.id))">{{ $t('tender.publish') }}</button>
              <button v-if="tender.status === 'OPEN'" type="button" class="btn btn-outline btn-sm" :disabled="busy" @click="confirmThen(() => developerTenderApi.close(tender.id), $t('tender.confirmClose'))">{{ $t('tender.closeNow') }}</button>
              <button v-if="tender.status !== 'AWARDED' && tender.status !== 'CANCELLED'" type="button" class="btn btn-danger btn-sm" :disabled="busy" @click="cancel">{{ $t('tender.cancelTender') }}</button>
              <router-link v-if="tender.status !== 'DRAFT'" :to="localized(`/workspace/tenders/${tender.reference}`)" class="btn btn-outline btn-sm">{{ $t('tender.viewPublic') }}</router-link>
            </div>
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
              <ul v-else class="space-y-3 md:hidden">
                <li v-for="b in bids" :key="b.id" class="rounded-2xl border border-gray-200 bg-white p-4" :class="{ 'border-primary-300 bg-primary-50': b.status === 'AWARDED' }">
                  <div class="flex items-start justify-between gap-2">
                    <div><p class="font-semibold">{{ b.bidder.name }}</p><p class="text-xs text-gray-500">v{{ b.versionNo }} · {{ b.submittedAt ? new Date(b.submittedAt).toLocaleDateString() : '' }}</p></div>
                    <span class="rounded-full px-2 py-0.5 text-[11px] font-bold" :class="bidCls(b.status)">{{ $t(`tender.bidStatus.${b.status}`) }}</span>
                  </div>
                  <dl class="mt-2 grid grid-cols-3 gap-2 text-xs">
                    <div><dt class="text-gray-500">{{ $t('tender.amount') }}</dt><dd class="font-extrabold text-primary-800">{{ money(b.totalAmount, b.currency) }}</dd></div>
                    <div><dt class="text-gray-500">{{ $t('tender.duration') }}</dt><dd class="font-semibold">{{ b.durationDays != null ? $t('market.leadDays', { n: b.durationDays }) : '—' }}</dd></div>
                    <div><dt class="text-gray-500">{{ $t('tender.scoreTotal') }}</dt><dd class="font-semibold">{{ b.scoreTotal ?? '—' }}</dd></div>
                  </dl>
                  <!-- Scores are read here; the inputs open in a pop-up (docs/BOUNDARIES.md, rule 4). -->
                  <div v-if="tender.evaluationMethod === 'WEIGHTED'" class="mt-2 flex flex-wrap items-center gap-2 text-xs">
                    <span class="text-gray-500">{{ $t('tender.scoreOther') }}</span>
                    <span class="font-semibold" :data-testid="`scores-card-${b.id}`">{{ scoreLine(b) }}</span>
                    <PopUpForm :label="$t('tender.score')" :title="`${$t('tender.score')} · ${b.bidder.name}`" :testid="`score-card-${b.id}`" button-class="rounded-full bg-gray-800 px-3 py-1 text-[11px] font-bold text-white" size="sm" :disabled="busy" :closeable="!busy" @open="openScore(b)">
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
                  <div v-if="tender.status !== 'AWARDED' && tender.status !== 'CANCELLED' && b.status !== 'REJECTED'" class="mt-3 flex flex-wrap gap-2">
                    <button type="button" class="btn btn-primary btn-sm" :disabled="busy" @click="award(b)">{{ $t('tender.award') }}</button>
                    <button type="button" class="btn btn-outline btn-sm" :disabled="busy" @click="actBid(() => developerTenderApi.shortlist(tender.id, b.id, b.status !== 'SHORTLISTED'))">{{ b.status === 'SHORTLISTED' ? $t('tender.unshortlist') : $t('tender.shortlist') }}</button>
                    <button type="button" class="btn btn-danger btn-sm" :disabled="busy" @click="rejectBid(b)">{{ $t('orders.reject') }}</button>
                  </div>
                  <button type="button" class="mt-2 text-xs font-semibold text-primary-700 hover:underline" data-testid="bid-details" @click="expanded = b.id">{{ $t('tender.showDetails') }}</button>
                </li>
              </ul>
              <div v-if="bids.length" class="hidden overflow-x-auto rounded-2xl border border-gray-200 bg-white md:block">
                <table class="w-full min-w-[860px] text-sm" data-testid="bids-table">
                  <thead class="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                    <tr><th class="p-3 text-left">{{ $t('tender.bidder') }}</th><th class="p-3 text-right">{{ $t('tender.amount') }}</th><th class="p-3 text-right">{{ $t('tender.duration') }}</th><th class="p-3 text-right">{{ $t('tender.scorePrice') }}</th><th v-if="tender.evaluationMethod === 'WEIGHTED'" class="p-3 text-right">{{ $t('tender.scoreOther') }}</th><th class="p-3 text-right">{{ $t('tender.scoreTotal') }}</th><th class="p-3 text-left">{{ $t('quotes.statusLabel') }}</th><th class="p-3"></th></tr>
                  </thead>
                  <tbody>
                    <tr v-for="b in bids" :key="b.id" class="border-t border-gray-100 align-top" :class="{ 'bg-primary-50': b.status === 'AWARDED' }" :data-testid="`bid-${b.id}`">
                      <td class="p-3"><p class="font-semibold">{{ b.bidder.name }}</p><p class="text-xs text-gray-500">v{{ b.versionNo }} · {{ b.submittedAt ? new Date(b.submittedAt).toLocaleDateString() : '' }}</p><button type="button" class="mt-1 text-xs font-semibold text-primary-700 hover:underline" data-testid="bid-details" @click="expanded = b.id">{{ $t('tender.showDetails') }}</button></td>
                      <td class="p-3 text-right font-extrabold text-primary-800">{{ money(b.totalAmount, b.currency) }}<p class="text-[11px] font-normal text-gray-500">{{ b.vatInclusive ? $t('market.vatIncl') : $t('market.vatExcl') }}</p></td>
                      <td class="p-3 text-right">{{ b.durationDays != null ? $t('market.leadDays', { n: b.durationDays }) : '—' }}</td>
                      <td class="p-3 text-right">{{ b.scorePrice ?? '—' }}</td>
                      <td v-if="tender.evaluationMethod === 'WEIGHTED'" class="p-3 text-right">
                        <div class="flex items-center justify-end gap-2">
                          <span :data-testid="`scores-${b.id}`">{{ scoreLine(b) }}</span>
                          <PopUpForm :label="$t('tender.score')" :title="`${$t('tender.score')} · ${b.bidder.name}`" :testid="`score-${b.id}`" button-class="rounded-full bg-gray-800 px-2 py-0.5 text-[11px] font-bold text-white" size="sm" :disabled="busy" :closeable="!busy" @open="openScore(b)">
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
                      </td>
                      <td class="p-3 text-right font-bold">{{ b.scoreTotal ?? '—' }}</td>
                      <td class="p-3"><span class="rounded-full px-2 py-0.5 text-[11px] font-bold" :class="bidCls(b.status)">{{ $t(`tender.bidStatus.${b.status}`) }}</span></td>
                      <td class="p-3 text-right">
                        <div v-if="tender.status !== 'AWARDED' && tender.status !== 'CANCELLED'" class="flex justify-end gap-1">
                          <button v-if="b.status !== 'REJECTED'" type="button" class="rounded-full border border-gray-300 px-2.5 py-1 text-[11px] font-semibold" :disabled="busy" @click="actBid(() => developerTenderApi.shortlist(tender.id, b.id, b.status !== 'SHORTLISTED'))">{{ b.status === 'SHORTLISTED' ? $t('tender.unshortlist') : $t('tender.shortlist') }}</button>
                          <button v-if="b.status !== 'REJECTED'" type="button" class="rounded-full bg-primary-600 px-2.5 py-1 text-[11px] font-bold text-white" :disabled="busy" :data-testid="`award-${b.id}`" @click="award(b)">{{ $t('tender.award') }}</button>
                          <button v-if="b.status !== 'REJECTED'" type="button" class="btn btn-danger btn-sm" :disabled="busy" @click="rejectBid(b)">{{ $t('orders.reject') }}</button>
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <!-- A bid's details open in a pop-up: under the table they were out of sight. -->
              <PopUp v-if="expandedBid" size="xl" :title="`${expandedBid.bidder.name} · ${money(expandedBid.totalAmount, expandedBid.currency)}`" :close-label="$t('common.close')" testid="bid-details-popup" @close="expanded = null">
                <div class="text-sm">
                          <div class="grid gap-4 md:grid-cols-3">
                            <div><p class="text-xs font-semibold uppercase text-gray-500">{{ $t('tender.methodology') }}</p><p class="mt-1 whitespace-pre-line">{{ expandedBid.methodology || '—' }}</p></div>
                            <div><p class="text-xs font-semibold uppercase text-gray-500">{{ $t('tender.team') }}</p><p class="mt-1 whitespace-pre-line">{{ expandedBid.team || '—' }}</p></div>
                            <div><p class="text-xs font-semibold uppercase text-gray-500">{{ $t('tender.references') }}</p><p class="mt-1 whitespace-pre-line">{{ expandedBid.referencesText || '—' }}</p></div>
                          </div>
                          <table v-if="expandedBid.items.length" class="mt-3 w-full text-xs"><thead class="text-gray-500"><tr><th class="py-1 text-left">{{ $t('tender.item') }}</th><th class="py-1 text-right">{{ $t('orders.quantity') }}</th><th class="py-1 text-right">{{ $t('orders.unitPrice') }}</th><th class="py-1 text-right">{{ $t('orders.lineTotal') }}</th></tr></thead>
                            <tbody><tr v-for="i in expandedBid.items" :key="i.id" class="border-t border-gray-200"><td class="py-1">{{ i.description }}</td><td class="py-1 text-right">{{ i.quantity }} {{ i.unit || '' }}</td><td class="py-1 text-right">{{ money(i.unitPrice, expandedBid.currency) }}</td><td class="py-1 text-right">{{ money(i.lineTotal, expandedBid.currency) }}</td></tr></tbody></table>
                          <p v-if="expandedBid.versions.length" class="mt-2 text-xs text-gray-500">{{ $t('tender.previousVersions') }}: {{ expandedBid.versions.map((v) => `v${v.versionNo} ${money(v.totalAmount, expandedBid.currency)}`).join(' · ') }}</p>
                          <p v-if="expandedBid.evaluatorNotes" class="mt-2 text-xs"><strong>{{ $t('tender.evaluatorNotes') }}:</strong> {{ expandedBid.evaluatorNotes }}</p>
                </div>
              </PopUp>
            </template>
          </section>

          <!-- Invitations -->
          <section v-show="activeTab === 'invitations'" class="space-y-4" data-testid="invitations-panel">
            <div class="rounded-2xl border border-gray-200 bg-white p-4">
              <p class="text-sm font-semibold">{{ $t('tender.inviteMore') }}</p>
              <div class="mt-2 flex flex-wrap gap-2">
                <input v-model.trim="inviteQuery" type="search" class="min-w-[14rem] flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm" :placeholder="$t('tender.inviteSearch')" @keyup.enter="searchOrgs" />
                <button type="button" class="btn btn-outline" @click="searchOrgs">{{ $t('common.search') }}</button>
              </div>
              <ul v-if="orgResults.length" class="mt-2 divide-y divide-gray-100 text-sm">
                <li v-for="o in orgResults" :key="o.id" class="flex items-center justify-between py-1.5"><span>{{ o.name }} <span class="text-xs text-gray-500">· {{ o.type }}</span></span><button type="button" class="btn btn-primary btn-sm" :disabled="busy" @click="invite(o)">{{ $t('tender.invite') }}</button></li>
              </ul>
            </div>
            <div class="overflow-x-auto rounded-2xl border border-gray-200 bg-white">
              <table class="w-full min-w-[640px] text-sm">
                <thead class="bg-gray-50 text-xs uppercase tracking-wide text-gray-500"><tr><th class="p-3 text-left">{{ $t('tender.organization') }}</th><th class="p-3 text-left">{{ $t('tender.source') }}</th><th class="p-3 text-left">{{ $t('tender.viewed') }}</th><th class="p-3 text-left">{{ $t('tender.bidStatusCol') }}</th></tr></thead>
                <tbody>
                  <tr v-for="i in invitations" :key="i.id" class="border-t border-gray-100">
                    <td class="p-3"><p class="font-semibold">{{ i.organizationName }}</p><p class="text-xs text-gray-500">{{ $t(`tender.orgType.${i.organizationType}`, i.organizationType) }} · {{ i.verificationLevel }}</p></td>
                    <td class="p-3 text-xs">{{ $t(`tender.sourceLabel.${i.source}`) }}</td>
                    <td class="p-3 text-xs">{{ i.viewedAt ? new Date(i.viewedAt).toLocaleDateString() : '—' }}</td>
                    <td class="p-3 text-xs"><span v-if="i.declinedAt" class="text-red-600">{{ $t('tender.declined') }}</span><span v-else-if="i.bidSubmitted" class="font-semibold text-green-700">{{ $t('tender.bidSubmitted') }}</span><span v-else class="text-gray-500">{{ $t('tender.noBidYet') }}</span></td>
                  </tr>
                  <tr v-if="!invitations.length"><td colspan="4" class="p-6 text-center text-sm text-gray-500">{{ $t('tender.noInvitations') }}</td></tr>
                </tbody>
              </table>
            </div>
          </section>

          <!-- Questions -->
          <section v-show="activeTab === 'questions'" class="space-y-3" data-testid="questions-panel">
            <div v-if="!tender.questions?.length" class="rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">{{ $t('tender.noQuestions') }}</div>
            <div v-for="q in tender.questions" :key="q.id" class="rounded-2xl border border-gray-200 bg-white p-4 text-sm">
              <p class="font-semibold">{{ q.question }}</p>
              <p class="text-xs text-gray-500">{{ q.organizationName }} · {{ new Date(q.askedAt).toLocaleString() }}</p>
              <p v-if="q.answer" class="mt-2 rounded-lg bg-primary-50 px-3 py-2">{{ q.answer }} <span class="text-xs text-gray-500">({{ q.published ? $t('tender.publishedAnswer') : $t('tender.privateAnswer') }})</span></p>
              <form v-else class="mt-2 flex flex-col gap-2 sm:flex-row" @submit.prevent="answer(q)">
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
import { confirmDialog, promptDialog } from '@/shared/dialogs'
import PopUp from '@/shared/components/PopUp.vue'
import PopUpForm from '@/shared/components/PopUpForm.vue'
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import api from '@/shared/api/client'
import { money } from '../api/market.api'
import { developerTenderApi, ORG_TYPES } from '../api/tender.api'
import TenderStatusBadge from '../components/TenderStatusBadge.vue'

const route = useRoute()
const { t, locale } = useI18n()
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
const expandedBid = computed(() => bids.value.find((b) => b.id === expanded.value))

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
