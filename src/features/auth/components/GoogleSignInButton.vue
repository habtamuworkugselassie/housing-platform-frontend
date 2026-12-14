<template>
  <!-- "Continue with Google" for the sign-in and register pages. Shown only where a Google client id
       is configured (VITE_GOOGLE_CLIENT_ID) and Google's script loads; otherwise nothing renders and
       the email / phone form below is the way in. -->
  <div v-if="google.available.value" class="space-y-3" data-testid="google-sign-in">
    <div ref="container" class="flex min-h-[44px] justify-center" data-testid="google-button"></div>
    <p v-if="google.loading.value || busy" class="text-center text-xs text-gray-500">Loading...</p>
    <p v-if="error" class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert" data-testid="google-error">{{ error }}</p>
    <div class="flex items-center gap-3 text-xs uppercase tracking-wide text-gray-400">
      <span class="h-px flex-1 bg-gray-200"></span>or<span class="h-px flex-1 bg-gray-200"></span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/features/auth'
import { authApi } from '../api/auth.api'
import { useGoogleIdentity } from '@/features/purchase/composables/useGoogleIdentity'

/**
 * Signs in with the Google account the person picks: an existing account with that email, or a new
 * buyer account. The page decides where to go next (`signed-in`).
 */
const emit = defineEmits<{ 'signed-in': [] }>()
const { t, locale } = useI18n()
const authStore = useAuthStore()
const google = useGoogleIdentity()
const container = ref<HTMLElement | null>(null)
const busy = ref(false)
const error = ref('')

async function onCredential(idToken: string) {
  busy.value = true
  error.value = ''
  try {
    authStore.setAuth(await authApi.loginWithGoogle({ idToken }))
    emit('signed-in')
  } catch (e: any) {
    error.value = e?.response?.data?.message || t('purchase.account.errors.googleFailed')
  } finally {
    busy.value = false
  }
}

onMounted(async () => {
  if (google.available.value && container.value) await google.renderButton(container.value, onCredential, locale.value)
})
</script>
