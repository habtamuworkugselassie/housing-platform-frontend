<template>
  <AdminLayout>
    <div class="space-y-6">
      <!-- Page Header -->
      <div>
        <h1 class="text-2xl sm:text-3xl font-bold text-admin-fg">Dashboard</h1>
        <p class="mt-2 text-sm text-admin-subtle">{{ $t('admin.overviewSubtitle') }}</p>
      </div>

      <!-- Stats Cards -->
      <div class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <div class="bg-admin-surface border border-admin-line/10 rounded-lg p-6 hover:border-primary-400 hover:bg-admin-nav/10 transition-colors">
          <div class="flex items-center">
            <div class="flex-shrink-0 bg-blue-500/30 rounded-lg p-3">
              <svg class="w-6 h-6 text-blue-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </div>
            <div class="ml-4">
              <p class="text-sm font-medium text-admin-subtle">Total Users</p>
              <p class="text-2xl font-semibold text-admin-fg">{{ stats?.totalUsers || 0 }}</p>
            </div>
          </div>
        </div>

        <div class="bg-admin-surface border border-admin-line/10 rounded-lg p-6 hover:border-primary-400 hover:bg-admin-nav/10 transition-colors">
          <div class="flex items-center">
            <div class="flex-shrink-0 bg-green-500/30 rounded-lg p-3">
              <svg class="w-6 h-6 text-admin-ok" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
            <div class="ml-4">
              <p class="text-sm font-medium text-admin-subtle">Organizations</p>
              <p class="text-2xl font-semibold text-admin-fg">{{ stats?.totalOrganizations || 0 }}</p>
            </div>
          </div>
        </div>

        <div class="bg-admin-surface border border-admin-line/10 rounded-lg p-6 hover:border-primary-400 hover:bg-admin-nav/10 transition-colors">
          <div class="flex items-center">
            <div class="flex-shrink-0 bg-purple-500/30 rounded-lg p-3">
              <svg class="w-6 h-6 text-purple-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
            </div>
            <div class="ml-4">
              <p class="text-sm font-medium text-admin-subtle">Properties</p>
              <p class="text-2xl font-semibold text-admin-fg">{{ stats?.totalProperties || 0 }}</p>
            </div>
          </div>
        </div>

        <div class="bg-admin-surface border border-admin-line/10 rounded-lg p-6 hover:border-primary-400 hover:bg-admin-nav/10 transition-colors">
          <div class="flex items-center">
            <div class="flex-shrink-0 bg-admin-nav/30 rounded-lg p-3">
              <svg class="w-6 h-6 text-admin-fg" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div class="ml-4">
              <p class="text-sm font-medium text-admin-subtle">Pending Approvals</p>
              <p class="text-2xl font-semibold text-admin-fg">{{ stats?.pendingApprovals || 0 }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- What is waiting for someone: money owed back, disputes, and reported content -->
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-3" data-testid="waiting">
        <router-link
          v-for="w in waiting"
          :key="w.key"
          :to="w.to"
          class="flex items-center justify-between rounded-lg border bg-admin-surface p-5 transition-colors hover:border-primary-400 hover:bg-admin-nav/10"
          :class="w.count ? 'border-gold-400/60' : 'border-admin-line/10'"
          :data-testid="`waiting-${w.key}`"
        >
          <div>
            <p class="text-sm font-medium text-admin-subtle">{{ w.label }}</p>
            <p class="mt-1 text-xs text-admin-faint">{{ w.where }}</p>
          </div>
          <p class="text-3xl font-bold" :class="w.count ? 'text-admin-fg' : 'text-admin-faint'">{{ w.count ?? '—' }}</p>
        </router-link>
      </div>

      <!-- Charts Row -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Activity Chart -->
        <div class="bg-admin-surface border border-admin-line/10 rounded-lg p-6 hover:border-primary-400 hover:bg-admin-nav/10 transition-colors">
          <h3 class="text-lg font-semibold text-admin-fg mb-4">Recent Activity</h3>
          <div class="space-y-4">
            <div
              v-for="activity in recentActivity"
              :key="activity.id"
              class="flex items-start space-x-3"
            >
              <div class="flex-shrink-0 w-2 h-2 bg-violet-950 rounded-full mt-2"></div>
              <div class="flex-1 min-w-0">
                <p class="text-sm text-admin-fg">{{ activity.description }}</p>
                <p class="text-xs text-admin-faint mt-1">{{ formatTime(activity.timestamp) }}</p>
              </div>
            </div>
            <div v-if="recentActivity.length === 0" class="text-center py-8 text-admin-faint">
              No recent activity
            </div>
          </div>
        </div>

        <!-- Quick Actions -->
        <div class="bg-admin-surface border border-admin-line/10 rounded-lg p-6 hover:border-primary-400 hover:bg-admin-nav/10 transition-colors">
          <h3 class="text-lg font-semibold text-admin-fg mb-4">Quick Actions</h3>
          <div class="grid grid-cols-2 gap-4">
            <router-link
              to="/admin/organizations"
              class="p-4 border-2 border-admin-line/10 rounded-lg hover:border-primary-400 hover:bg-admin-nav/20 transition-colors text-admin-fg"
            >
              <div class="text-center">
                <svg class="w-8 h-8 text-admin-fg mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p class="text-sm font-medium text-admin-fg">Approve Organizations</p>
              </div>
            </router-link>

            <router-link
              to="/admin/users"
              class="p-4 border-2 border-admin-line/10 rounded-lg hover:border-primary-400 hover:bg-admin-nav/20 transition-colors text-admin-fg"
            >
              <div class="text-center">
                <svg class="w-8 h-8 text-admin-fg mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
                <p class="text-sm font-medium text-admin-fg">Manage Users</p>
              </div>
            </router-link>

            <router-link
              to="/admin/properties"
              class="p-4 border-2 border-admin-line/10 rounded-lg hover:border-primary-400 hover:bg-admin-nav/20 transition-colors text-admin-fg"
            >
              <div class="text-center">
                <svg class="w-8 h-8 text-admin-fg mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
                <p class="text-sm font-medium text-admin-fg">Manage Properties</p>
              </div>
            </router-link>

            <router-link
              to="/admin/sponsorships"
              class="p-4 border-2 border-admin-line/10 rounded-lg hover:border-primary-400 hover:bg-admin-nav/20 transition-colors text-admin-fg"
            >
              <div class="text-center">
                <svg class="w-8 h-8 text-admin-fg mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                </svg>
                <p class="text-sm font-medium text-admin-fg">Sponsorships</p>
              </div>
            </router-link>
          </div>
        </div>
      </div>

      <!-- Additional Stats -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div class="bg-admin-surface border border-admin-line/10 rounded-lg p-6 hover:border-primary-400 hover:bg-admin-nav/10 transition-colors">
          <h3 class="text-lg font-semibold text-admin-fg mb-4">Buildings</h3>
          <p class="text-3xl font-bold text-admin-fg">{{ stats?.totalBuildings || 0 }}</p>
        </div>

        <div class="bg-admin-surface border border-admin-line/10 rounded-lg p-6 hover:border-primary-400 hover:bg-admin-nav/10 transition-colors">
          <h3 class="text-lg font-semibold text-admin-fg mb-4">Construction Projects</h3>
          <p class="text-3xl font-bold text-admin-fg">{{ stats?.totalProjects || 0 }}</p>
        </div>

        <div class="bg-admin-surface border border-admin-line/10 rounded-lg p-6 hover:border-primary-400 hover:bg-admin-nav/10 transition-colors">
          <h3 class="text-lg font-semibold text-admin-fg mb-4">Loan Applications</h3>
          <p class="text-3xl font-bold text-admin-fg">{{ stats?.totalLoanApplications || 0 }}</p>
        </div>
      </div>
    </div>
  </AdminLayout>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import AdminLayout from '../components/AdminLayout.vue'
import { useAdmin } from '../composables/useAdmin'
import api from '@/shared/api/client'
import { salesAdminApi } from '@/features/sales/sales.api'
import { tr, trf } from '@/i18n/autoText'

const admin = useAdmin()
// Access refs directly to preserve reactivity
const stats = admin.stats
const loading = admin.loading
const error = admin.error
const { loadStats } = admin

const recentActivity = computed(() => {
  return stats.value?.recentActivity || []
})

const formatTime = (timestamp) => {
  const date = new Date(timestamp)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return diffMins > 1 ? trf('{{n}} minutes ago', { n: diffMins }) : tr('1 minute ago')
  if (diffHours < 24) return diffHours > 1 ? trf('{{n}} hours ago', { n: diffHours }) : tr('1 hour ago')
  if (diffDays < 7) return diffDays > 1 ? trf('{{n}} days ago', { n: diffDays }) : tr('1 day ago')
  return date.toLocaleDateString()
}

// Counts of what is waiting, each linking to the screen where it is dealt with. A count that
// cannot be read shows a dash; it never hides the rest of the dashboard.
const refundsOwed = ref(null)
const disputesOpen = ref(null)
const reportsOpen = ref(null)
const waiting = computed(() => [
  { key: 'refunds', label: tr('Refunds to send'), where: tr('Finance'), to: '/admin/refunds', count: refundsOwed.value },
  { key: 'disputes', label: tr('Disputes to decide'), where: tr('Finance'), to: '/admin/refunds', count: disputesOpen.value },
  { key: 'reports', label: tr('Reports to review'), where: tr('Media'), to: '/admin/reports', count: reportsOpen.value }
])

async function loadWaiting() {
  const read = async (target, fn) => {
    try {
      target.value = await fn()
    } catch {
      target.value = null
    }
  }
  await Promise.all([
    read(refundsOwed, async () => (await salesAdminApi.refunds()).length),
    read(disputesOpen, async () => (await salesAdminApi.disputes()).length),
    read(reportsOpen, async () => (await api.get('/admin/reports/count')).data?.openCount ?? 0)
  ])
}

onMounted(() => {
  loadStats()
  loadWaiting()
})
</script>
