import { describe, it, expect, vi, beforeEach } from 'vitest'
import api from '@/shared/api/client'
import { tourApi, buildingTourApi } from './tour.api'

vi.mock('@/shared/api/client', () => ({
  default: { get: vi.fn(async () => ({ data: {} })), post: vi.fn(async () => ({ data: {} })), patch: vi.fn(async () => ({ data: {} })), delete: vi.fn(async () => ({ data: {} })), put: vi.fn(async () => ({ data: {} })) }
}))

describe('tour API', () => {
  beforeEach(() => vi.clearAllMocks())

  it('a building tour uses the building endpoints, a property tour the property ones', async () => {
    await buildingTourApi.get('b1')
    await buildingTourApi.addScene('b1', new File(['x'], 'p.jpg'), 'Lobby')
    await buildingTourApi.updateScene('b1', 's1', { title: 'Roof' })
    await buildingTourApi.removeScene('b1', 's1')
    await buildingTourApi.setExternalUrl('b1', '')
    await tourApi.get('p1')
    expect(vi.mocked(api.get).mock.calls.map((c) => c[0])).toEqual(['/buildings/b1/tour', '/properties/p1/tour'])
    expect(vi.mocked(api.post).mock.calls[0][0]).toBe('/buildings/b1/tour/scenes')
    expect(vi.mocked(api.patch).mock.calls[0][0]).toBe('/buildings/b1/tour/scenes/s1')
    expect(vi.mocked(api.delete).mock.calls[0][0]).toBe('/buildings/b1/tour/scenes/s1')
    expect(vi.mocked(api.put).mock.calls[0]).toEqual(['/buildings/b1/tour', { externalUrl: null }])
  })
})
