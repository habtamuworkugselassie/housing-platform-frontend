import { afterEach, describe, expect, it, vi } from 'vitest'
import { translationsApi } from './translations.api'

function respond(map: Record<string, unknown>) {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    const body = map[url]
    return body === undefined ? { ok: false, status: 404, json: async () => ({}) } : { ok: true, status: 200, json: async () => body }
  }))
}

describe('translationsApi.sentences', () => {
  afterEach(() => vi.unstubAllGlobals())

  it("lists the site's and the mobile app's sentences once each, saying where they appear", async () => {
    respond({
      '/i18n/strings.json': [{ text: 'Retry', files: ['src/a.vue'] }, { text: 'Contact', files: ['src/b.vue'] }],
      '/i18n/mobile-strings.json': [{ text: 'Retry', files: ['lib/x.dart'] }, { text: 'My bids', files: ['lib/y.dart'] }]
    })
    const list = await translationsApi.sentences()
    expect(list.map((s) => s.text)).toEqual(['Contact', 'My bids', 'Retry'])
    expect(list.find((s) => s.text === 'Retry')!.files).toEqual(['src/a.vue', 'mobile app: lib/x.dart'])
    expect(list.find((s) => s.text === 'My bids')!.files).toEqual(['mobile app: lib/y.dart'])
  })

  it("still lists the site's sentences when the app's list is missing", async () => {
    respond({ '/i18n/strings.json': [{ text: 'Retry', files: ['src/a.vue'] }] })
    expect((await translationsApi.sentences()).map((s) => s.text)).toEqual(['Retry'])
  })
})
