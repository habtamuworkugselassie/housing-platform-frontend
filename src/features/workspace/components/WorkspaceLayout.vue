<template>
  <div class="admin-shell portal-shell flex min-h-screen bg-admin-bg text-admin-fg" data-theme="light">
    <!-- Sidebar: fixed drawer on phones and tablets, static column on desktop -->
    <aside
      :class="[
        'fixed inset-y-0 left-0 z-50 w-72 transform border-r border-admin-line/10 bg-admin-surface transition-transform duration-300 ease-in-out',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full',
        'lg:static lg:inset-0 lg:w-64 lg:translate-x-0'
      ]"
      data-testid="workspace-sidebar"
    >
      <div class="flex h-full flex-col">
        <div class="flex h-16 items-center justify-between border-b border-admin-line/10 px-5">
          <div class="flex min-w-0 items-center gap-3">
            <img src="/images/branding/ethio-build-connect-wordmark.png" alt="Ethio Build Connect" class="admin-wordmark h-9 w-auto shrink-0 object-contain" />
            <span class="truncate text-lg font-semibold text-admin-fg">{{ $t('workspace.portalTitle') }}</span>
          </div>
          <button type="button" class="text-admin-subtle hover:text-primary-600 lg:hidden" :aria-label="$t('common.close')" @click="sidebarOpen = false">
            <span class="material-icons" aria-hidden="true">close</span>
          </button>
        </div>

        <!-- Company -->
        <router-link :to="localized('/workspace')" class="flex items-center gap-3 border-b border-admin-line/10 px-5 py-3" data-testid="side-company" @click="sidebarOpen = false">
          <span class="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-admin-line/15 bg-admin-raised/60">
            <img v-if="store.org?.logoUrl" :src="mediaUrl(store.org.logoUrl)" :alt="store.org.name" class="h-full w-full object-contain" />
            <span v-else class="material-icons !text-[20px] text-admin-subtle" aria-hidden="true">storefront</span>
          </span>
          <span class="min-w-0">
            <span class="block truncate text-sm font-bold text-admin-fg">{{ store.org?.name || $t('workspace.title') }}</span>
            <span class="block truncate text-[11px] text-admin-subtle">{{ kindLabel }}</span>
          </span>
        </router-link>

        <nav class="flex-1 space-y-5 overflow-y-auto px-4 py-4" :aria-label="$t('workspace.title')">
          <div class="space-y-0.5">
            <p class="px-4 pb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-admin-subtle">{{ $t('workspace.overview') }}</p>
            <router-link :to="localized('/workspace')" :class="linkCls(active === 'overview')" data-testid="side-overview" @click="sidebarOpen = false">
              <span class="material-icons mr-3 !text-[20px]" aria-hidden="true">dashboard</span>
              <span class="truncate">{{ $t('workspace.overview') }}</span>
            </router-link>
          </div>
          <div v-for="g in groups" :key="g.key" class="space-y-0.5">
            <p class="px-4 pb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-admin-subtle">{{ g.label }}</p>
            <router-link v-for="i in g.items" :key="i.key" :to="localized(i.to)" :class="linkCls(i.key === active)" :data-testid="`side-${i.key}`" @click="sidebarOpen = false">
              <span class="material-icons mr-3 !text-[20px]" aria-hidden="true">{{ i.icon }}</span>
              <span class="truncate">{{ i.label }}</span>
              <span v-if="badges[i.key]" class="ml-auto rounded-full bg-red-500/30 px-2 py-0.5 text-xs font-medium text-admin-danger">{{ badges[i.key] }}</span>
            </router-link>
          </div>
        </nav>

        <div class="border-t border-admin-line/10 px-4 py-3">
          <button type="button" class="flex w-full items-center rounded-lg px-4 py-2.5 text-sm font-medium text-admin-muted hover:bg-admin-nav/20 hover:text-primary-600" data-testid="side-logout" @click="logout">
            <span class="material-icons mr-3 !text-[20px]" aria-hidden="true">logout</span>{{ $t('nav.logout') }}
          </button>
        </div>
      </div>
    </aside>

    <!-- Main -->
    <div class="flex min-w-0 flex-1 flex-col">
      <header class="flex h-16 items-center justify-between border-b border-admin-line/10 bg-admin-surface px-4 lg:px-6">
        <button type="button" class="text-admin-subtle hover:text-primary-600 lg:hidden" :aria-label="$t('workspace.menu')" data-testid="portal-menu" @click="sidebarOpen = !sidebarOpen">
          <span class="material-icons" aria-hidden="true">menu</span>
        </button>
        <p class="hidden truncate text-sm font-semibold text-admin-muted lg:block">{{ activeLabel }}</p>
        <div class="flex flex-1 items-center justify-end space-x-4">
          <!-- The company's public page opens as a pop-up over the workspace, not in another tab. -->
          <router-link v-if="store.org" :to="companyPath(store.org)" class="hidden items-center gap-1.5 rounded-lg border border-admin-line/20 px-3 py-1.5 text-xs font-semibold text-admin-muted hover:bg-admin-nav/20 hover:text-primary-600 sm:inline-flex" data-testid="view-public-profile">
            <span class="material-icons !text-[16px]" aria-hidden="true">visibility</span>{{ $t('exhibitor.viewPublic') }}
          </router-link>
          <a v-else href="/" target="_blank" rel="noopener" class="hidden items-center gap-1.5 rounded-lg border border-admin-line/20 px-3 py-1.5 text-xs font-semibold text-admin-muted hover:bg-admin-nav/20 hover:text-primary-600 sm:inline-flex">
            <span class="material-icons !text-[16px]" aria-hidden="true">open_in_new</span>{{ $t('admin.viewSite') }}
          </a>
          <LocaleSwitcher />
          <!-- What the platform told this account, and what the workspace counts as waiting. -->
          <NotificationBell :attention="badgeTotal" :attention-to="localized('/workspace')" />
          <div class="border-l border-admin-line/10 pl-4">
            <UserDropdown :showName="false" avatarClass="w-8 h-8 sm:w-10 sm:h-10 text-admin-accent-fg bg-admin-accent" />
          </div>
        </div>
      </header>

      <main class="min-w-0 flex-1 overflow-y-auto" :class="tone === 'dark' ? 'portal-dark bg-amber-100 text-amber-800' : 'bg-admin-bg p-4 text-gray-900 lg:p-6'">
        <div :class="tone === 'dark' ? '' : 'mx-auto max-w-7xl space-y-6'">
          <!-- Waiting for the company admin to approve this account: browse only, nothing can be changed. -->
          <div v-if="pendingRequest" class="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900" data-testid="pending-membership-banner">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <p class="min-w-0">
                <span class="font-semibold">{{ pendingMessage }}</span>
                You can look around the workspace but not make changes until the company's admin approves you.
              </p>
              <button type="button" class="shrink-0 rounded-lg border border-amber-400 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-60" :disabled="withdrawing" data-testid="withdraw-join" @click="withdraw">
                Withdraw request
              </button>
            </div>
          </div>
          <slot />
        </div>
      </main>
    </div>

    <div v-if="sidebarOpen" class="fixed inset-0 z-40 bg-admin-nav/70 lg:hidden" @click="sidebarOpen = false"></div>
  </div>
