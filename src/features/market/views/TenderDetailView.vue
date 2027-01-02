<template>
  <div class="min-h-screen bg-violet-50 pb-16 text-gray-900">
    <div class="mx-auto max-w-7xl px-3 py-6 sm:px-4 sm:py-8 lg:px-8">
      <div v-if="loading" class="h-96 animate-pulse rounded-2xl bg-white" />
      <div v-else-if="error" class="rounded-2xl border border-gray-200 bg-white p-10 text-center">
        <p class="font-semibold">{{ error }}</p>
        <router-link :to="localized('/marketplace/tenders')" class="mt-4 inline-block text-sm font-semibold text-primary-700 hover:underline">{{ $t('tender.backToBoard') }}</router-link>
      </div>

      <template v-else-if="tender">
        <Breadcrumbs :crumbs="crumbs" class="mb-4" />
        <div class="grid gap-6 lg:grid-cols-3">
          <div class="min-w-0 lg:col-span-2">
            <section class="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ tender.reference }}</p>
                  <h1 class="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">{{ tender.title }}</h1>
                  <p class="mt-1 flex flex-wrap items-center gap-1.5 text-sm text-gray-600">
                    <router-link :to="localized(companyPath(tender.developer))" class="font-semibold hover:underline">{{ tender.developer.name }}</router-link>
                    <VerifiedBadge :level="tender.developer.verificationLevel" size="sm" />
                    <span>· {{ categoryName }}</span><span v-if="tender.siteLocation">· {{ tender.siteLocation }}</span>
                  </p>
                </div>
                <TenderStatusBadge :status="tender.status" :deadline="tender.submissionDeadline" :bids="tender.bidCount ?? null" />
              </div>
              <p v-if="tender.eligibility?.invited" class="mt-3 inline-flex items-center gap-1 rounded-full bg-primary-50 px-3 py-1 text-xs font-bold text-primary-700"><span class="material-icons !text-[14px]" aria-hidden="true">mail</span>{{ $t('tender.invitedRibbon') }}</p>

              <!-- Timeline strip -->
              <ol class="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-5" data-testid="timeline">
                <li v-for="s in timeline" :key="s.key" class="rounded-xl border p-3 text-xs" :class="s.done ? 'border-primary-200 bg-primary-50' : 'border-gray-200'">
                  <p class="font-semibold">{{ s.label }}</p>
                  <p class="text-gray-600">{{ !s.date ? '—' : s.dayOnly ? day(s.date)?.toLocaleDateString() : new Date(s.date).toLocaleString() }}</p>
                </li>
              </ol>
            </section>
            <AccountSheet :open="accountOpen" :title="$t('accountSheet.title')" :subtitle="$t('accountSheet.subtitleTender')" @close="accountOpen = false" @authenticated="onAuthenticated" />
  </div>
          <aside class="min-w-0 space-y-4 lg:row-span-2 lg:sticky lg:top-24 lg:self-start">
            <div class="rounded-2xl border border-gray-200 bg-white p-5" data-testid="bid-box">
              <p class="text-xs text-gray-500">{{ $t('tender.deadline') }}</p>
              <p class="text-xl font-extrabold">{{ tender.submissionDeadline ? new Date(tender.submissionDeadline).toLocaleString() : '—' }}</p>
              <p v-if="days != null && days > 0 && tender.status === 'OPEN'" class="text-sm font-semibold" :class="days <= 3 ? 'text-amber-700' : 'text-gray-600'">{{ days < 1 ? $t('tender.closesHours', { n: Math.max(1, Math.round(days * 24)) }) : $t('tender.closesDays', { n: Math.ceil(days) }) }}</p>
              <p v-if="tender.openedAt" class="mt-1 text-xs text-gray-500">{{ $t('tender.bidCount', { n: tender.bidCount }) }}</p>
              <p v-if="tender.status === 'AWARDED'" class="mt-2 rounded-lg bg-primary-50 px-3 py-2 text-sm font-semibold text-primary-800">{{ $t('tender.awardedTo', { name: tender.awardedTo || '—' }) }}</p>

              <!-- Eligibility checklist -->
              <ul v-if="tender.eligibility" class="mt-4 space-y-1 text-sm" data-testid="eligibility">
                <li v-for="c in checklist" :key="c.key" class="flex items-center gap-2"><span class="material-icons !text-[18px]" :class="c.ok ? 'text-green-600' : 'text-gray-300'" aria-hidden="true">{{ c.ok ? 'check_circle' : 'radio_button_unchecked' }}</span>{{ c.label }}</li>
              </ul>

              <div class="mt-4 space-y-2">
                <router-link v-if="tender.eligibility?.canBid" :to="localized(`/workspace/bids/${tender.id}`)" class="w-full btn btn-primary" data-testid="submit-bid"><span class="material-icons" aria-hidden="true">gavel</span>{{ tender.myBid?.status === 'SUBMITTED' || tender.myBid?.status === 'SHORTLISTED' ? $t('tender.updateBid') : $t('tender.submitBid') }}</router-link>
                <router-link v-else-if="tender.myBid" :to="localized(`/workspace/bids/${tender.id}`)" class="w-full btn btn-secondary">{{ $t('tender.viewMyBid') }}</router-link>
                <template v-else>
                  <button type="button" class="block w-full cursor-not-allowed rounded-full bg-gray-200 px-5 py-2.5 text-center text-sm font-bold text-gray-500" disabled data-testid="submit-bid-disabled">{{ $t('tender.submitBid') }}</button>
                  <p class="text-xs text-gray-600" data-testid="bid-reason">{{ tender.eligibility?.reason || '' }}</p>
                  <button v-if="!tender.eligibility?.signedIn" type="button" class="w-full btn btn-secondary" data-testid="sign-in" @click="accountOpen = true"><span class="material-icons" aria-hidden="true">login</span>{{ $t('accountSheet.signInToBid') }}</button>
                </template>
                <button type="button" class="w-full btn btn-outline" data-testid="share" @click="share"><span class="material-icons" aria-hidden="true">ios_share</span>{{ $t('market.share') }}</button>
                <div class="flex justify-center"><ReportButton target-type="TENDER" :target-id="tender.reference || tender.id" :title="tender.title" /></div>
              </div>
            </div>
          </aside>
          <div class="min-w-0 space-y-5 lg:col-span-2">

            <section class="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
              <h2 class="text-lg font-bold">{{ $t('tender.scope') }}</h2>
              <div class="prose prose-sm mt-3 max-w-none whitespace-pre-line text-gray-700">{{ scope || $t('market.noDescription') }}</div>
              <dl class="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                <div><dt class="text-xs text-gray-500">{{ $t('tender.budget') }}</dt><dd class="font-semibold">{{ budget || $t('tender.budgetUndisclosed') }}</dd></div>
                <div><dt class="text-xs text-gray-500">{{ $t('tender.evaluation') }}</dt><dd class="font-semibold">{{ $t(`tender.method.${tender.evaluationMethod}`) }}<span v-if="tender.evaluationMethod === 'WEIGHTED'" class="font-normal text-gray-600"> ({{ $t('tender.weightsShort', { p: tender.weightPrice, e: tender.weightExperience, d: tender.weightDuration, q: tender.weightQuality }) }})</span></dd></div>
                <div><dt class="text-xs text-gray-500">{{ $t('tender.eligibleTypes') }}</dt><dd class="font-semibold">{{ tender.eligibleOrgTypes.map((x) => $t(`tender.orgType.${x}`)).join(', ') }}</dd></div>
                <div><dt class="text-xs text-gray-500">{{ $t('tender.minVerification') }}</dt><dd class="font-semibold">{{ $t(`tender.verification.${tender.minVerification}`) }}</dd></div>
                <div v-if="tender.requiredDocuments.length" class="sm:col-span-2"><dt class="text-xs text-gray-500">{{ $t('tender.requiredDocuments') }}</dt><dd class="font-semibold">{{ tender.requiredDocuments.join(', ') }}</dd></div>
              </dl>
            </section>

            <section v-if="tender.documents.length" class="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
              <h2 class="text-lg font-bold">{{ $t('tender.documents') }}</h2>
              <ul class="mt-3 divide-y divide-gray-100">
                <li v-for="d in tender.documents" :key="d.id" class="flex items-center justify-between gap-3 py-2 text-sm">
                  <span class="flex items-center gap-2"><span class="material-icons text-gray-400" aria-hidden="true">description</span>{{ d.caption || d.fileName }}</span>
                  <a :href="d.url" target="_blank" rel="noopener" class="font-semibold text-primary-700 hover:underline">{{ $t('tender.download') }}</a>
                </li>
              </ul>
            </section>

            <section class="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6" data-testid="qa">
              <h2 class="text-lg font-bold">{{ $t('tender.questions') }}</h2>
              <p class="mt-1 text-xs text-gray-500">{{ $t('tender.questionsNote') }}</p>
              <ul v-if="tender.questions?.length" class="mt-3 space-y-3">
                <li v-for="q in tender.questions" :key="q.id" class="rounded-xl border border-gray-200 p-3 text-sm">
                  <p class="font-semibold">{{ q.question }}</p>
                  <p class="text-xs text-gray-500">{{ new Date(q.askedAt).toLocaleDateString() }}<span v-if="q.mine"> · {{ $t('tender.yourQuestion') }}</span></p>
                  <p v-if="q.answer" class="mt-2 rounded-lg bg-primary-50 px-3 py-2">{{ q.answer }}</p>
                  <p v-else class="mt-2 text-xs italic text-gray-500">{{ $t('tender.awaitingAnswer') }}</p>
                </li>
              </ul>
              <p v-else class="mt-3 text-sm text-gray-500">{{ $t('tender.noQuestions') }}</p>
              <form v-if="tender.eligibility?.canBid && tender.status === 'OPEN'" class="mt-4 flex flex-col gap-2 sm:flex-row" @submit.prevent="ask">
                <input v-model.trim="question" type="text" required class="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm" :placeholder="$t('tender.askPlaceholder')" data-testid="question-input" />
                <button type="submit" class="btn btn-primary" :disabled="busy">{{ $t('tender.ask') }}</button>
              </form>
              <p v-if="askError" class="mt-2 text-sm font-medium text-red-700" role="alert" data-testid="question-error">{{ askError }}</p>
            </section>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup>
