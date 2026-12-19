<template>
  <WorkspaceLayout active="myEnquiries">
    <div class="mx-auto max-w-3xl text-gray-900">
      <h1 class="text-2xl font-semibold">My enquiries</h1>
      <p class="mb-6 mt-1 text-sm text-gray-500">What you asked companies about while signed in. A company replies to your email or phone.</p>
      <EnquiryList mode="mine" />
    </div>
  </WorkspaceLayout>
</template>

<script setup lang="ts">
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import EnquiryList from '../components/EnquiryList.vue'
</script>
