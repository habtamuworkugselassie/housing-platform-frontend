<template>
  <dl class="space-y-1 text-sm">
    <div class="flex justify-between"><dt class="text-gray-600">{{ $t('orders.subtotal') }}</dt><dd class="font-semibold">{{ money(order.subtotal, order.currency) }}</dd></div>
    <div v-if="order.vatAmount > 0" class="flex justify-between text-xs text-gray-500"><dt>{{ $t('orders.vatIncluded') }}</dt><dd>{{ money(order.vatAmount, order.currency) }}</dd></div>
    <div v-if="order.feeTotal > 0" class="flex justify-between"><dt class="text-gray-600">{{ $t('orders.platformFee') }}<span v-if="order.feeMarkupPercent" class="text-xs text-gray-400"> ({{ order.feeMarkupPercent }}% + VAT)</span></dt><dd class="font-semibold">{{ money(order.feeTotal, order.currency) }}</dd></div>
    <div class="flex justify-between border-t border-gray-200 pt-2 text-base"><dt class="font-bold">{{ $t('orders.total') }}</dt><dd class="font-extrabold text-primary-800" data-testid="order-total">{{ money(order.total, order.currency) }}</dd></div>
  </dl>
</template>

<script setup>
import { money } from '../api/market.api'
defineProps({ order: { type: Object, required: true } })
</script>
