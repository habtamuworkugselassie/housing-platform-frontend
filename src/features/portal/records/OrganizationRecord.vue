<template>
  <RecordShell :loading="loading" :error="error" :kind="$t('record.kinds.organization')" :title="org?.name" :subtitle="place" :status="org?.status" testid="organization-record">
    <template v-if="admin" #actions>
      <router-link :to="`/admin/organizations?view=${org.id}`" class="btn btn-outline btn-sm" data-testid="record-action-admin">{{ $t('record.actions.manageInAdmin') }}</router-link>
    </template>
    <div v-if="org.logoUrl" class="h-20 w-20 overflow-hidden rounded-xl border border-gray-200 bg-white"><img :src="mediaUrl(org.logoUrl)" :alt="org.name" class="h-full w-full object-contain p-1" /></div>
    <RecordFacts :items="facts" />
    <RecordSection v-if="org.description" :title="$t('record.description')"><p class="whitespace-pre-line">{{ org.description }}</p></RecordSection>
    <RecordSection v-if="links.length" :title="$t('record.links')">
      <ul class="flex flex-wrap gap-x-4 gap-y-1">
        <li v-for="l in links" :key="l.label"><a :href="l.href" target="_blank" rel="noopener noreferrer" class="font-semibold text-primary-700 hover:underline">{{ l.label }}</a></li>
      </ul>
    </RecordSection>
  </RecordShell>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import api, { mediaUrl } from '@/shared/api/client'
import RecordShell from './RecordShell.vue'
import RecordFacts from './RecordFacts.vue'
import RecordSection from './RecordSection.vue'

/** A company as the portals read it. An admin manages it from the admin's own organization view. */
const props = defineProps({ recordId: { type: String, required: true }, portal: { type: String, default: 'workspace' } })
const { t } = useI18n()

const org = ref(null)
const loading = ref(true)
const error = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    // A link carries the company's id, or the name in its address (/directory/<category>/<slug>).
    const byId = /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(props.recordId)
    org.value = (await api.get(byId ? `/organizations/${props.recordId}` : `/organizations/by-slug/${encodeURIComponent(props.recordId)}`)).data
  } catch (e) {
    error.value = e?.response?.data?.message || t('record.loadFailed')
  } finally {
    loading.value = false
  }
}
watch(() => props.recordId, load, { immediate: true })

const admin = computed(() => props.portal === 'admin' && !!org.value)
const place = computed(() => [org.value?.address, org.value?.city, org.value?.country].filter(Boolean).join(', '))
const facts = computed(() => {
  const o = org.value || {}
  return [
    { label: t('record.fields.type'), value: o.type },
    { label: t('record.fields.verification'), value: o.verificationLevel },
    { label: t('record.fields.email'), value: o.email },
    { label: t('record.fields.phone'), value: (o.phoneNumbers || o.phones || []).map((p) => (typeof p === 'string' ? p : p.phoneNumber || p.number)).filter(Boolean).join(', ') || o.phone },
    { label: t('record.fields.joined'), value: o.createdAt ? new Date(o.createdAt).toLocaleDateString() : '' }
  ]
})
const links = computed(() => {
  const o = org.value || {}
  return [
    ['Website', o.website],
    ['Facebook', o.facebookUrl],
    ['Instagram', o.instagramUrl],
    ['LinkedIn', o.linkedinUrl],
    ['YouTube', o.youtubeUrl],
    ['X', o.twitterUrl]
  ].filter(([, href]) => href).map(([label, href]) => ({ label, href }))
})
</script>
