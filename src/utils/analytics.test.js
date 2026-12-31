import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const tags = () => [...document.head.querySelectorAll('script[src*="googletagmanager.com/gtm.js"]')]

describe('the Google Ads tag', () => {
  beforeEach(() => {
    vi.resetModules()
    tags().forEach((s) => s.remove())
    delete window.dataLayer
    delete window.gtag
  })
  afterEach(() => vi.unstubAllEnvs())

  it('is loaded once, with the account’s container', async () => {
    vi.stubEnv('DEV', false)
    const { initAdsTag } = await import('./analytics')
    initAdsTag()
    initAdsTag()
    expect(tags()).toHaveLength(1)
    expect(tags()[0].src).toBe('https://www.googletagmanager.com/gtm.js?id=GTM-WNRR75GJ')
    expect(tags()[0].async).toBe(true)
    expect(window.dataLayer).toHaveLength(1)
  })

  it('is not loaded on the dev server', async () => {
    vi.stubEnv('DEV', true)
    const { initAdsTag } = await import('./analytics')
    initAdsTag()
    expect(tags()).toHaveLength(0)
  })

  it('is switched off by an empty id', async () => {
    vi.stubEnv('DEV', false)
    vi.stubEnv('VITE_GOOGLE_ADS_TAG_ID', '')
    const { initAdsTag } = await import('./analytics')
    initAdsTag()
    expect(tags()).toHaveLength(0)
  })
})
