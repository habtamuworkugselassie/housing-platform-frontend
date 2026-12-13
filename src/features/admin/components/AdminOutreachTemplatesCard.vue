<template>
  <!-- The invitation and follow-up emails of the outreach campaign; lives under Settings. -->
  <section class="rounded-xl border border-admin-line/20 bg-admin-surface p-4" data-testid="outreach-templates-card">
    <p class="text-sm font-semibold text-admin-fg">{{ $t('admin.outreach.tabTemplates') }}</p>
    <p class="mt-1 text-xs text-admin-subtle">{{ $t('admin.outreach.templatesHelp') }}</p>
    <p v-if="error" class="mt-2 text-xs text-red-500" role="alert">{{ error }}</p>
    <p v-if="saved" class="mt-2 text-xs text-emerald-600" role="status" data-testid="template-saved">{{ $t('admin.outreach.savedTemplate') }}</p>
    <div class="mt-3 space-y-4">
      <div v-for="t in templates" :key="t.id" class="rounded-lg border border-admin-line/10 p-3" :data-testid="`template-${t.id}`">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="text-sm font-bold text-admin-fg">{{ t.templateKey }} · {{ t.locale.toUpperCase() }}</h3>
          <button type="button" class="rounded-lg bg-admin-nav px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50" :disabled="saving === t.id" :data-testid="`template-save-${t.id}`" @click="save(t)">
            {{ saving === t.id ? $t('admin.outreach.saving') : $t('admin.outreach.save') }}
          </button>
        </div>
        <input v-model="t.subject" class="mt-3 w-full rounded-lg border border-admin-line/20 bg-admin-sunken/40 px-3 py-2 text-sm text-admin-fg" />
        <textarea v-model="t.body" rows="10" class="mt-2 w-full rounded-lg border border-admin-line/20 bg-admin-sunken/40 px-3 py-2 font-mono text-xs text-admin-fg" />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { outreachApi, type OutreachTemplate } from '@/features/outreach/api/outreach.api'

const templates = ref<OutreachTemplate[]>([])
const saving = ref('')
const saved = ref(false)
const error = ref<string | null>(null)

async function save(tpl: OutreachTemplate) {
  saving.value = tpl.id
  saved.value = false
  error.value = null
  try {
    Object.assign(tpl, await outreachApi.updateTemplate(tpl.id, { subject: tpl.subject, body: tpl.body }))
    saved.value = true
  } catch (e: any) {
    error.value = e?.response?.data?.message || 'Could not save'
  } finally {
    saving.value = ''
  }
}

onMounted(async () => {
  try {
    templates.value = await outreachApi.templates()
  } catch (e: any) {
    error.value = e?.response?.data?.message || 'Could not load'
  }
})
</script>
