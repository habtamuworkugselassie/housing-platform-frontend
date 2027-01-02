import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { moment, toInput, fromInput, today, day } from './deviceTime'

describe('the reader\'s own device time', () => {
  it('reads a moment with no zone as UTC, and one with a zone as it says', () => {
    expect(moment('2026-12-22T16:47:38').toISOString()).toBe('2026-12-22T16:47:38.000Z')
    expect(moment('2026-12-22T16:47:38Z').toISOString()).toBe('2026-12-22T16:47:38.000Z')
    expect(moment('2026-12-22T19:47:38+03:00').toISOString()).toBe('2026-12-22T16:47:38.000Z')
    expect(moment('')).toBeNull()
    expect(moment('nonsense')).toBeNull()
  })

  it('shows a moment in a date-and-time box on the reader\'s clock and sends back the same moment', () => {
    const sent = '2026-12-22T16:47:00Z'
    const shown = toInput(sent)
    const d = new Date(sent)
    expect(shown.slice(11)).toBe(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`)
    expect(fromInput(shown)).toBe('2026-12-22T16:47:00.000Z')
    expect(fromInput('')).toBeNull()
  })

  it('shows a calendar day as that day wherever the reader is, and a moment as a moment', () => {
    const d = day('2026-12-22')
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()]).toEqual([2026, 11, 22, 0])
    expect(day('2026-12-22T16:47:38Z').toISOString()).toBe('2026-12-22T16:47:38.000Z')
    expect(day(null)).toBeNull()
  })

  it('takes today from the reader\'s clock, not from UTC', () => {
    expect(today(new Date(2026, 11, 23, 1, 30))).toBe('2026-12-23')
  })

  it('leaves no screen cutting a date out of UTC text or sending a typed time with no zone', () => {
    const SRC = path.resolve(__dirname, '../..')
    const faults = []
    const walk = (dir) => {
      for (const name of fs.readdirSync(dir)) {
        const file = path.join(dir, name)
        if (fs.statSync(file).isDirectory()) { walk(file); continue }
        if (!/\.(vue|js|ts)$/.test(name) || /\.test\./.test(name) || name === 'deviceTime.js') continue
        const text = fs.readFileSync(file, 'utf8')
        text.split('\n').forEach((line, i) => {
          // Today's date taken from UTC: yesterday until 03:00 in Addis Ababa.
          if (/new Date\(\)\.toISOString\(\)\.(slice|substring|split)\(/.test(line)) faults.push(`${path.relative(SRC, file)}:${i + 1} today from UTC`)
        })
        // A date-and-time box must go through toInput / fromInput.
        if (/type="datetime-local"/.test(text) && !/fromInput/.test(text)) faults.push(`${path.relative(SRC, file)} datetime-local without fromInput`)
      }
    }
    walk(SRC)
    expect(faults).toEqual([])
  })
})
