import { describe, it, expect } from 'vitest'
import { pageOf, pageParams } from './pageQuery'

describe('what the shared table asks the server for', () => {
  it('turns the table’s query into page, size, sort, search and filters', () => {
    expect(pageParams({ page: 2, size: 50, sort: 'createdAt', dir: 'desc', search: 'merit', filters: { status: 'APPROVED', city: '' } })).toEqual({
      page: 2,
      size: 50,
      sort: 'createdAt,desc',
      q: 'merit',
      status: 'APPROVED'
    })
    expect(pageParams({})).toEqual({ page: 0, size: 25 })
    expect(pageParams({ search: 'x' }, { searchParam: 'search' })).toMatchObject({ search: 'x' })
  })

  it('reads a server page, or a plain list, as rows and totals', () => {
    expect(pageOf({ content: [{ id: 1 }], number: 3, totalPages: 9, totalElements: 201 })).toEqual({ rows: [{ id: 1 }], page: 3, totalPages: 9, total: 201 })
    expect(pageOf([{ id: 1 }, { id: 2 }])).toEqual({ rows: [{ id: 1 }, { id: 2 }], page: 0, totalPages: 0, total: 2 })
    expect(pageOf(null).rows).toEqual([])
  })
})
