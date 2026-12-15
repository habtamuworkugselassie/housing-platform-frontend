import { describe, it, expect, vi } from 'vitest'
import api from '@/shared/api/client'
import { constructionApi, quantityChange } from './construction.api'

vi.mock('@/shared/api/client', () => ({ default: { get: vi.fn(), post: vi.fn(), put: vi.fn() } }))

describe('inventory adjustment', () => {
  it('turns add, take away and set into the change in stock', () => {
    expect(quantityChange('ADD', 5, 20)).toBe(5)
    expect(quantityChange('SUBTRACT', 5, 20)).toBe(-5)
    expect(quantityChange('SET', 12, 20)).toBe(-8)
  })

  it('sends the change the way the server takes it: PUT with query parameters', async () => {
    vi.mocked(api.put).mockResolvedValue({ data: {} } as never)
    await constructionApi.adjustInventory('i1', -5, ' Broken bags ')
    expect(api.put).toHaveBeenCalledWith('/material-inventory/i1/adjust', null, { params: { quantityChange: -5, reason: 'Broken bags' } })
    expect(api.post).not.toHaveBeenCalled()
  })
})
