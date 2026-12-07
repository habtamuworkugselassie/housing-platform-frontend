<template>
  <div class="min-h-screen bg-violet-50 text-gray-900">
    <div class="mx-auto flex max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <!-- Sidebar (desktop) -->
      <aside class="hidden w-60 shrink-0 lg:block" data-testid="workspace-sidebar">
        <nav class="sticky top-24 space-y-5 rounded-2xl border border-gray-200 bg-white p-3 shadow-sm" :aria-label="$t('workspace.title')">
          <div v-for="g in sections" :key="g.key" class="space-y-0.5">
            <p v-if="g.label" class="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-gray-400">{{ g.label }}</p>
            <router-link
              v-for="i in g.items"
              :key="i.key"
              :to="localized(i.to)"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors"
              :class="i.key === active ? 'bg-primary-50 text-primary-800' : 'text-gray-700 hover:bg-gray-50 hover:text-primary-700'"
              :data-testid="`side-${i.key}`"
            >
              <span class="material-icons !text-[20px]" :class="i.key === active ? 'text-primary-600' : 'text-gray-400'" aria-hidden="true">{{ i.icon }}</span>
              <span class="truncate">{{ i.label }}</span>
              <span v-if="badges[i.key]" class="ml-auto rounded-full bg-primary-600 px-2 py-0.5 text-[11px] font-bold text-white">{{ badges[i.key] }}</span>
            </router-link>
          </div>
        </nav>
      </aside>

      <div class="min-w-0 flex-1 space-y-6">
        <!-- Chip nav (phone and tablet) -->
        <nav class="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:hidden" :aria-label="$t('workspace.title')" data-testid="workspace-chips">
          <router-link v-for="i in flat" :key="i.key" :to="localized(i.to)" class="shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold" :class="i.key === active ? 'bg-primary-600 text-white' : 'border border-gray-300 bg-white text-gray-700'">
            <span class="material-icons me-1 align-[-3px] !text-[16px]" aria-hidden="true">{{ i.icon }}</span>{{ i.label }}<span v-if="badges[i.key]" class="ms-1 rounded-full bg-white/90 px-1.5 text-[10px] font-bold text-primary-700">{{ badges[i.key] }}</span>
          </router-link>
        </nav>
        <slot />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/features/auth'
import { workspaceGroups } from '../workspaceSections'

/**
 * The company workspace shell: a sidebar on desktop and a chip row on phones, like the admin
 * portal but on the public site's light theme. `badges` puts a count beside a section key.
 */
const props = defineProps({ active: { type: String, default: 'overview' }, badges: { type: Object, default: () => ({}) } })
const { t, locale } = useI18n()
const auth = useAuthStore()

const sections = computed(() => {
  const overview = { key: 'overview', items: [{ key: 'overview', to: '/workspace', icon: 'dashboard', label: t('workspace.overview') }] }
  const groups = workspaceGroups(auth, t)
  const company = {
    key: 'profile',
    label: t('workspace.groups.company'),
    items: [{ key: 'companyProfile', to: '/exhibitor', icon: 'badge', label: t('workspace.companyProfile') }]
  }
  const list = [overview, ...groups]
  if (auth.user?.organizationId) {
    // "Company profile" is the exhibitor portal; drop the duplicate tile under its old name.
    const existing = list.find((g) => g.key === 'company')
    if (existing) existing.items = [company.items[0], ...existing.items.filter((i) => i.key !== 'exhibitor')]
    else list.push(company)
  }
  return list
})
const flat = computed(() => sections.value.flatMap((g) => g.items))
void props
function localized(p) {
  return `${locale.value === 'am' ? '/am' : ''}${p}`
}
</script>
