import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { compile } from '@vue/compiler-dom'
import { autoTranslateTransform, holdsPageText, scriptSentences } from '../../vite/autoTranslate.js'
import am from './auto/am.json'
import enKeyed from './locales/en.json'
import amKeyed from './locales/am.json'
import { seoByRouteName, amSeoByRouteName } from '@/router/routeSeo'

/**
 * Nothing on the site may be left in English for an Amharic reader (the owner, 2026-12-22).
 *
 * These read the site the way the build does and fail when a sentence has no Amharic, so a page
 * cannot ship half translated and wait for someone to notice. Add the Amharic to
 * `src/i18n/auto/am.json` (or `locales/am.json` for keyed text) in the same change, and flag it in
 * `docs/amharic-review.csv` when it was not written by a native reader.
 */
const ETHIOPIC = /[\u1200-\u139F]/

function filesUnder(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? filesUnder(path.join(dir, e.name)) : [path.join(dir, e.name)]))
}

/** Every sentence the build lists, with one file it was found in. */
function sentencesOfTheSite() {
  const found = new Map()
  const seen = (sentence, file) => found.has(sentence) || found.set(sentence, file)
  for (const file of filesUnder('src').map((f) => f.split(path.sep).join('/'))) {
    if (!holdsPageText(file)) continue
    const source = fs.readFileSync(file, 'utf8')
    for (const sentence of scriptSentences(source, file)) seen(sentence, file)
    if (!file.endsWith('.vue')) continue
    const from = source.indexOf('<template')
    const to = source.lastIndexOf('</template>')
    if (from < 0 || to < 0) continue
    const template = source.slice(source.indexOf('>', from) + 1, to)
    compile(template, { mode: 'module', prefixIdentifiers: true, expressionPlugins: ['typescript'], onError: () => {}, onWarn: () => {}, nodeTransforms: [autoTranslateTransform((s) => seen(s, file))] })
  }
  return found
}

/** Every text of a keyed dictionary, with its address: `legal.privacy.sections.0.body`. */
function leaves(node, at = '') {
  if (node && typeof node === 'object') return Object.entries(node).flatMap(([k, v]) => leaves(v, at ? `${at}.${k}` : k))
  return [[at, node]]
}

describe('nothing is left in English for an Amharic reader', () => {
  it('every sentence written in a page or a script has Amharic', () => {
    const site = sentencesOfTheSite()
    // It did read the site: an empty list would pass for the wrong reason.
    expect(site.size).toBeGreaterThan(1000)
    expect(site.has('Could not load the ledger')).toBe(true)
    const missing = [...site].filter(([sentence]) => !am[sentence]).map(([sentence, file]) => `${file}: ${sentence}`)
    expect(missing).toEqual([])
  }, 120000)

  it('every keyed text has Amharic, the legal pages included', () => {
    const amharic = Object.fromEntries(leaves(amKeyed))
    // The same in every language: a brand, a code, an example address, a name the code uses.
    const sameEverywhere = /^(Facebook|Instagram|LinkedIn|YouTube|X \/ Twitter|HVAC|AICC|EBC-XXXXXX|delete-account|Google Analytics 4 \(Google\))$|@|^\{\{\w+\}\}$|^[a-z][A-Za-z_.:<>, -]*$/
    const english = leaves(enKeyed).filter(([, text]) => typeof text === 'string' && /[A-Za-z]{3,}/.test(text.replace(/\{[^}]*\}/g, '').replace(/\bX+\b/g, '')) && !sameEverywhere.test(text))
    const missing = english.filter(([key]) => !ETHIOPIC.test(String(amharic[key] ?? ''))).map(([key]) => key)
    expect(missing).toEqual([])
  })

  it('every page has an Amharic title and description', () => {
    const missing = Object.keys(seoByRouteName).filter((name) => !ETHIOPIC.test(amSeoByRouteName[name]?.title || '') || !ETHIOPIC.test(amSeoByRouteName[name]?.description || ''))
    expect(missing).toEqual([])
  })
})
