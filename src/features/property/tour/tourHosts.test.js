import { describe, expect, it } from 'vitest'
import { isAllowedTourUrl, tourEmbedUrl, tourHasContent, TOUR_HOSTS } from './tourHosts'

describe('360° tour hosts', () => {
  it('allows https links to the listed hosts and their subdomains', () => {
    expect(TOUR_HOSTS).toContain('kuula.co')
    for (const url of [
      'https://kuula.co/share/collection/7abc',
      'https://my.matterport.com/show/?m=abc123',
      'https://momento360.com/e/u/abc',
      'https://app.cloudpano.com/tours/abc',
      'https://www.theasys.io/viewer/abc',
      'https://panoee.com/abc',
      'https://tourmkr.com/F1abc',
      'https://youtu.be/dQw4w9WgXcQ',
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      'https://tours.kuula.co/abc'
    ]) {
      expect(isAllowedTourUrl(url), url).toBe(true)
    }
  })

  it('refuses other hosts, look-alikes, plain http and junk', () => {
    for (const url of [
      'http://kuula.co/share/abc',
      'https://kuula.co.evil.example/share',
      'https://evilkuula.co/share',
      'https://example.com/tour',
      'https://user:pw@kuula.co/share',
      'javascript:alert(1)',
      'kuula.co/share/abc',
      '',
      null
    ]) {
      expect(isAllowedTourUrl(url), String(url)).toBe(false)
    }
  })

  it('turns YouTube watch and short links into embed links and leaves other hosts as they are', () => {
    expect(tourEmbedUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('https://www.youtube.com/embed/dQw4w9WgXcQ')
    expect(tourEmbedUrl('https://youtu.be/dQw4w9WgXcQ')).toBe('https://www.youtube.com/embed/dQw4w9WgXcQ')
    expect(tourEmbedUrl('https://kuula.co/share/collection/7abc?fs=1')).toBe('https://kuula.co/share/collection/7abc?fs=1')
    expect(tourEmbedUrl('https://example.com/tour')).toBeNull()
  })

  it('knows when a tour has something to show', () => {
    expect(tourHasContent(null)).toBe(false)
    expect(tourHasContent({ externalUrl: null, scenes: [] })).toBe(false)
    expect(tourHasContent({ externalUrl: 'https://example.com/x', scenes: [] })).toBe(false)
    expect(tourHasContent({ externalUrl: 'https://kuula.co/share/x', scenes: [] })).toBe(true)
    expect(tourHasContent({ externalUrl: null, scenes: [{ id: 's1' }] })).toBe(true)
  })
})
