import { createApp } from 'vue'
import { installReveal } from './shared/directives/reveal'
import { createPinia } from 'pinia'
import { createHead } from '@unhead/vue'
import App from './App.vue'
import router from './router'
import i18n, { ensureLocaleMessages } from './i18n'
import autoText, { ensureAutoText } from './i18n/autoText'
import { localeFromPath } from './i18n/localeRoutes'
import { normalizeLocale } from './i18n/localeConfig'
import { initAdsTag, initAnalytics } from './utils/analytics'
import { analyticsAllowed, onConsentChange, CONSENT_GRANTED } from './utils/cookieConsent'
import { installThumbFallback } from './shared/api/client'
import './style.css'
import './styles/reveal.css'
import './styles/admin-theme.css'
import './styles/material.css'
import './styles/material-icons.css'
// Before public-design.css on purpose: the page-specific rules there must still
// win on pages that already had a considered light treatment.
import './styles/light-app.css'
import './styles/public-design.css'
import './styles/motion.css'
import { useAuthStore } from '@/features/auth'
import { followAccount } from '@/shared/favorites'

// Analytics runs only for a visitor who has said yes.
//
// This used to be an unconditional `initAnalytics()`, so Google Analytics loaded on
// arrival for everyone. It is now gated on the stored choice, and `initAnalytics` is
// idempotent, so the listener simply starts it the moment consent is given without
// waiting for a reload. A visitor who declines never loads gtag.js at all — the tag is
// not loaded-then-silenced, it is never fetched, which is also why declining costs them
// a request they would otherwise make to googletagmanager.com.
//
// Runs before mount so a returning, consenting visitor's first page_view is not lost.
if (analyticsAllowed()) initAnalytics()

// The Google Ads tag: the same consent, and public pages only. A portal page (one that asks
// for sign-in) never loads it; it is asked again on every page change, so it starts on the
// first public page a consenting visitor opens.
function adsTagIfPublic(route = router.currentRoute.value) {
  if (analyticsAllowed() && route.meta?.requiresAuth !== true) initAdsTag()
}
router.afterEach((to) => adsTagIfPublic(to))

onConsentChange((choice) => {
  if (choice !== CONSENT_GRANTED) return
  initAnalytics()
  adsTagIfPublic()
})

async function start() {
  // The language of the first screen is loaded before anything renders: the address decides
  // (`/am` is Amharic), otherwise the reader's stored choice.
  const fromUrl = localeFromPath(window.location.pathname)
  const startLocale = fromUrl !== 'en' ? fromUrl : normalizeLocale(localStorage.getItem('locale'))
  await ensureLocaleMessages(startLocale)
  ensureAutoText(startLocale)

  installThumbFallback()
  const app = createApp(App)
  const head = createHead()

  app.use(createPinia())
  app.use(head)
  app.use(router)
  app.use(i18n)
  // $tr: every piece of template text is translated through it (see vite/autoTranslate.js).
  app.use(autoText)
  installReveal(app)
  // Saved properties follow the account once someone signs in (shared/favorites.js).
  followAccount(useAuthStore())

  app.mount('#app')
}

start()
