import fs from 'node:fs/promises'
import path from 'node:path'
import shipped from '../src/shared/expoDates.default.js'

/**
 * The Expo's dates at build time.
 *
 * The dates are a setting a super admin edits on the server. A running page asks the server for
 * them, but three things are written when the site is built and cannot ask: the first paint of
 * the app (before the server has answered), the prerendered marketing pages, and the static files
 * (`index.html`, `llms.txt`). So the build reads the setting once from the live site and writes
 * those with it. When the server cannot be reached, or does not know the setting yet, the build
 * uses the shipped default and still succeeds.
 *
 * After a super admin changes the dates, the running site follows at once; the static files
 * follow at the next build of the site.
 */
const LIVE_API = 'https://ethiobuildconnect.et/api/v1'

let loading = null

export function buildExpoDates(log = () => {}) {
  if (!loading) loading = load(log)
  return loading
}

async function load(log) {
  if (process.env.VITEST || process.env.EXPO_DATES_OFFLINE) return shipped
  const configured = (process.env.VITE_API_BASE_URL || '').trim()
  const base = /^https?:\/\//.test(configured) ? configured : LIVE_API
  const url = `${base.replace(/\/$/, '')}/public/display-settings`
  try {
    const response = await fetch(url, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(15000)
    })
    if (!response.ok) throw new Error(`answered ${response.status}`)
    const expo = (await response.json())?.expo
    if (!expo?.startDate || !expo?.endDate || !expo?.texts) throw new Error('has no Expo dates yet')
    log(`expo dates: ${expo.texts.expo_dates} (from ${url})`)
    return { ...expo, texts: { ...shipped.texts, ...expo.texts } }
  } catch (error) {
    log(`expo dates: ${url} ${error.message}; using the shipped ${shipped.texts.expo_dates}`)
    return shipped
  }
}

/** Same rule as `fillExpo` in src/shared/expoDates.js, without the reactive store. */
export function fillWith(text, texts) {
  return text.replace(/\{\{(expo_[a-z_]+)\}\}/g, (whole, name) => texts[name] ?? whole)
}

/**
 * Gives the app the build's dates (`__EXPO_DATES__`), and writes them into `index.html` and the
 * text files copied from `public/`.
 */
export default function expoDatesPlugin() {
  let outDir = 'dist'
  return {
    name: 'ethio-expo-dates',
    async config() {
      const dates = await buildExpoDates((m) => console.log(m))
      return { define: { __EXPO_DATES__: JSON.stringify(dates) } }
    },
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
    },
    async transformIndexHtml(html) {
      return fillWith(html, (await buildExpoDates()).texts)
    },
    async closeBundle() {
      const { texts } = await buildExpoDates()
      const file = path.join(outDir, 'llms.txt')
      try {
        await fs.writeFile(file, fillWith(await fs.readFile(file, 'utf8'), texts), 'utf8')
      } catch {
        // No such file in this build (a dev server, or a test build): nothing to fill.
      }
    }
  }
}
