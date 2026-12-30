<template>
  <!-- The "get involved" band: one rounded brand-violet panel with a dotted texture and two
       soft glows, and inside it the two ways in — exhibit/sponsor, or visit. on-dark keeps
       the light theme from recolouring the white text (styles/light-app.css). -->
  <section id="get-involved" class="scroll-mt-24 bg-white px-4 py-14 sm:px-6 lg:px-8 lg:py-24">
    <div
      v-reveal
      class="on-dark relative mx-auto max-w-7xl overflow-clip rounded-[1.75rem] bg-primary-900 px-5 py-12 text-white sm:px-10 sm:py-16 lg:px-16 lg:py-20"
    >
      <div class="dots-bg absolute inset-0 opacity-20" aria-hidden="true" />
      <div class="absolute -bottom-32 -right-20 h-80 w-80 rounded-full bg-gold-400/30 blur-3xl" aria-hidden="true" />
      <div class="absolute -left-16 -top-24 h-64 w-64 rounded-full bg-white/10 blur-3xl" aria-hidden="true" />

      <div class="relative">
        <span class="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold ring-1 ring-white/15">
          <span class="h-1.5 w-1.5 rounded-full bg-gold-400" aria-hidden="true" />
          {{ $t('exhibition.cta.eyebrow') }}
        </span>
        <h2 class="mt-6 max-w-3xl text-4xl font-extrabold leading-[1.02] tracking-tight sm:text-5xl lg:text-6xl">
          {{ $t('exhibition.cta.title') }}
        </h2>
        <p class="mt-5 max-w-xl text-base text-white/80 sm:text-lg">
          {{ $t('exhibition.cta.body') }}
        </p>

        <div class="mt-10 grid gap-5 md:grid-cols-2 md:gap-6">
          <article
            v-for="card in cards"
            :key="card.key"
            class="hover-lift flex flex-col rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur-sm sm:p-7"
          >
            <div class="flex items-start justify-between gap-4">
              <span class="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider">
                {{ $t(card.tagKey) }}
              </span>
              <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-gold-300">
                <component :is="card.icon" class="h-5 w-5" aria-hidden="true" />
              </span>
            </div>
            <h3 class="mt-5 text-xl font-bold sm:text-2xl">{{ $t(card.titleKey) }}</h3>
            <p class="mt-2 flex-1 text-sm leading-relaxed text-white/75 sm:text-[15px]">{{ $t(card.bodyKey) }}</p>
            <!-- Plan your trip: the venue and dates (already-translated hero line) plus a directions
                 link, so the visit card tells a visitor where and when, not just "register". -->
            <div v-if="card.key === 'visit'" class="mt-4 space-y-1.5 border-t border-white/15 pt-4 text-sm text-white/85">
              <p class="flex items-start gap-2">
                <MapPinIcon class="mt-0.5 h-4 w-4 shrink-0 text-gold-300" aria-hidden="true" />
                <span>{{ $t('exhibition.hero.dateVenue') }}</span>
              </p>
              <a
                :href="directionsHref"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-1 font-semibold text-gold-200 underline-offset-2 hover:underline"
              >
                {{ $tr('Get directions') }}
                <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M7 17L17 7M9 7h8v8" /></svg>
              </a>
            </div>
            <p v-if="card.key === 'visit' && registeredVisitors >= 10" class="mt-2 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-gold-200" data-testid="visitor-count">
              <span class="h-1.5 w-1.5 rounded-full bg-gold-300" aria-hidden="true"></span>
              {{ $t('visitor.alreadyRegisteredCount', { n: registeredVisitors.toLocaleString() }) }}
            </p>
            <div class="mt-6 flex flex-col gap-3 sm:flex-row">
              <router-link
                :to="card.primary.to"
                class="inline-flex items-center justify-center gap-2 rounded-full bg-gold-400 px-5 py-3 text-sm font-bold text-primary-950 transition-colors hover:bg-gold-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-300 focus-visible:ring-offset-2 focus-visible:ring-offset-primary-900"
              >
                {{ $t(card.primary.labelKey) }}
                <svg class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M13 6l6 6-6 6M5 12h14" /></svg>
              </router-link>
              <component
                :is="card.secondary.href ? 'a' : 'router-link'"
                v-bind="card.secondary.href ? { href: card.secondary.href, target: '_blank', rel: 'noopener noreferrer' } : { to: card.secondary.to }"
                class="inline-flex items-center justify-center rounded-full border border-white/25 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                {{ $t(card.secondary.labelKey) }}
              </component>
            </div>
          </article>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { BuildingStorefrontIcon, TicketIcon, MapPinIcon } from '@heroicons/vue/24/outline'
import api from '@/shared/api/client'
import { EXPO_VENUE } from '@/features/exhibition/eventDetails'

// A map search for the named venue — no fabricated pin, so it lands on the real place even without
// its exact coordinates. The visitor's own map app works out the route from where they are.
const directionsHref = computed(() => {
  const q = `${EXPO_VENUE.venueName}, ${EXPO_VENUE.addressLocality}, Ethiopia`
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(q)}`
})

const registeredVisitors = ref(0)
onMounted(async () => {
  try {
    const { data } = await api.get('/visitors/count')
    registeredVisitors.value = Number(data?.registered) || 0
  } catch {
    registeredVisitors.value = 0
  }
})

const props = defineProps({
  /** Print-ready brochure URL for the exhibitor card's second button. */
  brochureHref: { type: String, default: '/docs/ethio-build-connect-expo-2027-brochure.html' },
})

const cards = computed(() => [
  {
    key: 'exhibit',
    icon: BuildingStorefrontIcon,
    tagKey: 'exhibition.cta.exhibitorsTag',
    titleKey: 'exhibition.cta.exhibitorsTitle',
    bodyKey: 'exhibition.cta.exhibitorsBody',
    primary: { labelKey: 'exhibition.cta.standEnquiry', to: { path: '/', query: { interest: 'exhibitor' }, hash: '#register' } },
    secondary: { labelKey: 'exhibition.cta.viewBrochure', href: props.brochureHref },
  },
  {
    key: 'visit',
    icon: TicketIcon,
    tagKey: 'exhibition.cta.visitorsTag',
    titleKey: 'exhibition.planVisit.title',
    bodyKey: 'exhibition.cta.visitorsBody',
    primary: { labelKey: 'visitor.ctaBadge', to: '/register-visitor' },
    secondary: { labelKey: 'exhibition.planVisit.planYourVisit', to: { path: '/', query: { interest: 'visitor' }, hash: '#register' } },
  },
])
</script>
