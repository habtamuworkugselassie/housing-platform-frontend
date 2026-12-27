import { beforeEach, describe, expect, it } from 'vitest'
import { usePropertyCompare } from './usePropertyCompare'

const p = (id: string) => ({ id, title: `P${id}` })

describe('usePropertyCompare', () => {
  beforeEach(() => {
    localStorage.clear()
    usePropertyCompare().clear()
  })

  it('adds, removes and reports membership, kept per browser', () => {
    const c = usePropertyCompare()
    expect(c.toggle(p('1'))).toBe('added')
    expect(c.has('1')).toBe(true)
    expect(c.count.value).toBe(1)
    expect(JSON.parse(localStorage.getItem('ebc.compare.properties')!)).toEqual(['1'])
    expect(c.toggle(p('1'))).toBe('removed')
    expect(c.has('1')).toBe(false)
  })

  it('caps the tray at four', () => {
    const c = usePropertyCompare()
    for (const id of ['1', '2', '3', '4']) c.toggle(p(id))
    expect(c.isFull.value).toBe(true)
    expect(c.toggle(p('5'))).toBe('full')
    expect(c.count.value).toBe(4)
  })
})