</template>

<script setup>
import { companyPath } from '@/shared/publicPaths'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/features/auth'
import { mediaUrl } from '@/shared/api/client'
import LocaleSwitcher from '@/shared/components/LocaleSwitcher.vue'
import UserDropdown from '@/shared/components/UserDropdown.vue'
import NotificationBell from '@/shared/components/NotificationBell.vue'
import { workspaceGroups } from '../workspaceSections'
import { useWorkspaceOrgStore } from '../useWorkspaceOrg'
import { joinRequestsApi } from '../api/joinRequests.api'
import { pendingJoinRequest as pendingRequest, loadPendingJoinRequest } from '../pendingMembership'
import { confirmDialog } from '@/shared/dialogs'
import { tr, trf } from '@/i18n/autoText'

/**
 * The company portal shell, built like the admin portal (same sidebar, top bar and light
 * theme tokens): a drawer on phones and tablets, a static sidebar on desktop. Sections depend
 * on the organization type and the account's roles; `badges` puts a count beside a section key.
 * Routes that render inside it set `hideLayout` so the public header and footer stay out.
 */
/** `tone: 'dark'` keeps a page's own dark canvas (older pages not yet restyled) under the portal chrome. */
const props = defineProps({ active: { type: String, default: 'overview' }, badges: { type: Object, default: () => ({}) }, tone: { type: String, default: 'light' } })
const { t, locale } = useI18n()
const auth = useAuthStore()
const router = useRouter()
const route = useRoute()
const store = useWorkspaceOrgStore()
const sidebarOpen = ref(false)
const tone = computed(() => props.tone)
const withdrawing = ref(false)
const pendingMessage = computed(() =>
  pendingRequest.value ? trf('Your request to join {{company}} is waiting for approval.', { company: pendingRequest.value.organizationName || '' }) : ''
)

async function withdraw() {
  if (!pendingRequest.value) return
  if (!(await confirmDialog(tr('Withdraw your request to join this company?')))) return
  withdrawing.value = true
  try {
    await joinRequestsApi.withdraw(pendingRequest.value.id)
    pendingRequest.value = null
    // The server made the account a buyer again with no company: take its new role, then let it
    // choose a role or another company.
    await auth.reloadAccount()
    router?.push(localized('/workspace/onboarding'))
  } finally {
    withdrawing.value = false
  }
}

const groups = computed(() => workspaceGroups(auth, t, store.org?.type || null))
const flat = computed(() => groups.value.flatMap((g) => g.items))
const kindLabel = computed(() => (store.org?.type ? t(`tender.orgType.${store.org.type}`) : t('workspace.subtitleShort')))
const activeLabel = computed(() => (props.active === 'overview' ? t('workspace.overview') : flat.value.find((i) => i.key === props.active)?.label || t('workspace.title')))
const badgeTotal = computed(() => Object.values(props.badges).reduce((s, n) => s + (Number(n) || 0), 0))

function linkCls(isActive) {
  return [
    'flex items-center rounded-lg px-4 py-2.5 text-sm font-medium transition-colors',
    isActive ? 'border border-admin-line/15 bg-admin-nav/20 text-admin-fg' : 'text-admin-muted hover:bg-admin-nav/20 hover:text-primary-600'
  ]
}
function localized(p) {
  return `${locale.value === 'am' ? '/am' : ''}${p}`
}
async function logout() {
  sidebarOpen.value = false
  await auth.logout()
  store.reset()
  router?.push('/')
}
// Pages are sometimes mounted without a router (unit tests); the drawer then just stays manual.
if (route) watch(() => route.fullPath, () => (sidebarOpen.value = false))
// Asked again when the tab comes back into view: an approval given meanwhile opens the workspace.
function recheckPending() {
  if (document.visibilityState === 'visible' && auth.user?.organizationId) loadPendingJoinRequest()
}
onMounted(() => {
  if (auth.user?.organizationId) {
    store.load()
    // Only an account linked to a company can have a pending request; ignore any failure.
    loadPendingJoinRequest()
  }
  document.addEventListener('visibilitychange', recheckPending)
})
onUnmounted(() => document.removeEventListener('visibilitychange', recheckPending))
</script>
