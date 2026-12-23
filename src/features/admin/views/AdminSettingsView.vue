<template>
  <AdminLayout>
    <div class="space-y-6">
      <div>
        <h1 class="text-2xl font-bold text-admin-fg sm:text-3xl">{{ $t('admin.settings.title') }}</h1>
        <p class="mt-2 text-sm text-admin-subtle">{{ $t('admin.settings.subtitle') }}</p>
      </div>

      <!-- One place for every setting of the portal, grouped by the part of the platform it governs. -->
      <div class="flex flex-wrap gap-2" role="tablist" :aria-label="$t('admin.settings.title')">
        <button
          v-for="g in GROUPS"
          :key="g"
          type="button"
          role="tab"
          :aria-selected="tab === g"
          class="rounded-full px-4 py-2 text-sm font-semibold transition-colors"
          :class="tab === g ? 'bg-admin-accent text-admin-accent-fg' : 'border border-admin-line/20 text-admin-muted hover:text-admin-fg'"
          :data-testid="`settings-tab-${g}`"
          @click="select(g)"
        >
          {{ $t(`admin.settings.groups.${g}.name`) }}
        </button>
      </div>
      <p class="text-sm text-admin-subtle" data-testid="settings-group-help">{{ $t(`admin.settings.groups.${tab}.help`) }}</p>

      <div v-if="tab === 'display'" role="tabpanel" data-testid="settings-panel-display">
        <DisplaySettingsPanel />
      </div>

      <div v-else-if="tab === 'sales'" class="space-y-4" role="tabpanel" data-testid="settings-panel-sales">
        <h2 class="text-xs font-semibold uppercase tracking-wide text-admin-subtle">{{ $t('admin.settings.sections.pricing') }}</h2>
        <AdminFeeRatesCard />
        <AdminUsdRateCard />
        <h2 class="pt-2 text-xs font-semibold uppercase tracking-wide text-admin-subtle">{{ $t('admin.settings.sections.payments') }}</h2>
        <AdminDepositMinimumCard />
        <AdminOnlineLimitsCard />
        <AdminBankAccountCard />
        <h2 class="pt-2 text-xs font-semibold uppercase tracking-wide text-admin-subtle">{{ $t('admin.settings.sections.cancellation') }}</h2>
        <AdminCancellationTermsCard />
        <h2 class="pt-2 text-xs font-semibold uppercase tracking-wide text-admin-subtle">{{ tr('Agreements') }}</h2>
        <AdminAgreementTemplatesCard />
      </div>

      <div v-else-if="tab === 'expo'" class="space-y-4" role="tabpanel" data-testid="settings-panel-expo">
        <AdminExpoDatesCard />
        <AdminBoothPricesCard />
      </div>

      <div v-else-if="tab === 'translations'" role="tabpanel" data-testid="settings-panel-translations">
        <TranslationsPanel />
        <ContentTranslationSettingsCard class="mt-8" />
        <ContentTranslationsPanel class="mt-4" />
      </div>

      <div v-else-if="tab === 'app'" role="tabpanel" data-testid="settings-panel-app">
        <AppDebugPanel />
      </div>

      <div v-else class="space-y-4" role="tabpanel" data-testid="settings-panel-outreach">
        <AdminOutreachSettingsCard />
        <AdminOutreachTemplatesCard />
      </div>
    </div>
  </AdminLayout>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AdminLayout from '../components/AdminLayout.vue'
import DisplaySettingsPanel from '../components/settings/DisplaySettingsPanel.vue'
import TranslationsPanel from '../components/settings/TranslationsPanel.vue'
import ContentTranslationsPanel from '../components/settings/ContentTranslationsPanel.vue'
import ContentTranslationSettingsCard from '../components/settings/ContentTranslationSettingsCard.vue'
import AdminFeeRatesCard from '../components/AdminFeeRatesCard.vue'
import AdminUsdRateCard from '../components/AdminUsdRateCard.vue'
import AdminDepositMinimumCard from '../components/AdminDepositMinimumCard.vue'
import AdminOnlineLimitsCard from '../components/AdminOnlineLimitsCard.vue'
import AdminBankAccountCard from '../components/AdminBankAccountCard.vue'
import AdminCancellationTermsCard from '../components/AdminCancellationTermsCard.vue'
import AdminAgreementTemplatesCard from '../components/AdminAgreementTemplatesCard.vue'
import { tr } from '@/i18n/autoText'
import AdminBoothPricesCard from '../components/AdminBoothPricesCard.vue'
import AdminExpoDatesCard from '../components/AdminExpoDatesCard.vue'
import AppDebugPanel from '../components/settings/AppDebugPanel.vue'
import AdminOutreachTemplatesCard from '../components/AdminOutreachTemplatesCard.vue'
import AdminOutreachSettingsCard from '../components/AdminOutreachSettingsCard.vue'

/** The groups, in the order of the tabs; the address carries the open one (?tab=sales) so pages can link to it. */
const GROUPS = ['display', 'sales', 'expo', 'outreach', 'translations', 'app'] as const
type Group = (typeof GROUPS)[number]

const route = useRoute()
const router = useRouter()
const tab = computed<Group>(() => {
  const q = String(route.query.tab || '')
  return (GROUPS as readonly string[]).includes(q) ? (q as Group) : 'display'
})
function select(g: Group) {
  router.replace({ query: { ...route.query, tab: g } })
}
</script>
