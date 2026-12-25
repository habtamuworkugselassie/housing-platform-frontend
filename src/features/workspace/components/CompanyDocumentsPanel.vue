<template>
  <!-- A company's registration documents: what is on file, how the admins' review stands, and a
       new upload, which goes back to review. The numbers are edited in the profile form. -->
  <section class="space-y-3" data-testid="company-documents-panel">
    <div>
      <h3 class="text-sm font-semibold text-gray-900">{{ tr('Registration documents') }}</h3>
      <p class="text-xs text-gray-500">{{ tr('PDF, picture or Word file, up to 20 MB. A new document is checked by our team before it counts.') }}</p>
    </div>
    <p v-if="error" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert" data-testid="documents-error">{{ error }}</p>
    <input ref="picker" type="file" accept=".pdf,image/*,.doc,.docx" class="hidden" data-testid="documents-file" @change="onPicked" />
    <DataTable tone="plain" :columns="columns" :rows="rows" :searchable="false" :row-id="(d) => d.type" :row-test-id="(d) => `document-${d.type}`">
      <template #cell-status="{ row }">
        <span v-if="row.url" class="rounded-full px-2 py-0.5 text-[11px] font-semibold" :class="CHIP[row.status] || CHIP.PENDING">{{ trv(words(row.status || 'PENDING')) }}</span>
        <span v-else class="text-xs text-gray-500">{{ tr('Not uploaded') }}</span>
      </template>
      <template #cell-actions="{ row }">
        <a v-if="row.url" :href="mediaUrl(row.url)" target="_blank" rel="noopener" :data-testid="`document-view-${row.type}`">{{ tr('View document') }}</a>
        <button type="button" class="btn-primary" :disabled="!!uploading" :data-testid="`document-upload-${row.type}`" @click="pick(row.type)">
          {{ uploading === row.type ? tr('Uploading…') : row.url ? tr('Replace') : tr('Upload') }}
        </button>
      </template>
    </DataTable>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import DataTable from '@/shared/components/DataTable.vue'
import { tr, trv } from '@/i18n/autoText'
import { mediaUrl } from '@/shared/api/client'
import { exhibitorApi, type MyOrganization } from '@/features/exhibitor/api/exhibitor.api'

const props = defineProps<{ organization: MyOrganization }>()
const emit = defineEmits<{ updated: [organization: MyOrganization] }>()

/** The four documents the server keeps for a company, by the names its answer gives them. */
const KINDS = [
  { type: 'BUSINESS_REGISTRATION', label: 'Business registration', url: 'businessRegistration', number: 'businessRegistrationNumber', review: 'businessRegistrationReview' },
  { type: 'LICENSE', label: 'Business licence', url: 'license', number: 'licenseNumber', review: 'licenseReview' },
  { type: 'VAT_REGISTRATION', label: 'VAT registration', url: 'vatRegistration', number: 'vatNumber', review: 'vatRegistrationReview' },
  { type: 'TIN_REGISTRATION', label: 'TIN certificate', url: 'tinRegistration', number: 'tinNumber', review: 'tinRegistrationReview' }
] as const
const CHIP: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-800',
  NEEDS_REVISION: 'bg-amber-100 text-amber-800',
  APPROVED: 'bg-green-100 text-green-700',
  REJECTED: 'bg-red-100 text-red-700'
}
const words = (s: string) => {
  const w = s.toLowerCase().replace(/_/g, ' ')
  return w[0].toUpperCase() + w.slice(1)
}

const rows = computed(() => {
  const o = props.organization as unknown as Record<string, string | null | undefined>
  return KINDS.map((k) => ({
    type: k.type,
    label: trv(k.label),
    url: o[k.url] || '',
    number: o[k.number] || '',
    status: o[`${k.review}Status`] || '',
    comment: o[`${k.review}Comment`] || ''
  }))
})
const columns = computed(() => [
  { key: 'label', label: tr('Document') },
  { key: 'number', label: tr('Number') },
  { key: 'status', label: tr('Review'), value: (d: { url: string; status: string }) => (d.url ? trv(words(d.status || 'PENDING')) : tr('Not uploaded')) },
  { key: 'comment', label: tr('Note from our team') },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])

const picker = ref<HTMLInputElement | null>(null)
const picking = ref('')
const uploading = ref('')
const error = ref('')

function pick(type: string) {
  picking.value = type
  picker.value?.click()
}

async function onPicked(ev: Event) {
  const input = ev.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file || !picking.value) return
  uploading.value = picking.value
  error.value = ''
  try {
    emit('updated', await exhibitorApi.uploadDocument(props.organization.id, picking.value, file))
  } catch (e: any) {
    error.value = e?.response?.data?.message || tr('The document could not be uploaded.')
  } finally {
    uploading.value = ''
  }
}
</script>
