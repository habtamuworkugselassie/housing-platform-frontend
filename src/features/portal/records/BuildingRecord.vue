<template>
  <RecordShell :loading="loading" :error="error" :kind="$t('record.kinds.building')" :title="building?.name" :subtitle="place" :status="building?.status" testid="building-record">
    <template v-if="canAddUnit" #actions>
      <router-link :to="`/workspace/properties/new?buildingId=${building.id}`" class="btn btn-outline btn-sm" data-testid="record-action-add-unit">{{ $t('record.actions.addUnit') }}</router-link>
    </template>
    <RecordFacts :items="facts" />
    <RecordSection v-if="building.description" :title="$t('record.description')"><p class="whitespace-pre-line">{{ building.description }}</p></RecordSection>
    <RecordSection v-if="building.amenities" :title="$t('record.fields.amenities')"><p>{{ building.amenities }}</p></RecordSection>
    <RecordSection :title="$t('record.units', { n: units.length })">
      <!-- The record views are light in both portals (AdminFrameView gives them a white surface), so the table is plain. -->
      <DataTable tone="plain" :columns="unitColumns" :rows="units" :empty-text="$t('record.noUnits')" :row-test-id="(u) => `record-unit-${u.id}`" clickable data-testid="record-units" @row-click="openUnit">
        <template #cell-title="{ row }"><router-link :to="propertyPath(row.id)" class="font-semibold text-primary-700 hover:underline">{{ row.title }}</router-link></template>
        <template #cell-price="{ row }"><span v-if="row.priceETB">{{ formatPrice(row.priceETB, 'ETB') }}</span><span v-else>—</span></template>
        <template #cell-actions="{ row }"><router-link :to="propertyPath(row.id)" class="font-semibold text-primary-700 hover:underline" :data-testid="`record-unit-view-${row.id}`">{{ tr('View') }}</router-link></template>
      </DataTable>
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
import { useRouter } from 'vue-router'
import api from '@/shared/api/client'
import { formatPrice } from '@/shared/utils'
import { useAuthStore } from '@/features/auth'
import { pendingJoinRequest } from '@/features/workspace/pendingMembership'
import RecordShell from './RecordShell.vue'
import RecordFacts from './RecordFacts.vue'
import RecordSection from './RecordSection.vue'
import DataTable from '@/shared/components/DataTable.vue'
import { tr } from '@/i18n/autoText'

/** A building as the portals read it: its facts and its units. */
const props = defineProps({ recordId: { type: String, required: true }, portal: { type: String, default: 'workspace' } })
const { t } = useI18n()
const auth = useAuthStore()
// Inside the pop-up this is the pop-up's own router (PortalDetailPopUp): the unit opens in it.
const router = useRouter()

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

const unitColumns = computed(() => [
  { key: 'title', label: tr('Title') },
  { key: 'price', label: t('record.fields.price'), value: (u) => u.priceETB },
  { key: 'status', label: tr('Status') },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])
const openUnit = (u) => router.push(propertyPath(u.id))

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
// Waiting for the company admin's approval: shown, nothing can be changed.
const readOnly = computed(() => !!pendingJoinRequest.value)
/** Adding a unit is for the company that owns the building. */
const canAddUnit = computed(() => props.portal !== 'admin' && !readOnly.value && !!building.value && auth.hasRole('REALTOR') && !!auth.user?.organizationId && building.value.realEstateCompanyId === auth.user.organizationId)
</script>
