<template>
  <!-- One "Continue with Google" button for the whole site, always looking the same.

       Google's own button changes its face: once a browser has used a Google account here it reads
       "Continue as <name>" with that person's photo, also after they have signed out of this site,
       which looks as if they were still signed in. So our button is what people see, and Google's
       real button lies invisible on top of it and takes the tap. -->
  <div v-if="google.available.value" class="group relative mx-auto h-11 w-full max-w-[400px]" data-testid="google-button">
    <div class="pointer-events-none flex h-full items-center justify-center gap-3 rounded-full border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-700 shadow-sm transition-colors group-hover:bg-gray-50" aria-hidden="true" data-testid="google-button-face">
      <svg class="h-5 w-5 shrink-0" viewBox="0 0 48 48" data-no-translate>
        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
      </svg>
      <span>Continue with Google</span>
    </div>
    <div ref="container" class="absolute inset-0 flex items-center justify-center overflow-hidden rounded-full" style="opacity: 0.001; transform: scaleY(1.15)" data-testid="google-button-target"></div>
  </div>
</template>

<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useGoogleIdentity } from '@/features/purchase/composables/useGoogleIdentity'

/** `credential` carries the Google ID token of the account the person picked. */
const emit = defineEmits<{ credential: [idToken: string] }>()
const { locale } = useI18n()
const google = useGoogleIdentity()
const container = ref<HTMLElement | null>(null)

onMounted(async () => {
  await nextTick()
  if (google.available.value && container.value) {
    await google.renderButton(container.value, (idToken) => emit('credential', idToken), locale.value)
  }
})
</script>
