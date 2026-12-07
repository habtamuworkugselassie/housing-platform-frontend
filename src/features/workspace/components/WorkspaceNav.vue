<template>
  <div class="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <router-link :to="localized('/workspace')" class="text-xs font-semibold uppercase tracking-[0.2em] text-primary-700 hover:underline">{{ $t('workspace.title') }}</router-link>
        <h1 class="text-2xl font-extrabold tracking-tight sm:text-3xl">{{ title }}</h1>
        <p v-if="subtitle" class="mt-1 text-sm text-gray-600">{{ subtitle }}</p>
      </div>
      <slot name="aside" />
    </div>
    <nav class="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" :aria-label="$t('workspace.title')" data-testid="workspace-nav">
      <router-link v-for="n in items" :key="n.key" :to="localized(n.to)" class="shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold sm:text-sm" :class="n.key === active ? 'bg-primary-600 text-white' : 'border border-gray-300 text-gray-700 hover:bg-gray-50'">
        <span class="material-icons me-1 align-[-3px] !text-[16px]" aria-hidden="true">{{ n.icon }}</span>{{ n.label }}
      </router-link>
    </nav>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/features/auth'
import { workspaceGroups } from '../workspaceSections'

const props = defineProps({ active: { type: String, required: true }, title: { type: String, default: '' }, subtitle: { type: String, default: '' } })
const { t, locale } = useI18n()
const auth = useAuthStore()
const items = computed(() => workspaceGroups(auth, t).flatMap((g) => g.items))
const title = computed(() => props.title || items.value.find((i) => i.key === props.active)?.label || t('workspace.title'))
function localized(p) {
  return `${locale.value === 'am' ? '/am' : ''}${p}`
}
</script>
