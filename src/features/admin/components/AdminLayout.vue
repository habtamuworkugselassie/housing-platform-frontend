<template>
  <div class="admin-shell min-h-screen bg-admin-bg text-admin-fg flex" :data-theme="theme">
    <!-- Sidebar -->
    <aside
      :class="[
        'fixed inset-y-0 left-0 z-50 w-64 bg-admin-surface border-r border-admin-line/10 transform transition-transform duration-300 ease-in-out',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full',
        'lg:translate-x-0 lg:static lg:inset-0'
      ]"
    >
      <div class="flex flex-col h-full">
        <!-- Logo/Brand -->
        <div class="flex items-center justify-between h-16 px-6 border-b border-admin-line/10">
          <div class="flex items-center">
            <img
              src="/images/branding/ethio-build-connect-wordmark.png"
              alt="Ethio Build Connect"
              class="flex-shrink-0 h-9 w-auto object-contain admin-wordmark"
            />
            <span class="ml-3 text-xl font-semibold text-admin-fg">{{ $t('admin.portalTitle') }}</span>
          </div>
          <button
            @click="sidebarOpen = false"
            class="lg:hidden text-admin-subtle hover:text-primary-400"
          >
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <!-- Navigation -->
        <nav class="flex-1 px-4 py-4 space-y-5 overflow-y-auto" aria-label="Admin">
          <div v-for="group in navGroups" :key="group.key" class="space-y-0.5">
            <p class="px-4 pb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-admin-subtle">{{ group.label }}</p>
            <router-link
              v-for="item in group.items"
              :key="item.path"
              :to="item.path"
              :class="[
                'flex items-center px-4 py-2.5 text-sm font-medium rounded-lg transition-colors',
                isActive(item.path)
                  ? 'bg-admin-nav/20 text-admin-fg border border-admin-line/15'
                  : 'text-admin-muted hover:bg-admin-nav/20 hover:text-primary-400'
              ]"
              @click="sidebarOpen = false"
            >
              <svg class="w-5 h-5 mr-3 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="item.iconPath" />
              </svg>
              <span class="truncate">{{ item.name }}</span>
              <span
                v-if="item.badge"
                class="ml-auto px-2 py-0.5 text-xs font-medium bg-red-500/30 text-admin-danger rounded-full"
              >
                {{ item.badge }}
              </span>
            </router-link>
          </div>
        </nav>


      </div>
    </aside>

    <!-- Main Content -->
    <div class="flex-1 min-w-0 flex flex-col lg:ml-0">
      <!-- Top Bar -->
      <header class="bg-admin-surface border-b border-admin-line/10 h-16 flex items-center justify-between px-4 lg:px-6">
        <button
          @click="sidebarOpen = !sidebarOpen"
          class="lg:hidden text-admin-subtle hover:text-primary-400"
        >
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <div class="flex-1 flex items-center justify-end space-x-4">
          <!-- Back to the public site -->
          <a href="/" target="_blank" rel="noopener" class="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-admin-line/20 px-3 py-1.5 text-xs font-semibold text-admin-muted hover:bg-admin-nav/20 hover:text-primary-400">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
            {{ $t('admin.viewSite') }}
          </a>
          <LocaleSwitcher />

          <!-- Notifications, as in the workspace: what waits in the portal, then what the platform
               told this account; choosing one goes to the page where it is dealt with. -->
          <NotificationBell tone="admin" within="/admin" :waiting="waiting" :empty-text="tr('Nothing new. What needs an admin appears here.')" />

          <!-- Theme Toggle -->
          <button
            @click="toggleTheme"
            class="p-2 text-admin-subtle hover:text-primary-400"
            :title="isDark() ? $t('admin.theme.switchToLight') : $t('admin.theme.switchToDark')"
            :aria-label="isDark() ? $t('admin.theme.switchToLight') : $t('admin.theme.switchToDark')"
          >
            <!-- Moon: shown in dark, click switches to light -->
            <svg v-if="isDark()" class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
            </svg>
            <!-- Sun: shown in light, click switches to dark -->
            <svg v-else class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          </button>

          <!-- User Profile Dropdown -->
          <div class="pl-4 border-l border-admin-line/10">
            <UserDropdown :showName="false" avatarClass="w-8 h-8 sm:w-10 sm:h-10 text-admin-accent-fg bg-admin-accent" />
          </div>
        </div>
      </header>

      <!-- Page Content -->
      <main class="flex-1 min-w-0 overflow-y-auto bg-admin-bg text-admin-fg p-4 lg:p-6">
        <slot />
        <AdminVersionFooter />
      </main>
    </div>

    <!-- Overlay for mobile -->
    <div
      v-if="sidebarOpen"
      @click="sidebarOpen = false"
      class="fixed inset-0 bg-admin-nav/70 z-40 lg:hidden"
    ></div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { stripLocale } from '@/i18n/localeRoutes'
