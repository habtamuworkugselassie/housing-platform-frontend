import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/shared/api/client', () => ({ default: { get: vi.fn(), post: vi.fn(), delete: vi.fn() } }))
import api from '@/shared/api/client'
import { isSaved, onAccount, resetFavoritesForTest, savedIds, syncSaved, toggleSaved } from './favorites'

/** A stand-in for the account's list on the server. */
let server = []
let offline = false
const fail = () => Promise.reject(new Error('offline'))

beforeEach(() => {
  localStorage.clear()
  server = []
  offline = false
  vi.mocked(api.get).mockImplementation(() => (offline ? fail() : Promise.resolve({ data: server.map((id) => ({ id })) })))
  vi.mocked(api.post).mockImplementation((url) => {
    if (offline) return fail()
    const id = url.split('/').pop()
    if (!server.includes(id)) server.push(id)
    return Promise.resolve({})
  })
  vi.mocked(api.delete).mockImplementation((url) => {
    if (offline) return fail()
    server = server.filter((id) => id !== url.split('/').pop())
    return Promise.resolve({})
  })
  resetFavoritesForTest()
})

const settle = () => new Promise((r) => setTimeout(r))

/** Saved properties follow the account: saving needs none, signing in matches the two lists. */
describe('saved properties', () => {
  it('a visitor saves in the browser only', async () => {
    expect(toggleSaved('p1')).toBe(true)
    await settle()
    expect(isSaved('p1')).toBe(true)
    expect(JSON.parse(localStorage.getItem('housing_platform_favorites'))).toEqual(['p1'])
    expect(api.post).not.toHaveBeenCalled()
  })

  it('signing in for the first time joins the two lists, losing nothing', async () => {
    toggleSaved('p2')
    toggleSaved('p1')
    server = ['p2', 'p9']
    await onAccount('u1')
    expect(savedIds.value).toEqual(['p1', 'p2', 'p9'])
    expect(server).toEqual(['p2', 'p9', 'p1'])
  })

  it('once matched, the account is the list: a removal elsewhere reaches this browser', async () => {
    localStorage.setItem('housing_platform_favorites', JSON.stringify(['p1', 'p2']))
    localStorage.setItem('housing_platform_favorites_user', JSON.stringify('u1'))
    resetFavoritesForTest()
    server = ['p2', 'p5']
    await onAccount('u1')
    expect(savedIds.value).toEqual(['p2', 'p5'])
    expect(server).toEqual(['p2', 'p5']) // p1 is not put back
  })

  it('a signed-in save or removal is sent to the account', async () => {
    server = ['p1']
    await onAccount('u1')
    toggleSaved('p2')
    toggleSaved('p1')
    await settle()
    expect(server).toEqual(['p2'])
  })

  it('a change made offline is kept and sent at the next sync', async () => {
    server = ['p1']
    await onAccount('u1')
    offline = true
    toggleSaved('p7')
    toggleSaved('p1')
    await settle()
    await syncSaved() // still offline: the browser's list stands
    expect(savedIds.value).toEqual(['p7'])

    offline = false
    await syncSaved()
    expect(server).toEqual(['p7'])
    expect(savedIds.value).toEqual(['p7'])
    expect(JSON.parse(localStorage.getItem('housing_platform_favorites_pending'))).toEqual({})
  })

  it('signing out empties the browser, so the next person does not inherit the list', async () => {
    toggleSaved('p1')
    await onAccount('u1')
    await onAccount(null)
    expect(savedIds.value).toEqual([])
    expect(server).toEqual(['p1']) // still in the account

    server = ['p4']
    await onAccount('u2')
    expect(savedIds.value).toEqual(['p4'])
  })
})
