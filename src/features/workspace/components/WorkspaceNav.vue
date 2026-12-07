<template>
  <div class="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
    <div>
      <router-link :to="localized('/workspace')" class="text-xs font-semibold uppercase tracking-[0.2em] text-primary-700 hover:underline">{{ $t('workspace.title') }}</router-link>
      <h1 class="text-2xl font-extrabold tracking-tight sm:text-3xl">{{ title }}</h1>
      <p v-if="subtitle" class="mt-1 text-sm text-gray-600">{{ subtitle }}</p>
    </div>
    <slot name="aside" />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/features/auth'
import { workspaceGroups } from '../workspaceSections'

/** Page header inside the company portal; the shell (WorkspaceLayout) carries the navigation. */
const props = defineProps({ active: { type: String, required: true }, title: { type: String, default: '' }, subtitle: { type: String, default: '' } })
const { t, locale } = useI18n()
const auth = useAuthStore()
const items = computed(() => workspaceGroups(auth, t).flatMap((g) => g.items))
const title = computed(() => props.title || items.value.find((i) => i.key === props.active)?.label || t('workspace.title'))
function localized(p) {
  return `${locale.value === 'am' ? '/am' : ''}${p}`
}
</script>