import ReportButton from '@/shared/components/ReportButton.vue'
import { companyPath } from '@/shared/publicPaths'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { VerifiedBadge } from '@/shared/components'
import Breadcrumbs from '@/shared/components/Breadcrumbs.vue'
import AccountSheet from '@/features/auth/components/AccountSheet.vue'
import { useDynamicSeo } from '@/shared/composables/useDynamicSeo'
import { getPublicSiteUrl } from '@/utils/seo'
import { tenderApi, bidApi, budgetLabel, daysUntil } from '../api/tender.api'
import TenderStatusBadge from '../components/TenderStatusBadge.vue'
import { day } from '@/shared/utils/deviceTime'

const route = useRoute()
const { t, locale } = useI18n()
const tender = ref(null)
const loading = ref(true)
const error = ref('')
const busy = ref(false)
const question = ref('')
/** A question that could not be sent: said beside the form, the tender stays on the page. */
const askError = ref('')

const categoryName = computed(() => (locale.value === 'am' && tender.value?.categoryNameAm) || tender.value?.categoryNameEn || '')
const scope = computed(() => (locale.value === 'am' && tender.value?.scopeAm) || tender.value?.scopeEn || '')
const budget = computed(() => (tender.value ? budgetLabel(tender.value) : null))
const days = computed(() => daysUntil(tender.value?.submissionDeadline))
const timeline = computed(() => {
  const x = tender.value
  if (!x) return []
  const now = Date.now()
  const past = (d) => d && new Date(d).getTime() <= now
  return [
    { key: 'published', label: t('tender.tl.published'), date: x.publishedAt, done: !!x.publishedAt },
    { key: 'questions', label: t('tender.tl.questionsClose'), date: x.questionsDeadline, done: past(x.questionsDeadline) },
    { key: 'submission', label: t('tender.tl.submission'), date: x.submissionDeadline, done: past(x.submissionDeadline) },
    { key: 'opening', label: t('tender.tl.opening'), date: x.openingAt, done: !!x.openedAt },
    { key: 'award', label: t('tender.tl.award'), date: x.awardedAt || x.expectedAwardAt, dayOnly: !x.awardedAt, done: !!x.awardedAt }
  ]
})
const checklist = computed(() => {
  const e = tender.value?.eligibility
  if (!e) return []
  return [
    { key: 'signedIn', ok: e.signedIn, label: t('tender.check.signedIn') },
    { key: 'org', ok: e.hasOrganization, label: t('tender.check.organization') },
    { key: 'type', ok: e.typeEligible || e.invited, label: t('tender.check.type') },
    { key: 'ver', ok: e.verificationEligible || e.invited, label: t('tender.check.verification') },
    { key: 'open', ok: tender.value.acceptingBids, label: t('tender.check.open') }
  ]
})
const crumbs = computed(() => [
  { name: t('nav.marketplace'), path: localized('/marketplace') },
  { name: t('tender.boardTitle'), path: localized('/marketplace/tenders') },
  { name: tender.value?.reference || '' }
])

