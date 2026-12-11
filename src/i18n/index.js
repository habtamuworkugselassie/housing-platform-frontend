import { createI18n } from 'vue-i18n'
import en from './locales/en.json'

// English ships with the app; Amharic (about 260 KB) is fetched only for readers who use it, so
// everyone else no longer downloads and parses it on every page.
const loaders = {
  am: () => import('./locales/am.json')
}

const i18n = createI18n({
  legacy: false,
  locale: 'en',
  fallbackLocale: 'en',
  messages: {
    en,
    // Until dedicated catalogs exist, Oromo and Arabic use English copy (all keys resolve).
    om: en,
    ar: en
  }
})

/** Makes sure the messages for `code` are in memory; resolves at once for English and loaded languages. */
export async function ensureLocaleMessages(code) {
  const load = loaders[code]
  if (!load || i18n.global.availableLocales.includes(code)) return
  const mod = await load()
  i18n.global.setLocaleMessage(code, mod.default)
}

export default i18n
