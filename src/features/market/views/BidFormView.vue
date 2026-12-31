<template>
  <component :is="modal ? 'div' : WorkspaceLayout" v-bind="modal ? {} : { active: 'bids' }">
    <div class="rounded-2xl bg-violet-50 px-4 text-gray-900 sm:px-6" :class="modal ? 'py-6' : 'min-h-screen py-8'">
      <div class="mx-auto max-w-5xl space-y-5">
        <router-link v-if="!modal" :to="localized('/workspace/bids')" class="inline-flex items-center gap-1 text-sm font-medium text-gray-600 hover:text-primary-700">← {{ $t('bids.console') }}</router-link>
        <div v-if="loading" class="h-64 animate-pulse rounded-2xl bg-white" />
        <p v-else-if="error && !tender" class="rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{{ error }}</p>

        <template v-else-if="tender">
          <section class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ tender.reference }}</p>
                <h1 class="mt-1 text-2xl font-extrabold tracking-tight">{{ tender.title }}</h1>
                <p class="text-sm text-gray-600">{{ tender.developer.name }} · <router-link :to="localized(`/workspace/tenders/${tender.reference}`)" class="font-semibold text-primary-700 hover:underline">{{ $t('bids.readTender') }}</router-link></p>
              </div>
              <div class="text-right">
                <TenderStatusBadge :status="tender.status" :deadline="tender.submissionDeadline" :bids="tender.bidCount ?? null" />
                <p class="mt-1 text-xs text-gray-500">{{ $t('tender.deadline') }}: {{ tender.submissionDeadline ? new Date(tender.submissionDeadline).toLocaleString() : '—' }}</p>
              </div>
            </div>
            <div v-if="bid" class="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-gray-50 p-3 text-sm" data-testid="bid-state">
              <span class="rounded-full px-2.5 py-0.5 text-[11px] font-bold" :class="bidCls(bid.status)">{{ $t(`tender.bidStatus.${bid.status}`) }}</span>
              <span v-if="bid.submittedAt">{{ $t('bids.submittedOn', { date: new Date(bid.submittedAt).toLocaleString(), v: bid.versionNo }) }}</span>
              <span v-if="bid.status === 'AWARDED'" class="font-semibold text-primary-800">{{ $t('bids.youWon') }}</span>
              <button v-if="canWithdraw && !readOnly" type="button" class="ms-auto text-xs font-semibold text-red-600 hover:underline" :disabled="busy" data-testid="withdraw" @click="withdraw">{{ $t('bids.withdraw') }}</button>
            </div>
            <p v-if="notice" class="mt-3 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800" role="status" data-testid="notice">{{ notice }}</p>
            <p v-if="error" class="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert" data-testid="error">{{ error }}</p>
          </section>

          <form v-if="editable" class="space-y-5" data-testid="bid-form" @submit.prevent="submit">
            <!-- step nav -->
            <ol class="flex flex-wrap gap-2 text-xs font-semibold" data-testid="steps">
              <li v-for="(s, i) in steps" :key="s"><button type="button" class="rounded-full px-3 py-1.5" :class="step === i ? 'bg-primary-600 text-white' : 'border border-gray-300 bg-white text-gray-700'" @click="step = i">{{ i + 1 }}. {{ $t(`bids.step.${s}`) }}</button></li>
            </ol>

            <section v-show="step === 0" class="rounded-2xl border border-gray-200 bg-white p-5">
              <h2 class="font-bold">{{ $t('bids.step.price') }}</h2>
              <div class="mt-3 grid gap-3 sm:grid-cols-3">
                <label class="block text-sm"><span class="font-semibold text-gray-700">{{ $t('tender.amount') }} ({{ tender.currency }})</span><input v-model.number="form.totalAmount" type="number" min="1" step="any" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" data-testid="amount" /></label>
                <label class="block text-sm"><span class="font-semibold text-gray-700">{{ $t('tender.duration') }} ({{ $t('bids.days') }})</span><input v-model.number="form.durationDays" type="number" min="1" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" data-testid="duration" /></label>
                <label class="block text-sm"><span class="font-semibold text-gray-700">{{ $t('bids.validity') }} ({{ $t('bids.days') }})</span><input v-model.number="form.validityDays" type="number" min="1" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" /></label>
                <label class="block text-sm"><span class="font-semibold text-gray-700">{{ $t('bids.startFrom') }}</span><input v-model="form.startAvailableFrom" type="date" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" /></label>
                <label class="flex items-center gap-2 text-sm sm:pt-6"><input v-model="form.vatInclusive" type="checkbox" /> {{ $t('seller.vatInclusive') }}</label>
              </div>
            </section>

            <section v-show="step === 1" class="rounded-2xl border border-gray-200 bg-white p-5">
              <h2 class="font-bold">{{ $t('bids.step.breakdown') }}</h2>
              <p class="mt-1 text-xs text-gray-500">{{ $t('bids.breakdownHint') }}</p>
              <table class="mt-3 w-full text-sm">
                <thead class="text-xs uppercase text-gray-500"><tr><th class="py-1 text-left">{{ $t('tender.item') }}</th><th class="py-1 text-left">{{ $t('market.unit') }}</th><th class="py-1 text-right">{{ $t('orders.quantity') }}</th><th class="py-1 text-right">{{ $t('orders.unitPrice') }}</th><th class="py-1 text-right">{{ $t('orders.lineTotal') }}</th><th></th></tr></thead>
                <tbody>
                  <tr v-for="(it, i) in form.items" :key="i" class="border-t border-gray-100">
                    <td class="py-1 pe-1"><input v-model.trim="it.description" type="text" class="w-full rounded border border-gray-300 px-2 py-1" /></td>
                    <td class="py-1 pe-1"><input v-model.trim="it.unit" type="text" class="w-20 rounded border border-gray-300 px-2 py-1" /></td>
                    <td class="py-1 pe-1 text-right"><input v-model.number="it.quantity" type="number" step="any" class="w-24 rounded border border-gray-300 px-2 py-1 text-right" /></td>
                    <td class="py-1 pe-1 text-right"><input v-model.number="it.unitPrice" type="number" step="any" class="w-28 rounded border border-gray-300 px-2 py-1 text-right" /></td>
                    <td class="py-1 text-right font-semibold">{{ money((it.quantity || 0) * (it.unitPrice || 0), tender.currency) }}</td>
                    <td class="py-1 text-right"><button type="button" class="text-xs text-gray-500 hover:text-red-600" :aria-label="$t('common.remove')" @click="form.items.splice(i, 1)">✕</button></td>
                  </tr>
                </tbody>
              </table>
              <div class="mt-2 flex items-center justify-between">
                <button type="button" class="btn btn-outline btn-sm" @click="form.items.push({ description: '', unit: '', quantity: null, unitPrice: null })">{{ $t('bids.addLine') }}</button>
                <p class="text-sm">{{ $t('bids.itemsTotal') }}: <strong>{{ money(itemsTotal, tender.currency) }}</strong> <button v-if="itemsTotal && itemsTotal !== form.totalAmount" type="button" class="ms-2 text-xs font-semibold text-primary-700 hover:underline" @click="form.totalAmount = itemsTotal">{{ $t('bids.useAsTotal') }}</button></p>
              </div>
            </section>

            <section v-show="step === 2" class="rounded-2xl border border-gray-200 bg-white p-5">
              <h2 class="font-bold">{{ $t('bids.step.approach') }}</h2>
              <div class="mt-3 grid gap-3">
                <label class="block text-sm"><span class="font-semibold text-gray-700">{{ $t('tender.methodology') }}</span><textarea v-model="form.methodology" rows="5" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" /></label>
                <label class="block text-sm"><span class="font-semibold text-gray-700">{{ $t('tender.team') }}</span><textarea v-model="form.team" rows="3" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" /></label>
                <label class="block text-sm"><span class="font-semibold text-gray-700">{{ $t('tender.references') }}</span><textarea v-model="form.referencesText" rows="3" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" /></label>
              </div>
            </section>

            <section v-show="step === 3" class="rounded-2xl border border-gray-200 bg-white p-5" data-testid="review">
              <h2 class="font-bold">{{ $t('bids.step.review') }}</h2>
              <dl class="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                <div><dt class="text-xs text-gray-500">{{ $t('tender.amount') }}</dt><dd class="text-xl font-extrabold text-primary-800">{{ money(form.totalAmount, tender.currency) }}</dd></div>
                <div><dt class="text-xs text-gray-500">{{ $t('tender.duration') }}</dt><dd class="font-semibold">{{ form.durationDays ? $t('market.leadDays', { n: form.durationDays }) : '—' }}</dd></div>
                <div><dt class="text-xs text-gray-500">{{ $t('bids.validity') }}</dt><dd class="font-semibold">{{ form.validityDays ? $t('market.leadDays', { n: form.validityDays }) : '—' }}</dd></div>
                <div><dt class="text-xs text-gray-500">{{ $t('tender.item') }}</dt><dd class="font-semibold">{{ form.items.filter((i) => i.description).length }}</dd></div>
              </dl>
              <ul v-if="tender.requiredDocuments.length" class="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-800"><li class="font-semibold">{{ $t('tender.requiredDocuments') }}:</li><li v-for="d in tender.requiredDocuments" :key="d">· {{ d }}</li><li class="mt-1">{{ $t('bids.documentsNote') }}</li></ul>
              <p class="mt-3 text-xs text-gray-500">{{ $t('bids.sealedNote') }}</p>
            </section>

            <div class="flex flex-wrap items-center justify-between gap-2">
              <p class="text-xs text-gray-500" data-testid="autosave">{{ saved ? $t('bids.savedAt', { time: saved }) : $t('bids.notSaved') }}</p>
              <div class="flex gap-2">
                <button type="button" class="btn btn-outline disabled:opacity-50" :disabled="readOnly || busy" data-testid="save-draft" @click="saveDraft">{{ $t('bids.saveDraft') }}</button>
                <button v-if="step < steps.length - 1" type="button" class="rounded-full bg-gray-800 px-4 py-2 text-sm font-bold text-white" @click="step++">{{ $t('common.next') }}</button>
                <button v-else type="submit" class="btn btn-primary" :disabled="readOnly || busy" data-testid="submit-bid">{{ bid?.submittedAt ? $t('bids.resubmit') : $t('bids.submit') }}</button>
              </div>
            </div>
          </form>

          <section v-else-if="bid" class="rounded-2xl border border-gray-200 bg-white p-5 text-sm">
            <p class="font-semibold">{{ $t('bids.readOnly') }}</p>
            <dl class="mt-3 grid gap-2 sm:grid-cols-3">
              <div><dt class="text-xs text-gray-500">{{ $t('tender.amount') }}</dt><dd class="text-xl font-extrabold text-primary-800">{{ money(bid.totalAmount, bid.currency) }}</dd></div>
              <div><dt class="text-xs text-gray-500">{{ $t('tender.duration') }}</dt><dd class="font-semibold">{{ bid.durationDays ? $t('market.leadDays', { n: bid.durationDays }) : '—' }}</dd></div>
              <div v-if="bid.scoreTotal != null"><dt class="text-xs text-gray-500">{{ $t('tender.scoreTotal') }}</dt><dd class="font-semibold">{{ bid.scoreTotal }}</dd></div>
            </dl>
          </section>
          <p v-else class="rounded-2xl bg-white p-6 text-sm text-gray-600">{{ tender.eligibility?.reason }}</p>
        </template>
      </div>
    </div>
  </component>
