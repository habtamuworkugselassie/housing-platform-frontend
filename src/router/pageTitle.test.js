// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

vi.mock('@/i18n/autoText', () => ({ tr: (s) => (s === 'Marketplace - Ethio Build Connect' ? 'ገበያ - ኢትዮ ቢልድ ኮኔክት' : s), trf: (s) => s, trv: (s) => s }))

import { followHeading, stopFollowingHeading, titleInReadersLanguage, siteName, claimTitle, releaseTitle } from './pageTitle'
import { defaultSeo, amDefaultSeo } from './routeSeo'

const ETHIOPIC = /[\u1200-\u139F]/
const tick = () => new Promise((r) => setTimeout(r, 0))

describe('the browser tab title, in the reader\'s language', () => {
  beforeEach(() => {
    stopFollowingHeading()
    document.body.innerHTML = ''
    document.title = 'before'
  })

  it('takes a page\'s title from its own heading, as soon as the heading arrives', async () => {
    followHeading('/am/marketplace/properties/p1/purchase')
    expect(document.title).toBe('before')
    document.body.innerHTML = '<main><h1> የግዢ ትዕዛዝ ያስገቡ </h1></main>'
    await tick()
    expect(document.title).toBe('የግዢ ትዕዛዝ ያስገቡ | ኢትዮ ቢልድ ኮኔክት')
    expect(document.title).not.toMatch(/[A-Za-z]{3}/)
  })

  it('drops a heading that went away, so the page before does not name this one', async () => {
    document.body.innerHTML = '<h1>ያለፈው ገጽ</h1>'
    followHeading('/am/marketplace/orders/new', 'ኢትዮ ቢልድ ኮኔክት')
    expect(document.title).toBe('ያለፈው ገጽ | ኢትዮ ቢልድ ኮኔክት')
    document.body.innerHTML = '<p>…</p>'
    await tick()
    expect(document.title).toBe('ኢትዮ ቢልድ ኮኔክት')
  })

  it('names the site in English on the English site, and ignores a pop-up\'s heading', async () => {
    document.body.innerHTML = '<div role="dialog"><h1>Resolve this report</h1></div><h1>Reported content</h1>'
    followHeading('/admin/reports')
    expect(document.title).toBe('Reported content | Ethio Build Connect')
  })

  it('stops at the next page, and leaves a page that gives its own title alone', async () => {
    followHeading('/workspace')
    stopFollowingHeading()
    document.body.innerHTML = '<h1>Old page</h1>'
    await tick()
    expect(document.title).toBe('before')

    claimTitle()
    followHeading('/marketplace/listings/rebar')
    document.body.innerHTML = '<h1>Rebar 12mm</h1>'
    await tick()
    expect(document.title).toBe('before')
    releaseTitle()
  })

  it('writes a title a page composed in the reader\'s language', () => {
    expect(titleInReadersLanguage('Rebar 12mm - Abay | Ethio Build Connect', '/am/marketplace/listings/rebar')).toBe('Rebar 12mm - Abay | ኢትዮ ቢልድ ኮኔክት')
    expect(titleInReadersLanguage('Marketplace - Ethio Build Connect', '/am/marketplace')).toBe('ገበያ - ኢትዮ ቢልድ ኮኔክት')
    expect(titleInReadersLanguage('Rebar 12mm | Ethio Build Connect', '/marketplace/listings/rebar')).toBe('Rebar 12mm | Ethio Build Connect')
    expect(siteName('/am')).toBe('ኢትዮ ቢልድ ኮኔክት')
  })

  it('has an Amharic title for a page with none of its own', () => {
    expect(amDefaultSeo.title).toMatch(ETHIOPIC)
    expect(amDefaultSeo.description).toMatch(ETHIOPIC)
    expect(amDefaultSeo.title).not.toBe(defaultSeo.title)
  })

  it('lets no page write the site\'s name into a title except through useDynamicSeo', () => {
    // document.title set by hand is a title nobody translates.
    const SRC = path.resolve(__dirname, '..')
    const allowed = ['router/index.js', 'router/pageTitle.js', 'utils/seo.js', 'shared/components/PortalDetailPopUp.vue']
    const faults = []
    const walk = (dir) => {
      for (const name of fs.readdirSync(dir)) {
        const file = path.join(dir, name)
        if (fs.statSync(file).isDirectory()) { walk(file); continue }
        const rel = path.relative(SRC, file).split(path.sep).join('/')
        if (!/\.(vue|js|ts)$/.test(name) || /\.test\./.test(name) || allowed.includes(rel)) continue
        if (/document\.title\s*=/.test(fs.readFileSync(file, 'utf8'))) faults.push(rel)
      }
    }
    walk(SRC)
    expect(faults).toEqual([])
  })
})
