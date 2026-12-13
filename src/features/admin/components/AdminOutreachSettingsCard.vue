<template>
  <section class="rounded-xl border border-admin-line/20 bg-admin-surface p-4" data-testid="outreach-settings-card">
    <p class="text-sm font-semibold text-admin-fg">{{ $t('admin.outreach.editSettings') }}</p>
    <p v-if="error" class="mt-2 text-xs text-red-500" role="alert">{{ error }}</p>
    <div class="mt-3">
      <form v-if="stats" class="grid gap-3 sm:grid-cols-5" data-testid="settings-form" @submit.prevent="saveSettings">
        <label class="block text-xs font-medium text-admin-muted">
          {{ $t('admin.outreach.dailyCap') }}
          <input v-model.number="settingsForm.dailyCap" type="number" min="1" max="200" class="mt-1 w-full rounded-lg border border-admin-line/20 px-2 py-1.5 text-sm text-admin-fg" />
        </label>
        <label class="block text-xs font-medium text-admin-muted">
          {{ $t('admin.outreach.hourlyCap') }}
          <input v-model.number="settingsForm.hourlyCap" type="number" min="1" max="50" class="mt-1 w-full rounded-lg border border-admin-line/20 px-2 py-1.5 text-sm text-admin-fg" />
        </label>
        <label class="block text-xs font-medium text-admin-muted">
          {{ $t('admin.outreach.windowStart') }}
          <input v-model.number="settingsForm.sendWindowStart" type="number" min="0" max="23" class="mt-1 w-full rounded-lg border border-admin-line/20 px-2 py-1.5 text-sm text-admin-fg" />
        </label>
        <label class="block text-xs font-medium text-admin-muted">
          {{ $t('admin.outreach.windowEnd') }}
          <input v-model.number="settingsForm.sendWindowEnd" type="number" min="1" max="24" class="mt-1 w-full rounded-lg border border-admin-line/20 px-2 py-1.5 text-sm text-admin-fg" />
        </label>
        <label class="block text-xs font-medium text-admin-muted">
          {{ $t('admin.outreach.followUpDays') }}
          <input v-model.number="settingsForm.followUpAfterDays" type="number" min="1" max="30" class="mt-1 w-full rounded-lg border border-admin-line/20 px-2 py-1.5 text-sm text-admin-fg" />
        </label>
        <label class="flex items-start gap-2 text-xs text-admin-muted sm:col-span-5">
          <input v-model="settingsForm.autoQueueNew" type="checkbox" class="mt-0.5" data-testid="auto-queue-input" />
          <span><span class="font-medium text-admin-fg">{{ $t('admin.outreach.autoQueue') }}</span> {{ $t('admin.outreach.autoQueueHelp') }}</span>
        </label>
        <div class="flex items-end gap-2 sm:col-span-5">
          <button type="submit" :disabled="savingSettings" class="rounded-lg bg-admin-nav px-3 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60" data-testid="settings-save">
            {{ savingSettings ? $t('admin.outreach.saving') : $t('admin.outreach.saveSettings') }}
          </button>
          <p class="text-xs text-admin-subtle">{{ $t('admin.outreach.settingsHint', { tz: stats.timezone }) }}</p>
        </div>
      </form>
    </div>
    <p v-if="saved" class="mt-2 text-xs font-semibold text-emerald-600" role="status">{{ $t('admin.outreach.settingsSaved') }}</p>
  </section>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { outreachApi, type OutreachStats } from '@/features/outreach/api/outreach.api'

/** How fast and when the outreach emails go out; the Outreach page shows the result. */
const stats = ref<OutreachStats | null>(null)
const savingSettings = ref(false)
const saved = ref(false)
const error = ref<string | null>(null)
const settingsForm = reactive({ dailyCap: 30, hourlyCap: 8, sendWindowStart: 9, sendWindowEnd: 17, followUpAfterDays: 5, autoQueueNew: false })

function fill(s: OutreachStats) {
  stats.value = s
  Object.assign(settingsForm, {
    dailyCap: s.dailyCap,
    hourlyCap: s.hourlyCap,
    sendWindowStart: s.sendWindowStart,
    sendWindowEnd: s.sendWindowEnd,
    followUpAfterDays: s.followUpAfterDays,
    autoQueueNew: !!s.autoQueueNew
  })
}

async function saveSettings() {
  savingSettings.value = true
  saved.value = false
  error.value = null
  try {
    fill(await outreachApi.updateSettings({ ...settingsForm }))
    saved.value = true
  } catch (e: any) {
    error.value = e?.response?.data?.message || 'Could not save'
  } finally {
    savingSettings.value = false
  }
}

onMounted(async () => {
  try {
    fill(await outreachApi.stats())
  } catch (e: any) {
    error.value = e?.response?.data?.message || 'Could not load'
  }
})
</script>
