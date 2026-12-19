import { describe, it, expect } from 'vitest'
import { contentLanguageFor } from './contentLanguage'

describe('asking the server for typed content in Amharic', () => {
  it('asks on a public page read in Amharic', () => {
    expect(contentLanguageFor('/am/marketplace/properties', 'get')).toBe('am')
    expect(contentLanguageFor('/am', 'GET')).toBe('am')
    expect(contentLanguageFor('/am/directory/developers/merit-properties-plc', undefined)).toBe('am')
  })

  it('does not ask on the English site', () => {
    expect(contentLanguageFor('/marketplace/properties', 'get')).toBeNull()
    expect(contentLanguageFor('/amenities', 'get')).toBeNull()
  })

  it('never asks from the workspace or the admin portal, whose forms save the English back', () => {
    expect(contentLanguageFor('/am/workspace/marketplace/listings', 'get')).toBeNull()
    expect(contentLanguageFor('/am/admin/properties', 'get')).toBeNull()
    expect(contentLanguageFor('/am/admin', 'get')).toBeNull()
  })

  it('never asks when something is saved', () => {
    for (const method of ['post', 'put', 'patch', 'delete']) {
      expect(contentLanguageFor('/am/marketplace/properties', method)).toBeNull()
    }
  })
})
