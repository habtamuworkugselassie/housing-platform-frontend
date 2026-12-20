import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { contentLanguageFor } from '@/shared/api/contentLanguage'

// A public page reads its records in the reader's language. Changing language keeps the same
// page, so App.vue keys the page by that language: it loads afresh and no manual refresh is needed.
describe('changing language reloads a public page’s records', () => {
  const app = readFileSync('src/App.vue', 'utf8')

  it('keys every page by the language its records are read in', () => {
    expect(app.match(/<router-view[^>]*:key="pageKey"/g)).toHaveLength(2)
    expect(app).toMatch(/pageKey = computed\(\(\) => `\$\{portalDetail\.refresh\}:\$\{contentLanguageFor\(route\.path, 'get'\) \|\| 'en'\}`\)/)
  })

  it('gives a public page a different key in Amharic, and a portal page the same key', () => {
    const key = (path) => contentLanguageFor(path, 'get') || 'en'
    expect(key('/am/marketplace/properties')).not.toBe(key('/marketplace/properties'))
    expect(key('/am/workspace/messages')).toBe(key('/workspace/messages'))
    expect(key('/am/admin/settings')).toBe(key('/admin/settings'))
  })
})
