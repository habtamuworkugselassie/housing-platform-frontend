<template>
  <AdminLayout>
    <div class="space-y-6">
      <div>
        <h1 class="text-2xl font-bold text-admin-fg sm:text-3xl">{{ $t('admin.seed.title') }}</h1>
        <p class="mt-2 text-sm text-admin-subtle">{{ $t('admin.seed.subtitle') }}</p>
      </div>

      <p v-if="error" class="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{{ error }}</p>
      <p v-if="notice" class="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status" data-testid="notice">{{ notice }}</p>

      <!-- Real data: the confirmed sponsors -->
      <section class="rounded-xl border border-admin-line/20 bg-admin-surface p-4" data-testid="confirmed">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <h2 class="text-lg font-bold text-admin-fg">{{ $t('admin.seed.confirmed.title') }}</h2>
            <p class="mt-1 text-xs text-admin-subtle">{{ $t('admin.seed.confirmed.help') }}</p>
            <p v-if="status" class="mt-2 text-sm font-semibold text-admin-fg" data-testid="confirmed-summary">{{ $t('admin.seed.confirmed.summary', { loaded: status.loaded, companies: status.companies }) }}</p>
          </div>
          <button type="button" class="rounded-lg bg-admin-accent px-3 py-2 text-sm font-semibold text-admin-accent-fg disabled:opacity-60" :disabled="!!busy" data-testid="confirmed-load" @click="loadConfirmed">
            {{ busy === 'confirmed' ? $t('admin.seed.confirmed.loading') : $t('admin.seed.confirmed.load') }}
          </button>
        </div>
        <div v-if="status" class="mt-3 overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead class="text-xs uppercase text-admin-subtle">
              <tr>
                <th class="py-2 pr-3">{{ $t('admin.seed.confirmed.company') }}</th>
                <th class="py-2 pr-3">{{ $t('admin.seed.confirmed.state') }}</th>
                <th class="py-2 pr-3">{{ $t('admin.seed.confirmed.tier') }}</th>
                <th class="py-2 pr-3">{{ $t('admin.seed.confirmed.reservation') }}</th>
                <th class="py-2">{{ $t('admin.seed.confirmed.booths') }}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-admin-line/10">
              <tr v-for="c in status.details" :key="c.key" :data-testid="`company-${c.key}`">
                <td class="py-2 pr-3 font-semibold text-admin-fg">{{ c.name || c.key }}</td>
                <td class="py-2 pr-3">
                  <span v-if="!c.seed" class="text-xs text-admin-subtle">{{ $t('admin.seed.confirmed.notIdentified') }}</span>
                  <span v-else-if="c.loaded" class="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">{{ $t('admin.seed.confirmed.loaded') }}<template v-if="c.organizationStatus && c.organizationStatus !== 'APPROVED'"> · {{ c.organizationStatus }}</template></span>
                  <span v-else class="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">{{ $t('admin.seed.confirmed.notLoaded') }}</span>
                </td>
                <td class="py-2 pr-3 text-admin-muted">{{ c.tier || '—' }}</td>
                <td class="py-2 pr-3 text-admin-muted">{{ c.reservation ? `${c.reservation} · ${c.reservationStatus}` : '—' }}</td>
                <td class="py-2 text-admin-muted">{{ c.booths.length ? c.booths.join(', ') : '—' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-if="report" class="mt-3 rounded-lg bg-admin-line/5 p-3 text-xs text-admin-muted" data-testid="confirmed-report">
          <p class="font-semibold text-admin-fg">{{ $t('admin.seed.confirmed.result', { created: report.organizationsCreated, total: report.companies }) }}</p>
          <ul class="mt-2 space-y-1">
            <li v-for="d in report.details.filter((x) => x.notes.length)" :key="d.key">
              <span class="font-semibold">{{ d.name || d.key }}:</span> {{ d.notes.join(' · ') }}
            </li>
          </ul>
        </div>
      </section>

      <!-- Sample data -->
      <section class="rounded-xl border border-admin-line/20 bg-admin-surface p-4" data-testid="sample">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <h2 class="text-lg font-bold text-admin-fg">{{ $t('admin.seed.sample.title') }}</h2>
            <p class="mt-1 text-xs text-admin-subtle">{{ $t('admin.seed.sample.help') }}</p>
            <p class="mt-2 text-sm font-semibold text-admin-fg" data-testid="sample-state">{{ sample?.present ? $t('admin.seed.sample.present') : $t('admin.seed.sample.none') }}</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button v-if="sample && !sample.present" type="button" class="rounded-lg border border-admin-line/30 px-3 py-2 text-sm font-semibold text-admin-fg disabled:opacity-60" :disabled="!!busy" data-testid="sample-add" @click="addSample">{{ $t('admin.seed.sample.add') }}</button>
            <button v-if="sample?.present && !sample.developerPresent" type="button" class="rounded-lg border border-admin-line/30 px-3 py-2 text-sm font-semibold text-admin-fg disabled:opacity-60" :disabled="!!busy" data-testid="sample-developer" @click="addDeveloper">{{ $t('admin.seed.sample.addDeveloper') }}</button>
            <button v-if="sample?.present && superAdmin" type="button" class="rounded-lg border border-red-400/50 px-3 py-2 text-sm font-semibold text-red-500 disabled:opacity-60" :disabled="!!busy" data-testid="sample-remove" @click="removeSample">{{ $t('admin.seed.sample.remove') }}</button>
          </div>
        </div>

        <div v-if="sample?.present && sample.preview" class="mt-3" data-testid="sample-preview">
          <p class="text-xs font-semibold uppercase text-admin-subtle">{{ $t('admin.seed.sample.willRemove') }}</p>
          <dl class="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-6">
            <div v-for="k in counts" :key="k" class="rounded-lg bg-admin-line/5 p-2">
              <dt class="text-xs text-admin-subtle">{{ $t(`admin.seed.sample.${k}`) }}</dt>
              <dd class="text-lg font-bold text-admin-fg">{{ sample.preview.willRemove[countField[k]] }}</dd>
            </div>
          </dl>
          <div v-if="sample.preview.kept.length" class="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900" data-testid="sample-kept">
            <p class="font-semibold">{{ $t('admin.seed.sample.keptTitle') }}</p>
            <p class="text-xs">{{ $t('admin.seed.sample.keptHelp') }}</p>
            <ul class="mt-2 list-disc pl-5 text-xs">
              <li v-for="(k, i) in sample.preview.kept" :key="i"><span class="font-semibold">{{ k.name }}</span>: {{ k.reason }}</li>
            </ul>
          </div>
        </div>
        <p class="mt-3 text-xs text-admin-subtle">{{ $t('admin.seed.sample.safe') }}</p>
      </section>
    </div>
  </AdminLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/features/auth'
import AdminLayout from '../components/AdminLayout.vue'
import { adminSeedApi, type SampleState, type SampleSummary, type SeedReport, type SeedStatus } from '../seed.api'

const { t } = useI18n()
const auth = useAuthStore()
/** Deleting is limited to a super admin; any admin may load and add. */
const superAdmin = computed(() => auth.hasRole('SUPER_ADMIN'))

const status = ref<SeedStatus | null>(null)
const report = ref<SeedReport | null>(null)
const sample = ref<SampleState | null>(null)
const busy = ref<'' | 'confirmed' | 'sample'>('')
const error = ref<string | null>(null)
const notice = ref<string | null>(null)

const counts = ['orgs', 'listings', 'quotes', 'orders', 'tenders', 'bids'] as const
const countField: Record<(typeof counts)[number], keyof SampleSummary> = {
  orgs: 'organizations', listings: 'listings', quotes: 'quoteRequests', orders: 'orders', tenders: 'tenders', bids: 'bids'
}

const message = (e: unknown) => (e as { response?: { data?: { message?: string } } })?.response?.data?.message || (e as Error)?.message || String(e)

async function refresh() {
  try {
    ;[status.value, sample.value] = await Promise.all([adminSeedApi.confirmedStatus(), adminSeedApi.sample()])
  } catch (e) {
    error.value = message(e)
  }
}

async function run(kind: 'confirmed' | 'sample', confirmKey: string | null, work: () => Promise<void>) {
  if (confirmKey && !window.confirm(t(confirmKey))) return
  busy.value = kind
  error.value = null
  notice.value = null
  try {
    await work()
    await refresh()
  } catch (e) {
    error.value = message(e)
  } finally {
    busy.value = ''
  }
}

const loadConfirmed = () =>
  run('confirmed', 'admin.seed.confirmed.confirm', async () => {
    report.value = await adminSeedApi.loadConfirmed()
    notice.value = t('admin.seed.confirmed.result', { created: report.value.organizationsCreated, total: report.value.companies })
  })
const addSample = () =>
  run('sample', 'admin.seed.sample.addConfirm', async () => {
    await adminSeedApi.addSample()
    notice.value = t('admin.seed.sample.added')
  })
const addDeveloper = () =>
  run('sample', 'admin.seed.sample.addDeveloperConfirm', async () => {
    await adminSeedApi.addDeveloperDemo()
    notice.value = t('admin.seed.sample.added')
  })
const removeSample = () =>
  run('sample', 'admin.seed.sample.removeConfirm', async () => {
    const r = await adminSeedApi.removeSample()
    notice.value = t('admin.seed.sample.removed', { orgs: r.organizations, listings: r.listings })
  })

onMounted(refresh)
</script>
