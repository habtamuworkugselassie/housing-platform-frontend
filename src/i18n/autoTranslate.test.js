import { describe, expect, it, vi, beforeEach } from 'vitest'
import { compile } from '@vue/compiler-dom'
import * as Vue from 'vue'
import { mount } from '@vue/test-utils'
import { autoTranslateTransform, scriptSentences, sentenceOf } from '../../vite/autoTranslate.js'

/** Compiles a template the way the app build does, and says which sentences it found. */
function build(template) {
  const found = []
  const { code } = compile(template, { mode: 'module', prefixIdentifiers: true, nodeTransforms: [autoTranslateTransform((s) => found.push(s))] })
  return { code, found }
}

describe('automatic translation of template text', () => {
  it('sends every piece of text a person reads through $tr, with nobody marking it', () => {
    const { code, found } = build('<div><label>First Name</label><input placeholder="Search here" title="Find a company" /><img alt="Company logo" src="x.png" /></div>')
    expect(found).toEqual(['First Name', 'Search here', 'Find a company', 'Company logo'])
    expect(code).toContain('(_ctx.$tr || String)("First Name")')
    expect(code).toContain('placeholder: (_ctx.$tr || String)("Search here")')
    expect(code).toContain('alt: (_ctx.$tr || String)("Company logo")')
    // Nothing of it is left as fixed text.
    expect(code).not.toMatch(/"First Name"(?!\))/)
  })

  it('keeps the space around text that sits beside a value', () => {
    const { code, found } = build('<p>Total: {{ n }} items left</p>')
    expect(found).toEqual(['Total:', 'items left'])
    expect(code).toContain('(_ctx.$tr || String)("Total:") + " "')
    expect(code).toContain('" " + (_ctx.$tr || String)("items left")')
  })

  it('leaves alone what is not a sentence: icons, code, marked elements, bound values, brand names', () => {
    const { code, found } = build(
      '<div><span class="material-icons">arrow_back</span><code>npm run build</code><label data-no-translate>Website</label>' +
        '<p :title="tip">{{ $t("common.save") }}</p><img alt="Ethio Build Connect" src="l.png" /><b>ETB</b><span>42</span></div>'
    )
    expect(found).toEqual([])
    expect(code).not.toContain('_ctx.$tr ||')
  })

  it('translates a value that comes from the script when it is a sentence the site knows', () => {
    const { code, found } = build('<div><p :title="tip">{{ tab.label }}</p><b>{{ open ? "Close it" : "Open it" }}</b><i>{{ $t("common.save") }}</i><u data-no-translate>{{ company.name }}</u></div>')
    expect(code).toContain('(_ctx.$trv || ((v) => v))(_ctx.tab.label)')
    expect(code).toContain('title: (_ctx.$trv || ((v) => v))(_ctx.tip)')
    // Both halves of a choice are listed, so they get a translation.
    expect(found).toEqual(['Close it', 'Open it'])
    // Already translated, or marked as never translated: left as written.
    expect(code).toContain('_toDisplayString(_ctx.$t("common.save"))')
    expect(code).toContain('_toDisplayString(_ctx.company.name)')
  })

  it('lists the sentences a script holds for the page, and not the names the code uses', () => {
    const vue = `<template><p>Not from here</p></template>
<script setup>
const tabs = [{ key: 'all', label: 'All orders' }, { key: 'x', label: 'done', to: { name: 'PropertyDetails' } }]
const cls = { title: 'bg-primary-600 text-white' }
error.value = e.response?.data?.message || 'Could not load the orders.'
notice.value = tr('Saved. It shows on the site at once.')
const many = { label: \`\${n} left\` }
</script>`
    expect(scriptSentences(vue, 'A.vue')).toEqual(['All orders', 'Could not load the orders.', 'Saved. It shows on the site at once.'])
  })

  it('knows a sentence from something that is not one', () => {
    expect(sentenceOf('  View all\n   photos ')).toBe('View all photos')
    expect(sentenceOf('→')).toBe('')
    expect(sentenceOf('10 / 20')).toBe('')
    expect(sentenceOf('Ethio Build Connect')).toBe('')
    expect(sentenceOf('ለመጎብኘት')).toBe('')
  })
})