import { useI18n } from 'vue-i18n'
import LocaleSwitcher from '@/shared/components/LocaleSwitcher.vue'
import AdminVersionFooter from './AdminVersionFooter.vue'
import { useAuthStore } from '@/features/auth'
import { useAdmin, adminBadgesChanged } from '../composables/useAdmin'
import { useAdminTheme } from '../composables/useAdminTheme'
import UserDropdown from '@/shared/components/UserDropdown.vue'
import { enquiryApi } from '@/features/enquiry/api/enquiry.api'
import api from '@/shared/api/client'
import NotificationBell from '@/shared/components/NotificationBell.vue'
import { documentsApi } from '@/features/property/api/documents.api'
import { verificationApi } from '@/features/property/api/verification.api'
import { companyTinApi } from '@/features/workspace/api/companyTin.api'
import { canSeeFinance } from '@/features/workspace/accountHome'
import { tr } from '@/i18n/autoText'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const { theme, isDark, toggleTheme } = useAdminTheme()

const sidebarOpen = ref(false)
const { stats, loadStats } = useAdmin()
const pendingApprovals = computed(() => stats.value?.pendingApprovals ?? 0)
const newEnquiries = ref(0)
const openReports = ref(0)
const pendingDocuments = ref(0)
const waitingVerifications = ref(0)
const waitingTinChanges = ref(0)
// What the bell lists: each thing that waits for an admin, with the page it is dealt with on.
const waiting = computed(() => [
  { key: 'organizations', label: tr('Organizations to approve'), count: pendingApprovals.value, to: '/admin/organizations' },
  { key: 'enquiries', label: tr('New enquiries'), count: newEnquiries.value, to: '/admin/enquiries' },
  { key: 'tinChanges', label: tr('TIN changes to review'), count: waitingTinChanges.value, to: '/admin/organization-tin-changes' },
  { key: 'verifications', label: tr('Properties to verify'), count: waitingVerifications.value, to: '/admin/property-verifications' },
  { key: 'documents', label: tr('Property documents to review'), count: pendingDocuments.value, to: '/admin/property-documents' },
  { key: 'reports', label: tr('Reported content to review'), count: openReports.value, to: '/admin/reports' }
])
async function loadBadges() {
  if (!authStore.isAdmin) return
  companyTinApi
    .adminCount()
    .then((n) => (waitingTinChanges.value = n))
    .catch(() => (waitingTinChanges.value = 0))
  verificationApi
    .adminCount()
    .then((n) => (waitingVerifications.value = n))
    .catch(() => (waitingVerifications.value = 0))
  documentsApi
    .adminList({ status: 'PENDING', page: 0, size: 1 })
    .then((r) => (pendingDocuments.value = r?.totalElements || 0))
    .catch(() => (pendingDocuments.value = 0))
  api.get('/admin/reports/count').then((r) => (openReports.value = r.data?.openCount || 0)).catch(() => (openReports.value = 0))
  try {
    newEnquiries.value = await enquiryApi.adminCountNew()
  } catch {
    newEnquiries.value = 0
  }
}
onMounted(loadBadges)
// A screen inside the layout approved an organization, answered an enquiry or resolved a report:
// the counts in the menu are read again.
watch(adminBadgesChanged, () => {
  if (!authStore.isAdmin) return
  loadBadges()
  loadStats()
})

const isActive = (path) => {
  const current = stripLocale(route.path)
  return current === path || current.startsWith(path + '/')
}

