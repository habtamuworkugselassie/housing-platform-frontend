<template>
  <footer class="mt-8 border-t border-admin-line/10 pt-3 text-xs text-admin-subtle" data-testid="admin-version">
    <span>{{ $t('admin.version.frontend') }} <span class="font-semibold text-admin-muted" :title="commitTitle(frontend.commit, frontend.builtAt)">{{ label(frontend.version) }}</span></span>
    <span class="mx-2">·</span>
    <span>{{ $t('admin.version.backend') }} <span class="font-semibold text-admin-muted" :title="commitTitle(backend?.commit, backend?.builtAt)" data-testid="backend-version">{{ backend ? label(backend.version) : '—' }}</span></span>
  </footer>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import api from '@/shared/api/client'

interface VersionInfo {
  version: string
  commit?: string
  builtAt?: string
}

/** Baked in by the deploy workflow; a local build says "dev". */
const frontend: VersionInfo = {
  version: import.meta.env.VITE_APP_VERSION || 'dev',
  commit: import.meta.env.VITE_GIT_SHA || '',
  builtAt: import.meta.env.VITE_BUILD_TIME || ''
}
const backend = ref<VersionInfo | null>(null)

const label = (v: string) => (/^\d/.test(v) ? `v${v}` : v)
const commitTitle = (commit?: string, builtAt?: string) => [commit ? commit.slice(0, 7) : '', builtAt || ''].filter(Boolean).join(' · ') || undefined

onMounted(async () => {
  try {
    backend.value = (await api.get<VersionInfo>('/public/version')).data
  } catch {
    backend.value = null // the footer is information only: never an error on the page
  }
})
</script>