describe('$tr at run time', () => {
  beforeEach(() => vi.resetModules())

  it('returns the typed translation first, then the shipped one, then the English', async () => {
    vi.doMock('@/shared/api/client', () => ({ default: { get: vi.fn().mockResolvedValue({ data: { 'Write a Review': 'ግምገማ ጻፍ (typed)' } }) } }))
    const i18n = (await import('./index')).default
    const { tr, trv, ensureAutoText, applySavedTranslation } = await import('./autoText')

    i18n.global.locale.value = 'en'
    expect(tr('Write a Review')).toBe('Write a Review')

    i18n.global.locale.value = 'am'
    expect(tr('Write a Review')).toBe('Write a Review') // nothing loaded yet: English, never blank
    await ensureAutoText('am')
    await vi.waitFor(() => expect(tr('Write a Review')).toBe('ግምገማ ጻፍ (typed)'))
    await vi.waitFor(() => expect(tr('View all photos')).toBe('ሁሉንም ፎቶዎች ይመልከቱ')) // shipped with the app
    expect(tr('A sentence nobody translated yet')).toBe('A sentence nobody translated yet')
    // A value from the script: translated when known; a name, a number or nothing is left as it is.
    expect(trv('View all photos')).toBe('ሁሉንም ፎቶዎች ይመልከቱ')
    expect(trv('Merit Properties PLC')).toBe('Merit Properties PLC')
    expect(trv(42)).toBe(42)
    expect(trv(null)).toBe(null)

    // What the admin screen saves shows at once, and removing it falls back.
    applySavedTranslation('am', 'A sentence nobody translated yet', 'አዲስ')
    expect(tr('A sentence nobody translated yet')).toBe('አዲስ')
    applySavedTranslation('am', 'A sentence nobody translated yet', '')
    expect(tr('A sentence nobody translated yet')).toBe('A sentence nobody translated yet')
    i18n.global.locale.value = 'en'
  })
})

describe('a page compiled this way, on the real site', () => {
  beforeEach(() => vi.resetModules())

  /** Compiles a template as the build does and returns it as a component. */
  function component(template) {
    const { code } = compile(template, { mode: 'function', prefixIdentifiers: true, nodeTransforms: [autoTranslateTransform()] })
    return { render: new Function('Vue', code)(Vue) }
  }

  it('shows English, switches to Amharic with the language, and never breaks without $tr', async () => {
    vi.doMock('@/shared/api/client', () => ({ default: { get: vi.fn().mockResolvedValue({ data: {} }) } }))
    const i18n = (await import('./index')).default
    const autoText = (await import('./autoText')).default
    const { ensureAutoText } = await import('./autoText')
    const page = component('<section><button title="Previous image">View all photos</button><p>Total: {{ 3 }} items</p></section>')

    i18n.global.locale.value = 'en'
    const w = mount(page, { global: { plugins: [i18n, autoText] } })
    expect(w.find('button').text()).toBe('View all photos')
    expect(w.find('button').attributes('title')).toBe('Previous image')
    expect(w.find('p').text()).toBe('Total: 3 items')

    i18n.global.locale.value = 'am'
    await ensureAutoText('am')
    await vi.waitFor(() => expect(w.find('button').text()).toBe('ሁሉንም ፎቶዎች ይመልከቱ'))
    expect(w.find('button').attributes('title')).toBe('ቀዳሚ ምስል')
    // A sentence with no Amharic yet stays readable, in English.
    expect(w.find('p').text()).toBe('Total: 3 items')
    i18n.global.locale.value = 'en'

    // Mounted where $tr was never installed: plain English, no error.
    expect(mount(page).find('button').text()).toBe('View all photos')
  })
})
