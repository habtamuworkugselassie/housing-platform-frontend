<template>
  <WorkspaceLayout active="projects">
    <div class="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <router-link :to="`/workspace/construction/projects/${projectId}`" class="text-sm font-semibold text-primary-700 hover:underline">‹ {{ project?.name || $t('construction.project') }}</router-link>
        <h1 class="mt-1 text-3xl font-bold text-gray-900">{{ $t('projectOrders.title') }}</h1>
        <p class="mt-2 text-sm text-gray-600">{{ $t('projectOrders.subtitle') }}</p>
      </div>
      <router-link :to="`/workspace/construction/projects/${projectId}/boq`" class="btn btn-primary" data-testid="to-boq"><span class="material-icons" aria-hidden="true">local_shipping</span>{{ $t('projectOrders.orderMore') }}</router-link>
    </div>
    <div v-if="loading" class="h-40 animate-pulse rounded-2xl bg-white" />
    <p v-else-if="error" class="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">{{ error }}</p>
    <div v-else-if="!rows.length" class="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center" data-testid="orders-empty">
      <span class="material-icons !text-5xl text-gray-300" aria-hidden="true">local_shipping</span>
      <p class="mt-2 font-semibold text-gray-900">{{ $t('projectOrders.emptyTitle') }}</p>
      <p class="mt-1 text-sm text-gray-500">{{ $t('projectOrders.emptyText') }}</p>
    </div>
    <ul v-else class="space-y-3" data-testid="project-orders">
      <li v-for="o in rows" :key="o.id">
        <router-link :to="`/workspace/marketplace/my-orders/${o.id}`" class="flex flex-wrap items-center gap-4 rounded-2xl border border-gray-200 bg-white p-4 hover:border-primary-300">
          <div class="min-w-0 flex-1">
            <p class="truncate font-semibold">{{ o.seller.name }}</p>
            <p class="truncate text-xs text-gray-500">{{ o.orderNumber }} · {{ o.items.map((i) => i.title).join(', ') }} · {{ new Date(o.createdAt).toLocaleDateString() }}</p>
          </div>
          <div class="text-right">
            <p class="font-extrabold text-primary-800">{{ money(o.total, o.currency) }}</p>
            <OrderStatusBadge :status="o.status" />
          </div>
        </router-link>
      </li>
    </ul>
  </WorkspaceLayout>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import { orderApi, money } from '@/features/market/api/market.api'
import OrderStatusBadge from '@/features/market/components/OrderStatusBadge.vue'
import { constructionApi } from '../api/construction.api'

const route = useRoute()
const { t } = useI18n()
const projectId = computed(() => String(route.params.id))
const project = ref(null)
const rows = ref([])
const loading = ref(true)
const error = ref('')

onMounted(async () => {
  constructionApi.getProjectById(projectId.value).then((p) => (project.value = p)).catch(() => {})
  try {
    rows.value = await orderApi.forProject(projectId.value)
  } catch (e) {
    error.value = e?.response?.data?.message || t('market.loadError')
  } finally {
    loading.value = false
  }
})
</script>
