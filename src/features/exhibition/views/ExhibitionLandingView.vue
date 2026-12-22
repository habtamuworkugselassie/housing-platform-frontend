<template>
  <div class="public-page exhibition-landing overflow-x-hidden">
    <!-- Live broadcast (shown only while an admin has the event live) -->
    <LiveStreamSection v-if="liveEnabled" />

    <!-- Live device broadcasts from visitors / exhibitors / organizers -->
    <LiveBroadcastWall v-if="liveEnabled" />

    <!-- The sectors on show, as an endless strip. -->
    <ExpoTicker />

    <!-- What to expect (3 cards with icons). id=planning keeps the footer anchor working. -->
    <section id="planning" class="py-16 lg:py-24 bg-violet-50 scroll-mt-24">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          v-reveal
          :eyebrow="$t('exhibition.whatToExpect.eyebrow')"
          :title="$t('exhibition.whatHappened.title')"
          :subtitle="$t('exhibition.whatHappened.subtitle')"
        />
        <div v-reveal data-stagger class="grid md:grid-cols-3 gap-5 lg:gap-6">
          <div
            v-for="(card, index) in whatToExpectCards"
            :key="card.titleKey"
            class="group hover-lift relative flex flex-col rounded-2xl border border-gray-200 bg-white p-6 sm:p-7 hover:border-primary-300"
          >
            <div class="mb-5 flex items-center justify-between">
              <div class="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-700 transition-colors group-hover:bg-gold-100 group-hover:text-gold-800">
                <component :is="card.icon" class="h-6 w-6" aria-hidden="true" />
              </div>
              <span class="rounded-full bg-gray-100 px-2.5 py-1 text-[11px] font-bold tracking-wider text-gray-500">0{{ index + 1 }}</span>
            </div>
            <h3 class="text-lg font-bold text-gray-900 mb-2">
              {{ $t(card.titleKey) }}
            </h3>
            <p class="text-sm sm:text-[15px] text-gray-600 leading-relaxed flex-1">
              {{ $t(card.bodyKey) }}
            </p>
          </div>
        </div>
        <div class="mt-10 text-center">
          <a href="#register" class="inline-flex items-center gap-2 text-sm font-semibold text-violet-700 hover:text-violet-900 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-400 focus:ring-offset-2 focus:ring-offset-white rounded px-3 py-2.5">
            {{ $t('exhibition.planning.cta') }}
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </a>
        </div>
      </div>
    </section>

    <!-- Why participate / Key show features -->
    <section id="show-features" class="py-16 lg:py-24 bg-white text-gray-900">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          v-reveal
          :eyebrow="$t('exhibition.keyShowFeatures.eyebrow')"
          :title="$t('exhibition.keyShowFeatures.title')"
          :subtitle="$t('exhibition.keyShowFeatures.subtitle')"
        >
          <template #aside>{{ $t('exhibition.keyShowFeatures.intro') }}</template>
        </SectionHeader>
        <PillarGrid compact />
        <div v-reveal class="mt-12 rounded-2xl border border-gray-200 bg-violet-50 px-6 py-8 sm:px-8 sm:py-10 text-center">
          <p class="text-sm text-gray-600 max-w-xl mx-auto mb-5">
            {{ $t('exhibition.keyShowFeatures.exploreMoreHint') }}
          </p>
          <a
            href="#who-attends"
            class="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-primary-600 font-semibold text-sm text-white rounded-full hover:bg-primary-700 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-400 focus:ring-offset-2 focus:ring-offset-white"
          >
            {{ $t('exhibition.keyShowFeatures.exploreMoreLabel') }}
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </a>
        </div>
      </div>
    </section>

    <!-- Who Attends -->
    <section id="who-attends" class="py-20 lg:py-28 bg-violet-50">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          v-reveal
          :eyebrow="$t('exhibition.whoAttends.eyebrow')"
          :title="$t('exhibition.whoAttends.title')"
          :subtitle="$t('exhibition.whoAttends.subtitle')"
        />
        <div v-reveal data-stagger class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          <div
            v-for="(audience, index) in whoAttends"
            :key="audience.key"
            class="group hover-lift flex flex-col rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 hover:border-primary-300"
          >
            <span class="mb-4 inline-flex w-fit rounded-full bg-primary-50 px-2.5 py-1 text-[11px] font-bold tracking-wider text-primary-700">0{{ index + 1 }}</span>
            <h3 class="text-sm sm:text-base font-bold text-gray-900 mb-1">{{ $t(audience.titleKey) }}</h3>
            <p class="text-xs sm:text-sm text-gray-500 group-hover:text-gray-600">{{ $t(audience.descKey) }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Value chain / Sectors -->
    <ValueChainGrid />

    <!-- Testimonial -->
    <!-- In their words: one rounded deep-violet panel in the page rhythm. on-dark keeps the
         light theme from recolouring the white text (see styles/light-app.css). -->
    <section class="bg-white px-4 py-14 sm:px-6 lg:px-8 lg:py-24">
      <div
        v-reveal
        class="on-dark relative mx-auto max-w-7xl overflow-clip rounded-[1.75rem] bg-primary-950 px-5 py-12 text-white sm:px-10 sm:py-16 lg:px-16 lg:py-20"
      >
        <div class="dots-bg absolute inset-0 opacity-20" aria-hidden="true" />
        <div class="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-gold-400/20 blur-3xl" aria-hidden="true" />
        <div class="absolute -bottom-24 -right-16 h-64 w-64 rounded-full bg-primary-500/30 blur-3xl" aria-hidden="true" />

        <div class="relative mx-auto max-w-4xl text-center">
          <span class="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold ring-1 ring-white/15">
            <span class="h-1.5 w-1.5 rounded-full bg-gold-400" aria-hidden="true" />
            {{ $t('exhibition.testimonial.eyebrow') }}
          </span>
          <h2 class="mt-6 text-3xl font-extrabold leading-[1.08] tracking-tight sm:text-4xl lg:text-5xl">
            {{ $t('exhibition.testimonial.title') }}
          </h2>

          <figure class="relative mx-auto mt-10 max-w-3xl rounded-2xl border border-white/15 bg-white/10 px-6 pb-7 pt-10 text-left backdrop-blur-sm sm:px-10 sm:pb-9 sm:pt-12">
            <span
              class="absolute -top-6 left-6 flex h-12 w-12 items-center justify-center rounded-full bg-gold-400 text-3xl font-black leading-none text-primary-950 shadow-lg sm:left-10"
              aria-hidden="true"
            >
              &ldquo;
            </span>
            <blockquote class="text-lg leading-relaxed text-white/90 sm:text-2xl sm:leading-relaxed">
              {{ $t('exhibition.testimonial.quote') }}
            </blockquote>
            <figcaption class="mt-6 flex items-center gap-3 text-sm font-semibold text-white/80">
              <span class="h-px w-8 bg-gold-400" aria-hidden="true" />
              {{ $t('exhibition.testimonial.author') }}
            </figcaption>
          </figure>
        </div>
      </div>
    </section>

    <!-- Get involved: exhibit or visit, in one brand-violet band. -->
    <ExhibitionCtaSection :brochure-href="brochureHref" />

    <!-- Event brochure (scroll target for #brochure) -->
    <section id="brochure" class="py-14 lg:py-20 bg-violet-50 scroll-mt-24">
      <div v-reveal class="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <SectionHeader
          align="center"
          class="!mb-8"
          :eyebrow="$t('exhibition.brochureStrip.eyebrow')"
          :title="$t('exhibition.brochureStrip.title')"
          :subtitle="$t('exhibition.brochureStrip.intro')"
        />
        <a
          :href="brochureHref"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center justify-center px-8 py-4 bg-primary-600 text-white font-semibold text-sm hover:bg-primary-700 transition-colors rounded-full focus:outline-none focus:ring-2 focus:ring-primary-400 focus:ring-offset-2 focus:ring-offset-white"
        >
          {{ $t('exhibition.hero.downloadBrochure') }}
        </a>
      </div>
    </section>

    <!-- Visitor video feedback (shown only when enabled) -->
    <ExhibitionVideoFeedbackSection v-if="feedbackEnabled" />

    <!-- Register your interest (scroll target for #register) -->
    <!-- Latest posts from the TikTok account. Nothing is fetched from TikTok until the
         visitor has accepted cookies or pressed the button in the section itself. -->
    <TikTokFeedSection />

    <ExhibitionFaqSection />

    <section id="register" class="py-20 lg:py-28 bg-white text-gray-900 scroll-mt-24">
      <div v-reveal class="max-w-xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          align="center"
          class="!mb-3"
          :eyebrow="$t('exhibition.registerInterest.eyebrow')"
          :title="$t('exhibition.registerInterest.title')"
          :subtitle="$t('exhibition.registerInterest.subtitle')"
        />
        <p class="mb-10 flex items-center justify-center gap-2 text-sm font-medium text-primary-700">
          <span class="material-icons !text-[18px] leading-none" aria-hidden="true">schedule</span>
          {{ $t('exhibition.registerInterest.responseTime') }}
        </p>
        <form
          v-if="!interestSubmitted"
          class="space-y-5 rounded-2xl border border-gray-200 bg-white p-6 sm:p-8 shadow-[0_24px_60px_-30px_rgba(46,16,101,0.35)]"
          @submit.prevent="submitInterest"
        >
          <ExhibitionInterestFormFields
            v-model="interestForm"
            :interest-packages="interestPackages"
            :interest-packages-loading="interestPackagesLoading"
            field-id-prefix="landing-register"
            light
          />
          <p v-if="interestError" class="text-sm text-red-600">{{ interestError }}</p>
          <button
            type="submit"
            :disabled="interestSubmitting"
            class="w-full py-3.5 px-6 bg-primary-600 text-white font-semibold text-sm rounded-full hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:bg-primary-300"
          >
            {{ interestSubmitting ? $t('exhibition.registerInterest.submitting') : $t('exhibition.registerInterest.submit') }}
          </button>
        </form>
        <div
          v-else
          class="rounded-xl border border-green-200 bg-green-50 p-8 text-center"
        >
          <p class="text-green-700 font-semibold mb-2">{{ $t('exhibition.registerInterest.successTitle') }}</p>
          <p class="text-sm text-gray-600">{{ $t('exhibition.registerInterest.successMessage') }}</p>
          <div v-if="submittedInterestType !== 'visitor'" class="mt-5" data-testid="interest-reserve-next">
            <p class="text-sm font-semibold text-gray-900">{{ $t('exhibition.registerInterest.reserveNextTitle') }}</p>
            <p class="mt-1 text-xs text-gray-600">{{ $t('exhibition.registerInterest.reserveNextBody') }}</p>
            <router-link :to="reserveLink" class="mt-3 inline-flex items-center gap-2 rounded-full bg-gold-400 px-6 py-3 text-sm font-bold text-primary-950 hover:bg-gold-500">{{ $t('exhibition.registerInterest.reserveNextCta') }}</router-link>
          </div>
        </div>
      </div>
    </section>

    <!-- Foundation Partners (exclusive sponsors only) -->
    <section id="partners" class="py-16 bg-violet-50 scroll-mt-24">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <p class="text-sm font-semibold text-primary-600 mb-8">{{ $t('exhibition.partners.foundationPartners') }}</p>
        <router-link :to="localized('/directory')" class="mb-8 inline-flex items-center gap-2 rounded-full border border-primary-200 bg-white px-5 py-2 text-sm font-bold text-primary-700 hover:bg-primary-50" data-testid="see-exhibitors">{{ $t('nav.directory') }}</router-link>
        <div v-reveal data-stagger class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6 md:gap-8 items-center justify-items-center">
          <template v-if="partnersList.length">
            <a
              v-for="partner in partnersList"
              :key="partner.id"
              :href="companyPath(partner)"
              class="hover-lift flex flex-col items-center gap-2 h-14 w-32 rounded-xl border border-gray-200 bg-white flex items-center justify-center text-gray-600 hover:border-primary-300"
              :class="(partner.sponsorshipType || '').toUpperCase() === 'EXCLUSIVE' ? 'border-gray-200 bg-primary-50' : ''"
            >
              <img
                v-if="partner.logoUrl"
                :src="mediaUrl(partner.logoUrl)"
                :alt="partner.name"
                class="max-h-10 max-w-24 object-contain"
              />
              <span v-else class="text-xs font-semibold text-gray-600 truncate max-w-full px-1">{{ (partner.name || '').charAt(0) }}</span>
              <span v-if="(partner.sponsorshipType || '').toUpperCase() === 'EXCLUSIVE'" class="text-[11px] text-gray-700 font-medium">{{ $t('exhibition.hero.featured') }}</span>
            </a>
          </template>
          <template v-else>
            <div v-for="i in 6" :key="'slot-' + i" class="h-14 w-32 rounded-lg bg-white border border-gray-200 flex items-center justify-center text-gray-500 text-xs">
              {{ $t('exhibition.partners.slotAvailable') }}
            </div>
          </template>
        </div>
      </div>
    </section>

    <!-- Featured properties (real estate listings — scroll target for "Browse listings" from hero) -->
    <section id="main-listings" class="bg-white py-12 lg:py-16">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          v-reveal
          class="!mb-4"
          :eyebrow="$t('exhibition.featuredListings.marketplaceEyebrow')"
          :title="$t('property.properties')"
          :subtitle="$t('exhibition.featuredListings.subtext')"
        />
        <div class="mb-6 max-w-md">
          <input
            v-model="propertiesSearchQuery"
            type="search"
            :placeholder="$t('exhibition.featuredListings.searchPlaceholder')"
            class="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-gray-900 placeholder-gray-500 shadow-sm focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
            aria-label="Search properties"
          />
        </div>
        <div v-if="propertiesLoading" class="flex justify-center py-12">
          <div class="inline-block h-10 w-10 animate-spin rounded-full border-2 border-gray-200 border-t-transparent" />
        </div>
        <div v-else-if="(propertiesList || []).length" v-reveal data-stagger class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          <a
            v-for="(item, index) in (propertiesList || [])"
            :key="item?.id ?? index"
            :href="item?.id ? propertyPath(item.id) : '#'"
            class="group hover-lift flex flex-col overflow-hidden rounded-2xl bg-white border border-gray-200 hover:border-primary-300"
          >
            <div class="relative aspect-[4/3] flex-shrink-0 overflow-hidden bg-gray-100">
              <img
                v-if="(item?.images?.[0]?.imageUrl || item?.imageUrls?.[0]) && !failedImages[item?.id]"
                :src="mediaUrl(item.images?.[0]?.imageUrl || item.imageUrls?.[0])"
                :alt="item?.title ? `${item.title} — property listing` : 'Property listing on Ethio Build Connect and Expo'"
                class="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                @error="failedImages[item?.id] = true"
              />
              <div v-else class="flex h-full items-center justify-center text-4xl text-gray-500">🏠</div>
              <div class="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" aria-hidden="true" />
              <span v-if="item?.hasVirtualTour" class="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-primary-950/80 px-2.5 py-1 text-xs font-bold text-white shadow-md ring-1 ring-white/30 backdrop-blur-sm" data-testid="tour-badge">
                <span class="material-icons !text-[14px] leading-none" aria-hidden="true">360</span>
                <span>360° tour</span>
              </span>
              <span class="absolute bottom-2 left-2 rounded bg-violet-950/60 px-2 py-1 text-xs font-medium text-gray-900 backdrop-blur-sm">
                {{ item?.city ?? '' }}{{ item?.country ? `, ${item.country}` : '' }}
              </span>
            </div>
            <div class="flex min-h-0 flex-1 flex-col p-4 sm:p-5">
              <h3 class="line-clamp-2 text-base sm:text-lg font-semibold leading-snug text-gray-900 group-hover:text-gray-900 flex items-center gap-2 flex-wrap">
                {{ item?.title ?? '' }}
                <VerifiedBadge :level="getVerificationLevel(item)" size="sm" />
              </h3>
              <p v-if="item?.realEstateCompanyName" class="mt-2 text-sm text-gray-600">
                {{ item.realEstateCompanyName }}
              </p>
              <p v-if="item?.realEstateCompanyPhone" class="mt-0.5 text-sm text-gray-600">
                Tel. {{ item.realEstateCompanyPhone }}
              </p>
              <p v-if="item?.priceETB || item?.priceUSD" class="mt-2 text-lg font-bold text-primary-700">
                {{ item?.priceETB ? formatPrice(item.priceETB, 'ETB') : '' }}
                <span v-if="item?.priceETB && item?.priceUSD" class="font-normal text-gray-500">/</span>
                {{ item?.priceUSD ? formatPrice(item.priceUSD, 'USD') : '' }}
              </p>
            </div>
          </a>
        </div>
        <p v-else-if="propertiesFailed" class="py-8 text-center text-sm text-red-600" role="alert" data-testid="properties-error">Could not load the properties.</p>
        <p v-else class="py-8 text-center text-sm text-gray-600" data-testid="properties-empty">
          {{ propertiesSearchQuery.trim() ? $t('property.noPropertiesFound') : $t('property.noProperties') }}
        </p>
        <!-- Pagination: shown when not searching (9 per page) -->
        <div
          v-if="!propertiesSearchQuery.trim() && ((propertiesList || []).length > 0 || (propertiesFailed && propertiesPage > 0))"
          class="mt-8 flex flex-wrap items-center justify-center gap-0 rounded-xl border border-gray-200 bg-white p-1.5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]"
        >
          <button
            type="button"
            :disabled="propertiesPage === 0"
            class="inline-flex items-center gap-2 rounded-lg border border-transparent px-5 py-2.5 text-sm font-semibold text-gray-900 transition-all duration-200 hover:border-primary-300 hover:bg-primary-50 disabled:pointer-events-none disabled:opacity-40 disabled:hover:bg-transparent"
            @click="propertiesPage = Math.max(0, propertiesPage - 1)"
          >
            <ChevronLeftIcon class="h-4 w-4" aria-hidden="true" />
            <span>{{ $t('common.previous') }}</span>
          </button>
          <span class="min-w-[7rem] px-4 py-2.5 text-center text-sm font-medium text-gray-600">
            {{ $t('common.page') }} <span class="font-semibold text-gray-900">{{ propertiesPage + 1 }}</span> {{ $t('common.of') }} {{ Math.max(1, propertiesTotalPages) }}
          </span>
          <button
            type="button"
            :disabled="propertiesPage >= propertiesTotalPages - 1"
            class="inline-flex items-center gap-2 rounded-lg border border-transparent px-5 py-2.5 text-sm font-semibold text-gray-900 transition-all duration-200 hover:border-primary-300 hover:bg-primary-50 disabled:pointer-events-none disabled:opacity-40 disabled:hover:bg-transparent"
            @click="propertiesPage = Math.min(propertiesTotalPages - 1, propertiesPage + 1)"
          >
            <span>{{ $t('common.next') }}</span>
            <ChevronRightIcon class="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>

    <!-- Sponsorship packages — gated by admin Display settings feature flag -->
    <ExhibitionSponsorshipPackagesSection v-if="showExhibitionSponsorshipPackages" />

    <!-- Message carousel (Why exhibit / Why visit) — at end for optional engagement -->
    <ExhibitionMessageCarousel />
  </div>
</template>

<script setup>
import { companyPath, propertyPath } from '@/shared/publicPaths'
import { ref, onMounted, onUnmounted, watch, nextTick, computed } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { mediaUrl } from '@/shared/api/client'
import { propertyApi } from '@/features/property/api/property.api'
import { localePrefix } from '@/i18n/localeRoutes'
import { exhibitionApi, getActiveSponsorshipPackages, getExclusiveOrganizations } from '@/features/exhibition/api/exhibition.api'
import { trackInterestRegistration } from '@/utils/analytics'
import { setExpoEventJsonLd, removeExpoEventJsonLd, getPublicSiteUrl } from '@/utils/seo'
import { expoEvent } from '@/features/exhibition/eventDetails'
import { expoDates } from '@/shared/expoDates'
import { formatPrice, getVerificationLevel } from '@/shared/utils'
import { VerifiedBadge } from '@/shared/components'
import {
  BuildingOffice2Icon,
  UserGroupIcon,
  LightBulbIcon
} from '@heroicons/vue/24/outline'
import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/vue/24/solid'
import { defineAsyncComponent } from 'vue'

const PillarGrid = defineAsyncComponent(() => import('../components/PillarGrid.vue'))
const ValueChainGrid = defineAsyncComponent(() => import('../components/ValueChainGrid.vue'))
const ExhibitionMessageCarousel = defineAsyncComponent(() => import('../components/ExhibitionMessageCarousel.vue'))
const ExhibitionSponsorshipPackagesSection = defineAsyncComponent(
  () => import('../components/ExhibitionSponsorshipPackagesSection.vue')
)
import ExhibitionInterestFormFields from '@/features/exhibition/components/ExhibitionInterestFormFields.vue'
import SectionHeader from '@/shared/components/SectionHeader.vue'
import ExpoTicker from '@/features/exhibition/components/ExpoTicker.vue'
const ExhibitionCtaSection = defineAsyncComponent(() => import('../components/ExhibitionCtaSection.vue'))
import ExhibitionFaqSection from '@/features/exhibition/components/ExhibitionFaqSection.vue'
import TikTokFeedSection from '@/features/exhibition/components/TikTokFeedSection.vue'
import LiveStreamSection from '@/features/exhibition/components/LiveStreamSection.vue'
// Fail-safe: if one of these lazy chunks can't be fetched (deploy/CDN/CSP),
// render nothing instead of letting the error blank the whole landing page.
const EmptyAsyncFallback = { render: () => null }
const ExhibitionVideoFeedbackSection = defineAsyncComponent({
  loader: () => import('../components/ExhibitionVideoFeedbackSection.vue'),
  errorComponent: EmptyAsyncFallback,
  onError: (_err, _retry, fail) => fail()
})
const LiveBroadcastWall = defineAsyncComponent({
  loader: () => import('../components/LiveBroadcastWall.vue'),
  errorComponent: EmptyAsyncFallback,
  onError: (_err, _retry, fail) => fail()
})
import { DEFAULT_COUNTRY_CODE } from '@/shared/data/countryCodes'
import { useAds } from '@/shared/composables/useAds'
import { useDisplaySettings } from '@/shared/composables/useDisplaySettings'
const route = useRoute()
const { whenReady } = useAds()
const { settings } = useDisplaySettings()

const showExhibitionSponsorshipPackages = computed(
  () => settings.exhibitionSponsorshipPackagesVisible !== false
)

// Only mount the live/feedback sections (and load their chunks) when the
// admin has turned the feature on. Keeps the default landing lean and can't
// break the page when the feature is off.
const liveEnabled = computed(() => settings.exhibitionLiveVisible === true)
const feedbackEnabled = computed(() => settings.exhibitionFeedbackVisible === true)

const whatToExpectCards = [
  { titleKey: 'exhibition.whatHappened.card1Title', bodyKey: 'exhibition.whatHappened.card1Body', icon: BuildingOffice2Icon },
  { titleKey: 'exhibition.whatHappened.card2Title', bodyKey: 'exhibition.whatHappened.card2Body', icon: UserGroupIcon },
  { titleKey: 'exhibition.whatHappened.card3Title', bodyKey: 'exhibition.whatHappened.card3Body', icon: LightBulbIcon }
]
const { t, locale } = useI18n()
function localized(path) {
  return `${localePrefix(String(locale.value || 'en').toLowerCase().startsWith('am') ? 'am' : 'en')}${path}`
}
const router = useRouter()
const brochureHref = computed(() =>
  locale.value === 'am'
    ? '/docs/ethio-build-connect-expo-2027-brochure-am.html'
    : '/docs/ethio-build-connect-expo-2027-brochure.html'
)

// Register interest form (exhibition) – creates Organization and ExhibitionInterest in backend
const interestForm = ref({
  email: '',
  phoneCountryCode: DEFAULT_COUNTRY_CODE,
  phoneNumber: '',
  organizationType: '',
  interestType: '',
  partnerRole: 'MEDIA_PARTNER',
  visibilityScope: 'BOTH',
  contributionMode: 'IN_KIND',
  sponsorshipId: '',
  company: '',
  message: ''
})
const interestPackages = ref([])
const interestPackagesLoading = ref(false)

// Deep links from the hero ("Exhibit / Visit / Sponsor") preselect the interest type:
// /?interest=exhibitor|visitor|partner#register. Links get typed by hand and pasted into
// flyers, so misspellings (exibitor, exhibiter) and synonyms (sponsor, exhibit, visit) count.
function normalizeInterest(v) {
  const t = String(v || '').toLowerCase().replace(/[^a-z]/g, '')
  if (!t) return ''
  if (/^ex(h)?[ia]b/.test(t) || t === 'exhibit' || t === 'stand') return 'exhibitor'
  if (/^visit/.test(t) || t === 'attend' || t === 'attendee') return 'visitor'
  if (/^(partner|sponsor|media)/.test(t)) return 'partner'
  return ''
}
watch(
  () => route.query.interest,
  (v) => {
    const t = normalizeInterest(v)
    if (t) interestForm.value.interestType = t
  },
  { immediate: true },
)
const interestSubmitting = ref(false)
const interestSubmitted = ref(false)
const submittedInterestType = ref('visitor')
const submittedPackageId = ref('')
const reserveLink = computed(() => {
  const am = String(locale.value || 'en').toLowerCase().startsWith('am')
  return { path: `${am ? '/am' : ''}/reserve`, query: submittedPackageId.value ? { package: submittedPackageId.value, src: 'interest' } : { src: 'interest' } }
})
const interestError = ref('')

async function loadInterestPackages() {
  interestPackagesLoading.value = true
  try {
    interestPackages.value = await getActiveSponsorshipPackages()
  } catch (err) {
    console.error('Failed to load sponsorship packages for interest form:', err)
    interestPackages.value = []
  } finally {
    interestPackagesLoading.value = false
  }
}

async function submitInterest() {
  interestError.value = ''
  const it = interestForm.value.interestType || 'visitor'
  if (it === 'exhibitor' && !(interestForm.value.sponsorshipId || '').trim()) {
    interestError.value = t('exhibition.registerInterest.sponsorshipPackageRequired')
    return
  }
  if (!(interestForm.value.organizationType || '').trim()) {
    interestError.value = t('exhibition.registerInterest.organizationCategoryRequired')
    return
  }
  interestSubmitting.value = true
  try {
    const combinedPhone = (interestForm.value.phoneNumber || '').trim()
      ? (interestForm.value.phoneCountryCode || DEFAULT_COUNTRY_CODE) + (interestForm.value.phoneNumber || '').trim()
      : undefined
    const payload = {
      email: interestForm.value.email,
      phoneNumber: combinedPhone,
      organizationType: interestForm.value.organizationType,
      interestType: it,
      company: interestForm.value.company || undefined,
      message: interestForm.value.message || undefined,
      locale: String(locale.value || 'en').toLowerCase().startsWith('am') ? 'am' : 'en'
    }
    if ((it === 'exhibitor' || it === 'partner') && interestForm.value.sponsorshipId) {
      payload.sponsorshipId = interestForm.value.sponsorshipId
    }
    if (it === 'partner') {
      payload.partnerRole = interestForm.value.partnerRole
      payload.visibilityScope = interestForm.value.visibilityScope
      payload.contributionMode = interestForm.value.contributionMode
    }
    await exhibitionApi.registerInterest(payload)
    submittedInterestType.value = it
    submittedPackageId.value = payload.sponsorshipId || ''
    interestSubmitted.value = true
    // The site's primary conversion. Fired after the request resolves so failed
    // submissions never count, and before the redirect so it is not racing the
    // route change.
    trackInterestRegistration({
      interestType: it,
      organizationType: interestForm.value.organizationType,
      source: 'landing_page'
    })
    router.push({ name: 'ThankYou' })
  } catch (err) {
    const msg = err?.response?.data?.message || err?.message || true
    interestError.value = typeof msg === 'string' ? msg : t('exhibition.registerInterest.errorGeneric')
  } finally {
    interestSubmitting.value = false
  }
}

// Paged properties list (max 9 per page) + simple search
const propertiesList = ref([])
// Property photos that failed to load, by property id: those cards show the placeholder instead.
const failedImages = ref({})
const propertiesLoading = ref(false)
const propertiesPage = ref(0)
const propertiesTotalPages = ref(0)
const propertiesPageSize = 9
const propertiesSearchQuery = ref('')
/** The list or the search could not be read: said so, instead of "no properties found". */
const propertiesFailed = ref(false)
let propertiesSearchDebounce = null

const loadProperties = async () => {
  propertiesLoading.value = true
  propertiesFailed.value = false
  try {
    const res = await propertyApi.getProperties(
      { status: 'AVAILABLE' },
      { page: propertiesPage.value, size: propertiesPageSize }
    )
    const content = res?.content ?? (Array.isArray(res) ? res : [])
    propertiesList.value = Array.isArray(content) ? content : []
    propertiesTotalPages.value = res?.totalPages ?? (Math.ceil((res?.totalElements ?? 0) / propertiesPageSize) || 1)
  } catch (err) {
    console.error('Failed to load properties:', err)
    propertiesFailed.value = true
    propertiesList.value = []
    propertiesTotalPages.value = 0
  } finally {
    propertiesLoading.value = false
  }
}

const runPropertiesSearch = async () => {
  const q = (propertiesSearchQuery.value || '').trim()
  if (!q) {
    propertiesPage.value = 0
    await loadProperties()
    return
  }
  propertiesLoading.value = true
  propertiesFailed.value = false
  try {
    const list = await propertyApi.searchPropertiesByQuery({ title: q, limit: 50 })
    propertiesList.value = Array.isArray(list) ? list : []
    propertiesTotalPages.value = 0
  } catch (err) {
    console.error('Search failed:', err)
    propertiesFailed.value = true
    propertiesList.value = []
    propertiesTotalPages.value = 0
  } finally {
    propertiesLoading.value = false
  }
}

watch(propertiesSearchQuery, () => {
  if (propertiesSearchDebounce) clearTimeout(propertiesSearchDebounce)
  propertiesSearchDebounce = setTimeout(runPropertiesSearch, 400)
})

watch(propertiesPage, () => {
  if (!propertiesSearchQuery.value.trim()) loadProperties()
})

// The expo is a real dated event at a real venue, so it can appear in Google's event
// results — but only if it says so in markup. Nothing on the site did.
function syncExpoEventJsonLd() {
  setExpoEventJsonLd(expoEvent(), {
    description: t('exhibition.hero.subtitle'),
    // The canonical origin, not window.location.origin: on the www host the latter
    // would point the markup at a different hostname than every other URL we publish.
    image: `${getPublicSiteUrl()}/images/branding/ethio-build-connect-banner.png`
  })
}

onMounted(() => {
  loadProperties()
  loadInterestPackages()
  syncExpoEventJsonLd()
})
// The description is translated, so the markup follows a language switch.
watch(locale, syncExpoEventJsonLd)
// The dates are a setting: the markup follows the date line when they change.
watch(() => [expoDates.startDate, expoDates.endDate], syncExpoEventJsonLd)
onUnmounted(removeExpoEventJsonLd)

// Deep-link scrolling. The target is the hash, or the form when the link only carries
// ?interest=. One scroll on mount is not enough: the sponsor band, packages, listings and
// images above the form keep arriving for a while on a phone connection, and the splash
// may still be covering the page. So the scroll re-aims on every change of page height
// (ResizeObserver on <body>) until the visitor scrolls on their own.
function deepLinkTarget() {
  const hash = route.hash || (typeof window !== 'undefined' ? window.location.hash : '')
  if (hash) return hash.replace(/^#/, '')
  if (route.query.interest) return 'register'
  return ''
}

let deepLink = null
function stopDeepLink() {
  if (!deepLink) return
  deepLink.ro?.disconnect()
  clearInterval(deepLink.splashPoll)
  clearTimeout(deepLink.idleTimer)
  for (const ev of ['wheel', 'touchmove', 'keydown']) window.removeEventListener(ev, deepLink.onUser)
  deepLink = null
}

function scrollToHash() {
  const id = deepLinkTarget()
  if (!id || typeof window === 'undefined') return
  stopDeepLink()
  const state = { ro: null, splashPoll: null, idleTimer: null, onUser: null, first: true }
  deepLink = state
  const navOffset = () => {
    const nav = document.querySelector('.site-nav__bar')
    return (nav ? nav.getBoundingClientRect().bottom : 0) + 16
  }
  const aim = () => {
    const el = document.getElementById(id)
    if (!el || document.querySelector('.splash-screen')) return
    const delta = el.getBoundingClientRect().top - navOffset()
    if (Math.abs(delta) > 2) {
      window.scrollTo({ top: window.scrollY + delta, behavior: state.first ? 'smooth' : 'auto' })
      state.first = false
    }
    // Give up a while after the page last changed size; most pages settle well within this.
    clearTimeout(state.idleTimer)
    state.idleTimer = setTimeout(stopDeepLink, 15000)
  }
  state.onUser = () => stopDeepLink()
  for (const ev of ['wheel', 'touchmove', 'keydown']) window.addEventListener(ev, state.onUser, { passive: true })
  if ('ResizeObserver' in window) {
    state.ro = new ResizeObserver(aim)
    state.ro.observe(document.body)
  }
  // Until the splash goes, poll; the first aim after it is gone is the smooth one.
  state.splashPoll = setInterval(() => {
    if (document.querySelector('.splash-screen')) return
    clearInterval(state.splashPoll)
    aim()
  }, 100)
  nextTick(aim)
}

onMounted(scrollToHash)
onUnmounted(stopDeepLink)
watch(() => [route.hash, route.query.interest], scrollToHash)

// Partners list (all sponsored organizations, including exclusive)
const partnersList = ref([])
onMounted(async () => {
  try {
    partnersList.value = await getExclusiveOrganizations()
  } catch (err) {
    console.error('Failed to load partners:', err)
  }
})

const whoAttends = [
  { key: 'developers', titleKey: 'exhibition.whoAttends.developers', descKey: 'exhibition.whoAttends.developersDesc' },
  { key: 'proptech', titleKey: 'exhibition.whoAttends.proptech', descKey: 'exhibition.whoAttends.proptechDesc' },
  { key: 'architects', titleKey: 'exhibition.whoAttends.architects', descKey: 'exhibition.whoAttends.architectsDesc' },
  { key: 'government', titleKey: 'exhibition.whoAttends.government', descKey: 'exhibition.whoAttends.governmentDesc' },
  { key: 'construction', titleKey: 'exhibition.whoAttends.construction', descKey: 'exhibition.whoAttends.constructionDesc' },
  { key: 'brokers', titleKey: 'exhibition.whoAttends.brokers', descKey: 'exhibition.whoAttends.brokersDesc' },
  { key: 'investors', titleKey: 'exhibition.whoAttends.investors', descKey: 'exhibition.whoAttends.investorsDesc' },
  { key: 'homebuyers', titleKey: 'exhibition.whoAttends.homebuyers', descKey: 'exhibition.whoAttends.homebuyersDesc' }
]
</script>

<style scoped>
.exhibition-landing {
  font-family: system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
}
</style>