// Navigation, grouped by workflow. The expo group follows the funnel: outreach -> leads ->
// reservations -> exhibitors & sponsors -> visitors.
// A finance admin sees the books and nothing else; an admin who is neither finance nor the owner
// does not see the books.
const financeOnly = computed(() => !authStore.isAdmin && authStore.hasRole('FINANCE_ADMIN'))
const navGroups = computed(() =>
  allNavGroups.value
    // finance: the books only. financeToo: every admin, and a finance admin as well.
    .map((g) => ({ ...g, items: g.items.filter((i) => (i.finance ? canSeeFinance(authStore) : i.financeToo || !financeOnly.value)) }))
    .filter((g) => g.items.length)
)
const allNavGroups = computed(() => [
  {
    key: 'overview',
    label: t('admin.navGroups.overview'),
    items: [
      { name: t('admin.nav.dashboard'), path: '/admin', badge: null, iconPath: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' }
    ]
  },
  {
    key: 'expo',
    label: t('admin.navGroups.expo'),
    items: [
      { name: t('admin.nav.outreach'), path: '/admin/outreach', badge: null, iconPath: 'M12 19l9 2-9-18-9 18 9-2zm0 0v-8' },
      { name: t('admin.nav.leads'), path: '/admin/exhibition-interests', badge: null, iconPath: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4' },
      { name: t('admin.nav.reservations'), path: '/admin/sponsorship-reservations', badge: null, iconPath: 'M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z' },
      { name: t('admin.nav.sponsors'), path: '/admin/sponsorships', badge: null, iconPath: 'M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z' },
      { name: t('admin.nav.visitors'), path: '/admin/visitors', badge: null, iconPath: 'M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z' }
    ]
  },
  {
    key: 'marketplace',
    label: t('admin.navGroups.marketplace'),
    items: [
      { name: t('admin.nav.organizations'), path: '/admin/organizations', badge: pendingApprovals.value > 0 ? pendingApprovals.value : null, iconPath: 'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4' },
      { name: t('admin.nav.enquiries'), path: '/admin/enquiries', badge: newEnquiries.value > 0 ? newEnquiries.value : null, iconPath: 'M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z' },
      { name: t('admin.nav.properties'), path: '/admin/properties', badge: null, iconPath: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' },
      { name: t('admin.nav.buildings'), path: '/admin/buildings', badge: null, iconPath: 'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4' },
      { name: t('admin.nav.propertyDocuments'), path: '/admin/property-documents', badge: null, iconPath: 'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z' },
      { name: tr('Property verification'), path: '/admin/property-verifications', badge: waitingVerifications.value > 0 ? waitingVerifications.value : null, iconPath: 'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z' },
      { name: tr('TIN changes'), path: '/admin/organization-tin-changes', badge: waitingTinChanges.value > 0 ? waitingTinChanges.value : null, iconPath: 'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z' },
      { name: tr('Company join requests'), path: '/admin/join-requests', badge: null, iconPath: 'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z' },
      { name: t('admin.nav.construction'), path: '/admin/construction', badge: null, iconPath: 'M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10' },
      { name: t('admin.nav.market'), path: '/admin/marketplace', badge: null, iconPath: 'M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z' },
      { name: t('admin.nav.purchaseOrders'), path: '/admin/purchase-orders', badge: null, iconPath: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h4m-4 4h4m-6-4h.01M9 16h.01' }
    ]
  },
  {
    key: 'finance',
    label: t('admin.navGroups.finance'),
    items: [
      { name: tr('Ledger'), path: '/admin/ledger', finance: true, badge: null, iconPath: 'M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z' },
      // Money owed back to buyers, and the disputes that decide it: finance work, not marketplace
      // moderation (docs/BOUNDARIES.md). Open to every admin and to a finance admin.
      { name: t('sales.admin.nav'), path: '/admin/refunds', financeToo: true, badge: null, iconPath: 'M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6' },
      { name: t('admin.nav.banking'), path: '/admin/banking', badge: null, iconPath: 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z' },
      { name: t('admin.nav.loans'), path: '/admin/loans', badge: null, iconPath: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z' }
    ]
  },
  {
    key: 'media',
    label: t('admin.navGroups.media'),
    items: [
      { name: t('admin.nav.liveBroadcasts'), path: '/admin/live-broadcasts', badge: null, iconPath: 'M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z' },
      { name: t('admin.nav.videoFeedback'), path: '/admin/video-feedback', badge: null, iconPath: 'M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z' },
      // Moderation, like the two above: what people reported, from the site and the apps.
      { name: tr('Reported content'), path: '/admin/reports', badge: openReports.value > 0 ? openReports.value : null, iconPath: 'M3 3v18m0-16h13l-2 4 2 4H3' }
    ]
  },
  {
    key: 'system',
    label: t('admin.navGroups.system'),
    items: [
      { name: t('admin.nav.users'), path: '/admin/users', badge: null, iconPath: 'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z' },
      { name: t('admin.nav.settings'), path: '/admin/settings', badge: null, iconPath: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z' },
      { name: t('admin.nav.seedData'), path: '/admin/seed-data', badge: null, iconPath: 'M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4' }
    ]
  }
])

onMounted(() => {
  if (authStore.isAdmin) loadStats()
})
</script>
