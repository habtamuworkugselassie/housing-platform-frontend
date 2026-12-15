import { describe, it, expect, vi, afterEach } from 'vitest'
import { thumbUrl, originalOfThumb, installThumbFallback } from './client'

describe('thumbUrl', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('points a public upload at its resized copy in production', () => {
    vi.stubEnv('PROD', true)
    expect(thumbUrl('/api/v1/uploads/properties/p1/a.webp', 640)).toMatch(/\/img\/640\/properties\/p1\/a\.webp$/)
    expect(thumbUrl('/api/v1/uploads/organizations/o1/logo.PNG', 320)).toMatch(/\/img\/320\/organizations\/o1\/logo\.PNG$/)
  })

  it('keeps the original for videos, private files, outside links, empty values, and outside production', () => {
    vi.stubEnv('PROD', true)
    expect(thumbUrl('/api/v1/uploads/listings/l1/clip.mp4', 640)).toMatch(/\/api\/v1\/uploads\/listings\/l1\/clip\.mp4$/)
    expect(thumbUrl('/api/v1/uploads/private/x/deed.jpg', 640)).toMatch(/\/api\/v1\/uploads\/private\/x\/deed\.jpg$/)
    expect(thumbUrl('https://example.com/a.jpg', 640)).toBe('https://example.com/a.jpg')
    expect(thumbUrl('/api/v1/properties/p1/images/i1/file', 640)).toMatch(/\/api\/v1\/properties\/p1\/images\/i1\/file$/)
    expect(thumbUrl(null, 640)).toBe('')
    vi.stubEnv('PROD', false)
    expect(thumbUrl('/api/v1/uploads/properties/p1/a.webp', 640)).toMatch(/\/api\/v1\/uploads\/properties\/p1\/a\.webp$/)
  })

  it('finds the original of a copy', () => {
    expect(originalOfThumb('https://ethiobuildconnect.et/img/1280/properties/p1/a.webp')).toBe('https://ethiobuildconnect.et/api/v1/uploads/properties/p1/a.webp')
    expect(originalOfThumb('/api/v1/uploads/properties/p1/a.webp')).toBeNull()
  })

  it('shows the original when a copy fails, before the picture gives up', () => {
    installThumbFallback()
    const img = document.createElement('img')
    const gaveUp = vi.fn()
    img.addEventListener('error', gaveUp)
    img.src = 'https://ethiobuildconnect.et/img/640/properties/p1/a.webp'
    document.body.appendChild(img)
    img.dispatchEvent(new Event('error'))
    expect(img.src).toBe('https://ethiobuildconnect.et/api/v1/uploads/properties/p1/a.webp')
    expect(gaveUp).not.toHaveBeenCalled()

    img.dispatchEvent(new Event('error'))
    expect(gaveUp).toHaveBeenCalledTimes(1)
    img.remove()
  })
})
