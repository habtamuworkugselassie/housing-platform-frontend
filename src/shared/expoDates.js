import { reactive } from 'vue'
import shipped from './expoDates.default.js'

/**
 * The Expo's dates. They are a setting a super admin edits (Admin > Settings > Expo), served with
 * the public display settings as `expo`: the two dates and every written form of them, by name.
 *
 * No page writes the date. A text names it with a placeholder, `{{expo_dates}}`,
 * `{{expo_ethiopian_dates_am}}` and so on (the names are the server's: `ExpoDates.placeholders()`),
 * and `fillExpo` puts the current words in. Every `$t`, `$tr` and `tr()` text is filled by itself.
 *
 * Until the server answers, the page shows what the build knew: the setting as it was when the
 * site was built (vite/expoDates.js), or the file beside this one.
 */
/* global __EXPO_DATES__ */
const initial = typeof __EXPO_DATES__ !== 'undefined' && __EXPO_DATES__ ? __EXPO_DATES__ : shipped

export const expoDates = reactive({
  startDate: initial.startDate,
  endDate: initial.endDate,
  texts: { ...shipped.texts, ...initial.texts }
})

/** Takes the `expo` part of the display settings. Anything unusable leaves the dates as they are. */
export function applyExpoDates(expo) {
  if (!expo || !expo.startDate || !expo.endDate || !expo.texts) return
  expoDates.startDate = expo.startDate
  expoDates.endDate = expo.endDate
  expoDates.texts = { ...expoDates.texts, ...expo.texts }
}

/** Puts the date's words where a text names them. `texts` is given only by the build. */
export function fillExpo(text, texts = expoDates.texts) {
  if (typeof text !== 'string' || !text.includes('{{expo_')) return text
  return text.replace(/\{\{(expo_[a-z_]+)\}\}/g, (whole, name) => texts[name] ?? whole)
}

/**
 * The first and last moment of the Expo, for the countdown and the event markup. Times are +03:00
 * (Africa/Addis_Ababa, no daylight saving); the page names days, not hours, so the day's edges
 * are used.
 */
export function expoPeriod(dates = expoDates) {
  return {
    startDate: `${dates.startDate}T00:00:00+03:00`,
    endDate: `${dates.endDate}T23:59:59+03:00`
  }
}
