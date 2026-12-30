import { describe, it, expect } from 'vitest'
import { formatAddress } from './index'

describe('formatAddress', () => {
  it('joins the distinct parts with a comma', () => {
    expect(formatAddress(['Bole Road', 'Addis Ababa', 'Ethiopia'])).toBe('Bole Road, Addis Ababa, Ethiopia')
  })

  it('drops a city/state that repeats the same place', () => {
    expect(formatAddress(['Piassa', 'Addis Ababa', 'Addis Ababa', 'Ethiopia'])).toBe('Piassa, Addis Ababa, Ethiopia')
  })

  it('drops a part the address line already contains (case-insensitive)', () => {
    expect(formatAddress(['Bole, Addis Ababa', 'addis ababa', 'Ethiopia'])).toBe('Bole, Addis Ababa, Ethiopia')
  })

  it('skips blanks and nullish parts', () => {
    expect(formatAddress([null, '', 'Addis Ababa', undefined])).toBe('Addis Ababa')
  })

  it('returns an empty string when nothing is given', () => {
    expect(formatAddress([])).toBe('')
  })
})
