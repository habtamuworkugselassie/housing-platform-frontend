<template>
  <!-- Plans, permits, contracts, reports and site photos. The files are private: they open with the
       reader's sign-in, never from a public address. -->
  <div class="bg-white rounded-lg shadow p-6" data-testid="project-documents">
    <div class="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h3 class="text-lg font-semibold text-gray-900">Documents</h3>
        <p class="text-sm text-gray-500">To replace a document, upload its new version from its row: the earlier versions are kept.</p>
      </div>
      <RowActionForm v-if="!readOnly" :label="tr('Upload a document')" look="primary" tone="plain" size="md" testid="document-add" :submit-label="tr('Upload')" :fields="fields" :action="upload" />
    </div>
    <p v-if="error" class="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert" data-testid="documents-error">{{ error }}</p>
    <DataTable tone="plain" :columns="columns" :rows="documents" :loading="!loaded" :empty-text="tr('No documents yet.')" :row-test-id="(d) => `document-${d.id}`" min-width="860px">
      <template #cell-name="{ row: d }">
        <span class="font-semibold text-gray-900">{{ d.name }}</span>
        <span class="ml-2 text-xs text-gray-500" data-no-translate>v{{ d.versionNumber }}</span>
        <span v-if="!d.latest" class="ml-2 rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-600" :data-testid="`document-old-${d.id}`">Older version</span>
      </template>
      <template #cell-documentType="{ row: d }">{{ label(d.documentType) }}</template>
      <template #cell-phaseName="{ row: d }"><span v-if="d.phaseName">{{ d.phaseName }}</span><span v-else class="text-gray-400">—</span></template>
      <template #cell-uploaderName="{ row: d }"><span data-no-translate>{{ d.uploaderName || '—' }}</span></template>
      <template #cell-uploadedAt="{ row: d }"><span data-no-translate>{{ moment(d.uploadedAt)?.toLocaleString() ?? '—' }}</span></template>
      <template #cell-fileSize="{ row: d }"><span data-no-translate>{{ size(d.fileSize) }}</span></template>
      <template #cell-actions="{ row: d }">
        <div class="flex flex-wrap justify-end gap-2">
          <button type="button" class="btn btn-sm btn-primary" :data-testid="`document-open-${d.id}`" :disabled="opening === d.id" @click="openFile(d)">{{ opening === d.id ? tr('Opening…') : tr('Open') }}</button>
          <RowActionForm v-if="!readOnly && d.latest" :label="tr('New version')" tone="plain" :testid="`document-version-${d.id}`" :submit-label="tr('Upload')" :fields="versionFields" :action="(v) => upload({ ...v, versionOf: d.id })" />
          <RowActionForm v-if="!readOnly" :label="tr('Delete')" look="danger" tone="plain" :testid="`document-delete-${d.id}`" :hint="deleteHint(d)" :fields="[]" :action="() => remove(d)" />
        </div>
      </template>
      <template #expanded="{ row: d }">
        <p class="text-sm text-gray-700" data-no-translate>{{ d.fileName }}</p>
        <p v-if="d.description" class="mt-1 text-sm text-gray-500">{{ d.description }}</p>
      </template>
    </DataTable>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import DataTable from '@/shared/components/DataTable.vue'
import RowActionForm from '@/shared/components/RowActionForm.vue'
import { openProtectedFile } from '@/shared/api/protectedFile'
import { tr, trf } from '@/i18n/autoText'
import { projectWorkApi, type ProjectDocument, type WorkChoices } from '../api/construction.api'
import { failure, label, options, phaseOptions } from './projectWork'
import { moment } from '@/shared/utils/deviceTime'

const props = defineProps<{ projectId: string; phases: { id: string; name: string }[]; choices: WorkChoices; readOnly?: boolean }>()

const documents = ref<ProjectDocument[]>([])
const error = ref('')
const loaded = ref(false)
const opening = ref<string | null>(null)
/** The server's limit: a larger file is refused here, before it is sent in full. */
const MAX_BYTES = 50 * 1024 * 1024

const size = (bytes?: number | null) =>
  !bytes ? '—' : bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`
const deleteHint = (d: ProjectDocument) => trf('Delete version {{version}} of "{{name}}"? The file is removed.', { version: d.versionNumber, name: d.name })

// Every row opens its file, so the Actions column stays for a reader who cannot change anything.
const columns = computed(() => [
  { key: 'name', label: tr('Document') },
  { key: 'documentType', label: tr('Type'), value: (d: ProjectDocument) => label(d.documentType) },
  { key: 'phaseName', label: tr('Phase'), value: (d: ProjectDocument) => d.phaseName || '' },
  { key: 'uploaderName', label: tr('Uploaded by'), value: (d: ProjectDocument) => d.uploaderName || '' },
  { key: 'uploadedAt', label: tr('Uploaded'), value: (d: ProjectDocument) => d.uploadedAt || '' },
  { key: 'fileSize', label: tr('Size'), value: (d: ProjectDocument) => Number(d.fileSize || 0) },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])

// The server checks the kind and size; `accept` only narrows the file picker.
const fields = computed(() => [
  { key: 'file', label: tr('File (PDF, photo, drawing DWG/DXF/DWF, model IFC, Word, Excel or MP4, up to 50 MB)'), type: 'file' as const, required: true, accept: '.pdf,.jpg,.jpeg,.png,.webp,.heic,.dwg,.dxf,.dwf,.ifc,.doc,.docx,.xls,.xlsx,.mp4,.mov' },
  { key: 'name', label: tr('Name (the file name when empty)'), maxlength: 255 },
  { key: 'documentType', label: tr('Type'), type: 'select' as const, required: true, options: options(props.choices.documentTypes), value: props.choices.defaults?.documentType ?? '' },
  { key: 'phaseId', label: tr('Phase'), type: 'select' as const, options: phaseOptions(props.phases) },
  { key: 'description', label: tr('Description'), type: 'textarea' as const }
])
// A new version keeps the document's name and type: only its file is chosen.
const versionFields = computed(() => [fields.value[0]])

async function load() {
  error.value = ''
  try {
    documents.value = await projectWorkApi.documents(props.projectId)
  } catch (e) {
    error.value = failure(e)
  } finally {
    loaded.value = true
  }
}
// RowActionForm shows a refusal in its pop-up, so these let it through.
async function upload(v: Record<string, unknown>) {
  const { file, ...details } = v
  if ((file as File).size > MAX_BYTES) throw new Error(tr('The file is larger than 50 MB.'))
  await projectWorkApi.uploadDocument(props.projectId, file as File, details)
  await load()
}
async function remove(d: ProjectDocument) {
  await projectWorkApi.deleteDocument(props.projectId, d.id)
  await load()
}
async function openFile(d: ProjectDocument) {
  if (opening.value) return
  error.value = ''
  opening.value = d.id
  try {
    await openProtectedFile(projectWorkApi.documentFilePath(props.projectId, d.id), d.fileName)
  } catch (e) {
    error.value = failure(e)
  } finally {
    opening.value = null
  }
}

onMounted(load)
watch(() => props.projectId, load)
</script>
