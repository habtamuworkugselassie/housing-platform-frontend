import { reactive } from 'vue'
import i18n from './index'
import api from '@/shared/api/client'
import { fillExpo } from '@/shared/expoDates'

/**
 * The runtime half of automatic translation (the compile-time half is vite/autoTranslate.js).
 *
 * `$tr('First Name')` returns the sentence in the reader's language, or the English it was given
 * when there is no translation yet. A sentence is looked up in:
 *
 *  1. what an admin typed in Settings > Translations (loaded from the server; a correction made
 *     there shows on the site without a release), then
 *  2. the translations that ship with the app (src/i18n/auto/<language>.json), then
 *  3. the English itself.
 *
 * English needs no dictionary: the sentence is the text.
 */
const shipped = { am: () => import('./auto/am.json') }
const state = reactive({ shipped: {}, saved: {} })
const started = new Set()

export function tr(sentence) {
  const locale = i18n.global.locale.value
  if (!sentence || locale === 'en') return fillExpo(sentence)
  return fillExpo(state.saved[locale]?.[sentence] ?? state.shipped[locale]?.[sentence] ?? sentence)
}

/**
 * A sentence with values inside: `trf('Delete the building "{{name}}"?', { name })`. The sentence is
 * translated whole, so the value can sit wherever the language wants it.
 */
export function trf(sentence, values = {}) {
  return String(tr(sentence)).replace(/\{\{(\w+)\}\}/g, (whole, key) => (key in values ? String(values[key] ?? '') : whole))
}

/**
 * For a value that comes from the script (`{{ tab.label }}`, `:title="hint"`): the sentence in the
 * reader's language when the site knows it, the value itself otherwise. A name, a number or
 * something a person typed is not in the dictionary and is shown as it is.
 */
export function trv(value) {
  if (typeof value !== 'string' || !value) return value
  const locale = i18n.global.locale.value
  if (locale === 'en') return fillExpo(value)
  return fillExpo(state.saved[locale]?.[value] ?? state.shipped[locale]?.[value] ?? value)
}

/** Loads the dictionaries of a language, once. Never fails the page: without them the text is English. */
export async function ensureAutoText(locale) {
  if (!shipped[locale] || started.has(locale)) return
  started.add(locale)
  shipped[locale]()
    .then((m) => (state.shipped[locale] = m.default))
    .catch(() => started.delete(locale))
  api
    .get(`/public/translations/${locale}`)
    .then((r) => (state.saved[locale] = r.data && typeof r.data === 'object' ? r.data : {}))
    .catch(() => {})
}

/** What ships with the app for a language (the admin screen shows it beside what was typed). */
export async function shippedTranslations(locale) {
  return shipped[locale] ? (await shipped[locale]()).default : {}
}

/** The admin screen saved or removed a translation: the site shows it at once. */
export function applySavedTranslation(locale, sentence, translation) {
  const next = { ...(state.saved[locale] || {}) }
  if (translation) next[sentence] = translation
  else delete next[sentence]
  state.saved[locale] = next
}

export default {
  install(app) {
    app.config.globalProperties.$tr = tr
    app.config.globalProperties.$trv = trv
    app.config.globalProperties.$trf = trf
  }
}
