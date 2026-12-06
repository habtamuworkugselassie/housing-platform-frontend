<template>
  <div class="min-h-screen bg-violet-50 py-8 px-4 text-gray-900 sm:px-6">
    <div class="mx-auto max-w-6xl space-y-5">
      <div class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <p class="text-xs font-semibold uppercase tracking-[0.2em] text-primary-700">{{ $t('bids.eyebrow') }}</p>
        <h1 class="text-2xl font-extrabold tracking-tight sm:text-3xl">{{ $t('bids.console') }}</h1>
        <p class="mt-1 text-sm text-gray-600">{{ $t('bids.consoleSubtitle') }}</p>
      </div>
      <div v-if="loading" class="h-48 animate-pulse rounded-2xl bg-white" />
      <p v-else-if="error" class="rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" data-testid="error">{{ error }}</p>
      <template v-else>
        <section>
          <h2 class="text-lg font-bold">{{ $t('bids.invitedTenders') }}</h2>
          <div v-if="!invited.length" class="mt-3 rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">{{ $t('bids.noInvitations') }} <router-link :to="localized('/marketplace/tenders')" class="font-semibold text-primary-700 hover:underline">{{ $t('tender.boardTitle') }}</router-link></div>
          <div v-else class="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-3" data-testid="invited">
            <TenderCard v-for="x in invited" :key="x.id" :tender="x" :to="localized(`/bids/${x.id}`)" />
          </div>
        </section>
        <section>
          <h2 class="text-lg font-bold">{{ $t('bids.myBids') }}</h2>
          <div v-if="!mine.length" class="mt-3 rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">{{ $t('bids.noBids') }}</div>
          <ul v-else class="mt-3 space-y-3 md:hidden">
            <li v-for="b in mine" :key="b.id" class="rounded-2xl border border-gray-200 bg-white p-4">
              <p class="font-mono text-xs text-gray-500">{{ b.tenderReference }}</p>
              <router-link :to="localized(`/bids/${b.tenderId}`)" class="block font-semibold leading-snug hover:underline">{{ b.tenderTitle }}</router-link>
              <div class="mt-2 flex flex-wrap items-center justify-between gap-2">
                <span class="font-semibold">{{ money(b.totalAmount, b.currency) }}</span>
                <span class="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-bold">{{ $t(`tender.bidStatus.${b.status}`) }}</span>
              </div>
              <p class="mt-1 text-xs text-gray-500">{{ new Date(b.updatedAt).toLocaleString() }}</p>
            </li>
          </ul>
          <div v-if="mine.length" class="mt-3 hidden overflow-x-auto rounded-2xl border border-gray-200 bg-white md:block">
            <table class="w-full min-w-[640px] text-sm" data-testid="my-bids">
              <thead class="bg-gray-50 text-xs uppercase tracking-wide text-gray-500"><tr><th class="p-3 text-left">{{ $t('tender.reference') }}</th><th class="p-3 text-left">{{ $t('tender.title') }}</th><th class="p-3 text-right">{{ $t('tender.amount') }}</th><th class="p-3 text-left">{{ $t('quotes.statusLabel') }}</th><th class="p-3 text-left">{{ $t('bids.lastUpdate') }}</th></tr></thead>
              <tbody>
                <tr v-for="b in mine" :key="b.id" class="border-t border-gray-100">
                  <td class="p-3 font-mono text-xs">{{ b.tenderReference }}</td>
                  <td class="p-3"><router-link :to="localized(`/bids/${b.tenderId}`)" class="font-semibold hover:underline">{{ b.tenderTitle }}</router-link></td>
                  <td class="p-3 text-right font-semibold">{{ money(b.totalAmount, b.currency) }}</td>
                  <td class="p-3"><span class="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-bold">{{ $t(`tender.bidStatus.${b.status}`) }}</span></td>
                  <td class="p-3 text-xs text-gray-500">{{ new Date(b.updatedAt).toLocaleString() }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
        <section class="rounded-2xl border border-gray-200 bg-white p-5" data-testid="prefs">
          <h2 class="text-lg font-bold">{{ $t('bids.prefsTitle') }}</h2>
          <p class="mt-1 text-sm text-gray-600">{{ $t('bids.prefsText') }}</p>
          <label class="mt-3 flex items-center gap-2 text-sm"><input v-model="prefs.autoInvite" type="checkbox" @change="savePrefs" /> {{ $t('bids.autoInvite') }}</label>
          <p class="mt-3 text-sm font-semibold">{{ $t('bids.extraCategories') }}</p>
          <div class="mt-1 flex flex-wrap gap-2">
            <label v-for="c in tenderable" :key="c.id" class="flex items-center gap-1.5 rounded-full border border-gray-300 px-3 py-1 text-xs"><input v-model="prefs.categoryIds" type="checkbox" :value="c.id" @change="savePrefs" /> {{ (locale === 'am' && c.nameAm) || c.nameEn }}</label>
          </div>
          <p v-if="prefsNotice" class="mt-2 text-xs text-green-700">{{ prefsNotice }}</p>
        </section>
      </template>
    </div>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { marketApi, money } from '../api/market.api'
import { bidApi } from '../api/tender.api'
import TenderCard from '../components/TenderCard.vue'

const { t, locale } = useI18n()
const invited = ref([])
const mine = ref([])
const tenderable = ref([])
const prefs = reactive({ autoInvite: true, categoryIds: [] })
const loading = ref(true)
const error = ref('')
const prefsNotice = ref('')
function localized(p) {
  return `${locale.value === 'am' ? '/am' : ''}${p}`
}
async function savePrefs() {
  try {
    const p = await bidApi.savePrefs({ autoInvite: prefs.autoInvite, categoryIds: prefs.categoryIds })
    prefs.autoInvite = p.autoInvite
    prefs.categoryIds = p.categoryIds
    prefsNotice.value = t('bids.prefsSaved')
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  }
}
onMounted(async () => {
  try {
    const [inv, my, p, cats] = await Promise.all([bidApi.invitations(), bidApi.mine(), bidApi.prefs(), marketApi.categories()])
    invited.value = inv
    mine.value = my
    prefs.autoInvite = p.autoInvite
    prefs.categoryIds = p.categoryIds
    tenderable.value = cats.flatMap((g) => g.children).filter((c) => c.tenderable)
  } catch (e) {
    error.value = e?.response?.status === 403 ? e.response.data?.message || t('bids.noOrganization') : e?.response?.data?.message || t('market.loadError')
  } finally {
    loading.value = false
  }
})
</script>
