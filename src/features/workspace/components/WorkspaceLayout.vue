<template>
  <div class="min-h-screen bg-violet-50 text-gray-900">
    <div class="mx-auto flex max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <!-- Sidebar (desktop) -->
      <aside class="hidden w-64 shrink-0 lg:block" data-testid="workspace-sidebar">
        <nav class="sticky top-24 space-y-5 rounded-2xl border border-gray-200 bg-white p-3 shadow-sm" :aria-label="$t('workspace.title')">
          <router-link :to="localized('/workspace')" class="flex items-center gap-3 rounded-lg px-3 py-2" data-testid="side-company">
            <span class="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
              <img v-if="store.org?.logoUrl" :src="mediaUrl(store.org.logoUrl)" :alt="store.org.name" class="h-full w-full object-contain" />
              <span v-else class="material-icons !text-[20px] text-gray-300" aria-hidden="true">storefront</span>
            </span>
            <span class="min-w-0">
              <span class="block truncate text-sm font-bold">{{ store.org?.name || $t('workspace.title') }}</span>
              <span class="block truncate text-[11px] text-gray-500">{{ kindLabel }}</span>
            </span>
          </router-link>
          <div class="space-y-0.5">
            <router-link :to="localized('/workspace')" class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors" :class="active === 'overview' ? 'bg-primary-50 text-primary-800' : 'text-gray-700 hover:bg-gray-50 hover:text-primary-700'" data-testid="side-overview">
              <span class="material-icons !text-[20px]" :class="active === 'overview' ? 'text-primary-600' : 'text-gray-400'" aria-hidden="true">dashboard</span>
              <span>{{ $t('workspace.overview') }}</span>
            </router-link>
          </div>
          <div v-for="g in groups" :key="g.key" class="space-y-0.5">
            <p class="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-gray-400">{{ g.label }}</p>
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
          <div class="border-t border-gray-100 pt-3">
            <button type="button" class="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 hover:text-red-700" data-testid="side-logout" @click="logout">
              <span class="material-icons !text-[20px] text-gray-400" aria-hidden="true">logout</span>{{ $t('nav.logout') }}
            </button>
          </div>
        </nav>
      </aside>

      <div class="min-w-0 flex-1 space-y-6">
        <!-- Chip nav (phone and tablet) -->
        <nav class="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:hidden" :aria-label="$t('workspace.title')" data-testid="workspace-chips">
          <router-link :to="localized('/workspace')" class="shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold" :class="active === 'overview' ? 'bg-primary-600 text-white' : 'border border-gray-300 bg-white text-gray-700'">
            <span class="material-icons me-1 align-[-3px] !text-[16px]" aria-hidden="true">dashboard</span>{{ $t('workspace.overview') }}
          </router-link>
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
import { computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/features/auth'
import { mediaUrl } from '@/shared/api/client'
import { workspaceGroups } from '../workspaceSections'
import { useWorkspaceOrgStore } from '../useWorkspaceOrg'

/**
 * The company portal shell: a sidebar on desktop and a chip row on phones, like the admin
 * portal but on the public site's light theme. Sections depend on the organization type and
 * the account's roles; `badges` puts a count beside a section key.
 */
const props = defineProps({ active: { type: String, default: 'overview' }, badges: { type: Object, default: () => ({}) } })
const { t, locale } = useI18n()
const auth = useAuthStore()
const router = useRouter()
const store = useWorkspaceOrgStore()

const groups = computed(() => workspaceGroups(auth, t, store.org?.type || null))
const flat = computed(() => groups.value.flatMap((g) => g.items))
const kindLabel = computed(() => (store.org?.type ? t(`tender.orgType.${store.org.type}`) : t('workspace.subtitleShort')))
void props
function localized(p) {
  return `${locale.value === 'am' ? '/am' : ''}${p}`
}
async function logout() {
  await auth.logout()
  store.reset()
  router.push('/')
}
onMounted(() => {
  if (auth.user?.organizationId) store.load()
})
</script>
