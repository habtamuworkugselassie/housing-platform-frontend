<template>
  <!-- A company that lists properties receives two kinds of order: purchase orders on its
       properties, and orders for the products or services it sells on the marketplace. The
       two lists sit side by side here. A seller with only one kind sees no tabs. -->
  <nav v-if="auth.hasRole('REALTOR')" class="mb-4 inline-flex rounded-xl bg-gray-100 p-1 text-sm font-semibold" :aria-label="$t('purchase.seller.tabs.label')" data-testid="seller-order-tabs">
    <router-link to="/workspace/properties/purchase-orders" class="rounded-lg px-3 py-1.5 transition-colors" :class="active === 'property' ? 'bg-white text-primary-700 shadow-sm' : 'text-gray-600 hover:text-gray-900'" :aria-current="active === 'property' ? 'page' : undefined">
      {{ $t('purchase.seller.tabs.property') }}
    </router-link>
    <router-link to="/workspace/marketplace/orders" class="rounded-lg px-3 py-1.5 transition-colors" :class="active === 'market' ? 'bg-white text-primary-700 shadow-sm' : 'text-gray-600 hover:text-gray-900'" :aria-current="active === 'market' ? 'page' : undefined">
      {{ $t('purchase.seller.tabs.market') }}
    </router-link>
  </nav>
</template>

<script setup lang="ts">
import { useAuthStore } from '@/features/auth'

defineProps<{ active: 'property' | 'market' }>()
const auth = useAuthStore()
</script>
