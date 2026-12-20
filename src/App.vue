<template>
  <!-- Splash: only on home "/" and only first time per session -->
  <SplashScreen
    v-if="showSplash"
    :app-title="$t('common.appName')"
    :auto-dismiss-ms="8000"
    @dismiss="onSplashDismiss"
  />
  <div class="site-shell min-h-screen flex flex-col" :class="{ 'is-revealing': isRevealing }">
    <!-- Above the nav, and only on the days it is scheduled for. It removes itself; see
         shared/seasonalGreetings.js. -->
    <SeasonalGreetingBanner v-if="!route.meta?.hideLayout" />
    <NavBar v-if="!route.meta?.hideLayout" />
    <!-- app-canvas scopes the light theme (styles/light-app.css). The nav,
         footer and support chat sit outside it and keep the dark brand frame. -->
    <div class="app-canvas flex-1 min-h-0 flex flex-col">
      <PublicLayout v-if="isPublicRoute && !route.meta?.hideLayout">
        <template v-if="isExhibitionLanding" #top>
          <ExhibitionTopSection />
          <LandingHero />
        </template>
        <router-view :key="pageKey" />
      </PublicLayout>
      <router-view v-else :key="pageKey" />
      <!-- Details and forms opened from inside the admin portal or the workspace (see
           router/portalDetail.js). Inside app-canvas, so they look as they do as pages. -->
      <PortalDetailPopUp />
      <!-- Confirm, prompt and notice pop-ups (shared/dialogs.js), above everything else. -->
      <AppDialogs />
    </div>
    <Footer v-if="!route.meta?.hideLayout" />
    <PublicSupportChat v-if="!route.meta?.hideLayout" />
    <!-- Rendered on every route, including the ones that hide the rest of the layout:
         analytics would otherwise load there without ever having asked. -->
    <CookieConsentBanner />
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { stripLocale } from '@/i18n/localeRoutes'
import { NavBar, PublicLayout, Footer, LandingHero, SplashScreen, PublicSupportChat, CookieConsentBanner, SeasonalGreetingBanner } from '@/shared/components'
import AppDialogs from '@/shared/components/AppDialogs.vue'
import PortalDetailPopUp from '@/shared/components/PortalDetailPopUp.vue'
import { portalDetail } from '@/router/portalDetail'
import { contentLanguageFor } from '@/shared/api/contentLanguage'
import ExhibitionTopSection from '@/features/exhibition/components/ExhibitionTopSection.vue'
import { useDisplaySettings } from '@/shared/composables/useDisplaySettings'

const { loadDisplaySettings } = useDisplaySettings()
loadDisplaySettings()

const SPLASH_SHOWN_KEY = 'splashShown'

const route = useRoute()

// A public page reads its records in the reader's language (shared/api/contentLanguage.js). When
// the language changes the page stays the same, so nothing would read them again: the key makes it
// load afresh, and the records come in the new language without a manual refresh. A portal page
// always reads the stored English, so changing language there reloads nothing and loses no form.
const pageKey = computed(() => `${portalDetail.refresh}:${contentLanguageFor(route.path, 'get') || 'en'}`)

function shouldShowSplash() {
  if (typeof sessionStorage === 'undefined') return false
  return stripLocale(route.path) === '/' && !sessionStorage.getItem(SPLASH_SHOWN_KEY)
}

const showSplash = ref(shouldShowSplash())

// Plays the staggered "the page assembles" entrance once, right after the
// splash is dismissed. Kept on only for the length of the animation so later
// re-renders don't replay it.
const isRevealing = ref(false)
let revealTimer = null

function onSplashDismiss() {
  if (typeof sessionStorage !== 'undefined') {
    sessionStorage.setItem(SPLASH_SHOWN_KEY, '1')
  }
  showSplash.value = false
  isRevealing.value = true
  if (revealTimer) clearTimeout(revealTimer)
  revealTimer = setTimeout(() => {
    isRevealing.value = false
  }, 1800)
}

// When user navigates to "/", show splash only if not shown this session
watch(
  () => route.path,
  (path) => {
    if (path === '/' && !showSplash.value && !sessionStorage?.getItem(SPLASH_SHOWN_KEY)) {
      showSplash.value = true
    }
    if (path !== '/') {
      showSplash.value = false
    }
  },
  { immediate: false }
)

// Public routes are those without requiresAuth meta
const isPublicRoute = computed(() => {
  return route.meta?.requiresAuth !== true
})

// Exhibition landing: show sponsor carousel above content; side panels sit below it.
const EXHIBITION_LANDING_PATHS = new Set(['/'])
const isExhibitionLanding = computed(() =>
  EXHIBITION_LANDING_PATHS.has(stripLocale(route.path))
)
</script>