</template>

<script setup>
import { confirmDialog } from '@/shared/dialogs'
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { money } from '../api/market.api'
import { tenderApi, bidApi } from '../api/tender.api'
import TenderStatusBadge from '../components/TenderStatusBadge.vue'
import { pendingJoinRequest } from '@/features/workspace/pendingMembership'

// Waiting for the company admin's approval: shown, nothing can be changed.
const readOnly = computed(() => !!pendingJoinRequest.value)
/** Shown as a pop-up over the list: no page chrome of its own. */
defineProps({ modal: Boolean })
defineEmits(['close'])
const route = useRoute()
const { t, locale } = useI18n()
const tender = ref(null)
const bid = ref(null)
const loading = ref(true)
const busy = ref(false)
const error = ref('')
const notice = ref('')
const saved = ref('')
const step = ref(0)
const steps = ['price', 'breakdown', 'approach', 'review']
const form = reactive({ totalAmount: null, durationDays: null, validityDays: 90, startAvailableFrom: '', vatInclusive: true, methodology: '', team: '', referencesText: '', items: [] })

const itemsTotal = computed(() => form.items.reduce((a, i) => a + (i.quantity || 0) * (i.unitPrice || 0), 0))
const editable = computed(() => !!tender.value && tender.value.eligibility?.canBid && (!bid.value || ['DRAFT', 'SUBMITTED', 'SHORTLISTED', 'WITHDRAWN'].includes(bid.value.status)))
const canWithdraw = computed(() => bid.value && ['SUBMITTED', 'SHORTLISTED'].includes(bid.value.status) && !tender.value?.openedAt)

