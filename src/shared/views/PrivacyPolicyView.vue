<template>
  <div class="px-4 sm:px-6 lg:px-8 py-12 lg:py-16 max-w-3xl mx-auto">
    <p class="mb-4 inline-flex items-center gap-2 rounded-full border border-primary-100 bg-primary-50 px-3 py-1 text-[12px] font-bold uppercase tracking-[0.12em] text-primary-700"><span class="h-1.5 w-1.5 rounded-full bg-gold-500" aria-hidden="true" />
      {{ $t('legal.badge') }}
    </p>
    <h1 class="text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-[1.06] tracking-tight text-gray-900">
      {{ $t('legal.privacy.title') }}
    </h1>
    <p class="mt-2 text-sm text-white/60">{{ $t('legal.lastUpdated') }}</p>
    <p class="mt-6 text-sm text-white/80 leading-relaxed">{{ $t('legal.operator') }}</p>
    <p class="mt-4 text-sm text-white/80 leading-relaxed">{{ $t('legal.privacy.intro') }}</p>

    <section
      v-for="(block, idx) in sections"
      :id="block.id || undefined"
      :key="idx"
      class="mt-10 scroll-mt-28 border-t border-white/10 pt-8"
    >
      <h2 class="text-lg font-semibold text-white">{{ block.heading }}</h2>
      <p class="mt-3 text-sm text-white/75 leading-relaxed whitespace-pre-line">{{ block.body }}</p>
    </section>

    <p class="mt-12 text-sm text-white/60">
      {{ $t('legal.privacy.contactLabel') }}
      <a :href="supportMailto" class="inline-block py-2 -my-1 text-white underline hover:no-underline">{{ supportEmail }}</a>
    </p>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const { tm } = useI18n()

const sections = computed(() => {
  const raw = tm('legal.privacy.sections')
  return Array.isArray(raw) ? raw : []
})

const supportEmail = computed(
  () => import.meta.env.VITE_SUPPORT_EMAIL || 'ethiobuildconnectexpo@gmail.com'
)

const supportMailto = computed(() => `mailto:${supportEmail.value}`)
</script>
