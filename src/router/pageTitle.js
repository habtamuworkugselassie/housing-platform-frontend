/**
 * The browser tab's title, in the reader's language, on every page (the owner, 2026-12-22).
 *
 * A page search engines are offered has a written title (`routeSeo.js`). Every other page (an
 * order form, a portal screen, a record) used to fall back to one English sentence, on the Amharic
 * site too. Such a page now takes its title from its own heading, which is already in the reader's
 * language: no list of pages to keep, and a new page has a title the day it is added.
 */
import { tr } from '@/i18n/autoText'

const SITE = 'Ethio Build Connect'
const SITE_AM = 'ኢትዮ ቢልድ ኮኔክት'

/** True on the Amharic site (`/am/...`). */
export function onAmharicPage(pathname = typeof window !== 'undefined' ? window.location.pathname : '') {
  return /^\/am(\/|$)/.test(String(pathname || ''))
}

/** The site's name as the reader's language writes it. */
export function siteName(pathname) {
  return onAmharicPage(pathname) ? SITE_AM : SITE
}

/**
 * A title a page composed in English ("Rebar 12mm - Abay | Ethio Build Connect") as the reader's
 * language writes it: a whole sentence that has Amharic is replaced, and the site's name always.
 */
export function titleInReadersLanguage(title, pathname) {
  const text = String(title || '')
  if (!onAmharicPage(pathname)) return text
  const whole = tr(text)
  return (whole && whole !== text ? whole : text).split(SITE).join(SITE_AM)
}

// Pages that compose their own title (a record's name) through `useDynamicSeo`.
let ownTitles = 0
/** A page that gives its own title says so, and the heading is not followed while it is shown. */
export function claimTitle() {
  ownTitles += 1
}
export function releaseTitle() {
  ownTitles = Math.max(0, ownTitles - 1)
}

let following = 0
let observer = null

function headingText() {
  if (typeof document === 'undefined') return ''
  for (const h of document.querySelectorAll('h1')) {
    // A pop-up's own heading is not the page's.
    if (h.closest('[role="dialog"]')) continue
    const text = (h.textContent || '').replace(/\s+/g, ' ').trim()
    if (text) return text
  }
  return ''
}

/** Stops following the heading: the next page is arriving. */
export function stopFollowingHeading() {
  following += 1
  if (observer) observer.disconnect()
  observer = null
}

/**
 * Keeps the tab's title equal to the page's heading until the next navigation. The heading often
 * arrives after its record loads, and changes when the reader switches language. `without` is the
 * title while the page shows no heading.
 */
export function followHeading(pathname, without = '') {
  stopFollowingHeading()
  if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return
  const turn = following
  let last = ''
  const apply = () => {
    if (turn !== following || ownTitles > 0) return
    const heading = headingText()
    if (heading === last) return
    last = heading
    const name = siteName(pathname)
    // A heading that went away (the page before, a loading screen) takes its title with it.
    if (!heading) {
      if (without) document.title = without
      return
    }
    document.title = heading.includes(name) ? heading : `${heading} | ${name}`
  }
  apply()
  observer = new MutationObserver(apply)
  observer.observe(document.body, { childList: true, subtree: true, characterData: true })
}