function localized(p) {
  return `${locale.value === 'am' ? '/am' : ''}${p}`
}
function bidCls(s) {
  return { DRAFT: 'bg-gray-100 text-gray-600', SUBMITTED: 'bg-green-100 text-green-800', SHORTLISTED: 'bg-amber-100 text-amber-800', AWARDED: 'bg-primary-100 text-primary-800', REJECTED: 'bg-red-50 text-red-700', WITHDRAWN: 'bg-gray-200 text-gray-700' }[s] || ''
}
function fill(b) {
  bid.value = b
  if (!b || !b.unsealed) return
  Object.assign(form, { totalAmount: b.totalAmount, durationDays: b.durationDays, validityDays: b.validityDays ?? 90, startAvailableFrom: b.startAvailableFrom || '', vatInclusive: b.vatInclusive, methodology: b.methodology || '', team: b.team || '', referencesText: b.referencesText || '', items: b.items.map((i) => ({ description: i.description, unit: i.unit || '', quantity: i.quantity, unitPrice: i.unitPrice })) })
}
function body() {
  return { totalAmount: form.totalAmount || null, durationDays: form.durationDays || null, validityDays: form.validityDays || null, startAvailableFrom: form.startAvailableFrom || null, vatInclusive: form.vatInclusive, methodology: form.methodology || undefined, team: form.team || undefined, referencesText: form.referencesText || undefined, items: form.items.filter((i) => i.description) }
}
async function saveDraft() {
  busy.value = true
  error.value = ''
  try {
    fill(await bidApi.saveDraft(tender.value.id, body()))
    saved.value = new Date().toLocaleTimeString()
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    busy.value = false
  }
}
async function submit() {
  if (!await confirmDialog(t('bids.confirmSubmit'))) return
  busy.value = true
  error.value = ''
  try {
    fill(await bidApi.submit(tender.value.id, body()))
    notice.value = t('bids.submitted', { v: bid.value.versionNo })
    saved.value = new Date().toLocaleTimeString()
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    busy.value = false
  }
}
async function withdraw() {
  if (!await confirmDialog(t('bids.confirmWithdraw'))) return
  busy.value = true
  try {
    fill(await bidApi.withdraw(tender.value.id))
    notice.value = t('bids.withdrawn')
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    busy.value = false
  }
}
onMounted(async () => {
  try {
    const id = String(route.params.tenderId)
    // Invited tenders are reachable by id through the bidder console; resolve the reference first.
    const list = await bidApi.invitations()
    let found = list.find((x) => x.id === id)
    tender.value = found ? await tenderApi.detail(found.reference) : await tenderApi.detail(id).catch(() => null)
    if (!tender.value) throw new Error(t('tender.notFound'))
    if (tender.value.myBid) fill(tender.value.myBid)
    else if (tender.value.eligibility?.canBid) fill(await bidApi.draft(tender.value.id))
  } catch (e) {
    error.value = e?.response?.data?.message || e?.message || t('market.loadError')
  } finally {
    loading.value = false
  }
})
</script>
