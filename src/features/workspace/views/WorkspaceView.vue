<template>
  <div class="min-h-screen bg-violet-50 py-8 px-4 text-gray-900 sm:px-6">
    <div class="mx-auto max-w-6xl space-y-6">
      <div class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
        <p class="text-xs font-semibold uppercase tracking-[0.2em] text-primary-700">{{ $t('workspace.eyebrow') }}</p>
        <h1 class="text-2xl font-extrabold tracking-tight sm:text-3xl">{{ $t('workspace.hello', { name: auth.user?.firstName || '' }) }}</h1>
        <p class="mt-1 text-sm text-gray-600">{{ $t('workspace.subtitle') }}</p>
      </div>

      <section v-for="g in groups" :key="g.key" data-testid="workspace-group">
        <h2 class="text-lg font-bold">{{ g.label }}</h2>
        <div class="mt-3 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <router-link v-for="i in g.items" :key="i.key" :to="localized(i.to)" class="hover-lift flex flex-col rounded-2xl border border-gray-200 bg-white p-4 hover:border-primary-300 sm:p-5" :data-testid="`ws-${i.key}`">
            <span class="material-icons !text-3xl text-primary-600" aria-hidden="true">{{ i.icon }}</span>
            <h3 class="mt-2 font-bold">{{ i.label }}</h3>
            <p class="mt-1 hidden text-sm text-gray-500 sm:block">{{ i.text }}</p>
          </router-link>
        </div>
      </section>

      <section v-if="!groups.length" class="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
        <p class="font-semibold">{{ $t('workspace.emptyTitle') }}</p>
        <p class="mt-1 text-sm text-gray-500">{{ $t('workspace.emptyText') }}</p>
        <router-link :to="localized('/register-company')" class="mt-4 inline-block rounded-full bg-primary-600 px-5 py-2.5 text-sm font-bold text-white">{{ $t('directory.listYourCompany') }}</router-link>
      </section>

      <section class="rounded-2xl border border-gray-200 bg-white p-5 text-sm sm:p-6">
        <h2 class="font-bold">{{ $t('workspace.accountTitle') }}</h2>
        <div class="mt-3 flex flex-wrap gap-2">
          <router-link :to="localized('/profile')" class="rounded-full border border-gray-300 px-4 py-2 font-semibold hover:bg-gray-50">{{ $t('common.profile') }}</router-link>
          <router-link :to="localized('/dashboard')" class="rounded-full border border-gray-300 px-4 py-2 font-semibold hover:bg-gray-50">{{ $t('nav.dashboard') }}</router-link>
          <router-link v-if="auth.isAdmin" :to="localized('/admin')" class="rounded-full border border-gray-300 px-4 py-2 font-semibold hover:bg-gray-50">{{ $t('nav.adminPortal') }}</router-link>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/features/auth'
import { useDynamicSeo } from '@/shared/composables/useDynamicSeo'
import { workspaceGroups } from '../workspaceSections'

const { t, locale } = useI18n()
const route = useRoute()
const auth = useAuthStore()
const groups = computed(() => workspaceGroups(auth, t))
useDynamicSeo(computed(() => ({ title: `${t('workspace.title')} - Ethio Build Connect`, description: t('workspace.subtitle'), pagePath: route.path })))
function localized(p) {
  return `${locale.value === 'am' ? '/am' : ''}${p}`
}
</script>
