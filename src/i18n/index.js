import { createI18n } from 'vue-i18n'
import en from './locales/en.json'
import { fillExpo } from '@/shared/expoDates'

// English ships with the app; Amharic (about 260 KB) is fetched only for readers who use it, so
// everyone else no longer downloads and parses it on every page.
const loaders = {
  am: () => import('./locales/am.json')
}

/**
 * A text names the Expo's dates as `{{expo_dates}}` (shared/expoDates.js). vue-i18n reads a brace
 * as its own placeholder, so each one is wrapped as a literal here and comes out of `t()` as
 * written; `postTranslation` then puts the date in.
 */
export function keepExpoPlaceholders(messages) {
  return JSON.parse(JSON.stringify(messages).replace(/\{\{(expo_[a-z_]+)\}\}/g, "{'{{$1}}'}"))
}

const english = keepExpoPlaceholders(en)

const i18n = createI18n({
  legacy: false,
  locale: 'en',
  fallbackLocale: 'en',
  // A text names the Expo's dates by placeholder; the dates are a setting (shared/expoDates.js).
  postTranslation: (text) => fillExpo(text),
  messages: {
    en: english,
    // Until dedicated catalogs exist, Oromo and Arabic use English copy (all keys resolve).
    om: english,
    ar: english
  }
})

/** Makes sure the messages for `code` are in memory; resolves at once for English and loaded languages. */
export async function ensureLocaleMessages(code) {
  const load = loaders[code]
  if (!load || i18n.global.availableLocales.includes(code)) return
  const mod = await load()
  i18n.global.setLocaleMessage(code, keepExpoPlaceholders(mod.default))
}

export default i18n
