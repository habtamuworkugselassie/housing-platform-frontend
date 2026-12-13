<template>
  <section>
    <h3 class="text-sm font-bold text-gray-900">{{ title }}</h3>
    <div class="mt-2 text-sm text-gray-700"><slot /></div>
  </section>
</template>

<script setup>
defineProps({ title: { type: String, required: true } })
</script>
