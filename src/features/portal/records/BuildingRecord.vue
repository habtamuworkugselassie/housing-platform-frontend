<template>
  <RecordShell :loading="loading" :error="error" :kind="$t('record.kinds.building')" :title="building?.name" :subtitle="place" :status="building?.status" testid="building-record">
    <template v-if="canAddUnit" #actions>
      <router-link :to="`/workspace/properties/new?buildingId=${building.id}`" class="btn btn-outline btn-sm" data-testid="record-action-add-unit">{{ $t('record.actions.addUnit') }}</router-link>
    </template>
    <RecordFacts :items="facts" />
    <RecordSection v-if="building.description" :title="$t('record.description')"><p class="whitespace-pre-line">{{ building.description }}</p></RecordSection>
    <RecordSection v-if="building.amenities" :title="$t('record.fields.amenities')"><p>{{ building.amenities }}</p></RecordSection>
    <RecordSection :title="$t('record.units', { n: units.length })">
      <p v-if="!units.length" class="text-gray-500">{{ $t('record.noUnits') }}</p>
      <ul v-else class="divide-y divide-gray-100" data-testid="record-units">
        <li v-for="u in units" :key="u.id" class="flex flex-wrap items-center justify-between gap-2 py-2">
          <router-link :to="propertyPath(u.id)" class="min-w-0 truncate font-semibold text-primary-700 hover:underline">{{ u.title }}</router-link>
          <span class="text-xs text-gray-600">{{ [u.priceETB ? formatPrice(u.priceETB, 'ETB') : '', u.status].filter(Boolean).join(' · ') }}</span>
        </li>
      </ul>
    </RecordSection>
    <RecordSection v-if="building.realEstateCompanyId" :title="$t('record.company')">
      <router-link :to="companyPath(building.realEstateCompanyId)" class="font-semibold text-primary-700 hover:underline">{{ building.realEstateCompanyName || $t('record.openCompany') }}</router-link>
    </RecordSection>
  </RecordShell>
</template>

<script setup>
import { companyPath, propertyPath } from '@/shared/publicPaths'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import api from '@/shared/api/client'
import { formatPrice } from '@/shared/utils'
import { useAuthStore } from '@/features/auth'
import RecordShell from './RecordShell.vue'
import RecordFacts from './RecordFacts.vue'
import RecordSection from './RecordSection.vue'

/** A building as the portals read it: its facts and its units. */
const props = defineProps({ recordId: { type: String, required: true }, portal: { type: String, default: 'workspace' } })
const { t } = useI18n()
const auth = useAuthStore()

const building = ref(null)
const units = ref([])
const loading = ref(true)
const error = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    const data = (await api.get(`/buildings/${props.recordId}`)).data
    building.value = data
    units.value = Array.isArray(data.units) ? data.units : (await api.get(`/buildings/${props.recordId}/units`).catch(() => ({ data: [] }))).data || []
  } catch (e) {
    error.value = e?.response?.data?.message || t('record.loadFailed')
  } finally {
    loading.value = false
  }
}
watch(() => props.recordId, load, { immediate: true })

const place = computed(() => [building.value?.address, building.value?.city, building.value?.country].filter(Boolean).join(', '))
const facts = computed(() => {
  const b = building.value || {}
  return [
    { label: t('record.fields.category'), value: b.category },
    { label: t('record.fields.totalFloors'), value: b.totalFloors },
    { label: t('record.fields.totalUnits'), value: b.totalUnits },
    { label: t('record.fields.availableUnits'), value: b.availableUnits },
    { label: t('record.fields.yearBuilt'), value: b.yearBuilt },
    { label: t('record.fields.construction'), value: b.constructionPercentage != null ? `${b.constructionPercentage}%` : '' }
  ]
})
/** Adding a unit is for the company that owns the building. */
const canAddUnit = computed(() => props.portal !== 'admin' && !!building.value && auth.hasRole('REALTOR') && !!auth.user?.organizationId && building.value.realEstateCompanyId === auth.user.organizationId)
</script>