useDynamicSeo(computed(() => ({
  title: tender.value ? `${tender.value.title} - ${tender.value.developer.name} | Ethio Build Connect` : 'Ethio Build Connect',
  description: tender.value ? `${t('tender.boardTitle')}: ${scope.value.slice(0, 160)}` : '',
  pagePath: route.path
})))

function localized(p) {
  return `${locale.value === 'am' ? '/am' : ''}${p}`
}
const accountOpen = ref(false)
async function onAuthenticated() {
  accountOpen.value = false
  await load()
}
async function load() {
  loading.value = true
  error.value = ''
  try {
    tender.value = await tenderApi.detail(String(route.params.reference))
  } catch (e) {
    error.value = e?.response?.status === 404 ? t('tender.notFound') : e?.response?.data?.message || t('market.loadError')
  } finally {
    loading.value = false
  }
}
async function ask() {
  if (busy.value) return
  busy.value = true
  askError.value = ''
  try {
    tender.value = await bidApi.ask(tender.value.id, question.value)
    question.value = ''
  } catch (e) {
    askError.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    busy.value = false
  }
}
async function share() {
  const url = `${getPublicSiteUrl()}${route.fullPath}`
  try {
    if (navigator.share) await navigator.share({ title: tender.value.title, url })
    else await navigator.clipboard.writeText(url)
  } catch {
    /* dismissed */
  }
}
watch(() => route.params.reference, load)
onMounted(load)
</script>
