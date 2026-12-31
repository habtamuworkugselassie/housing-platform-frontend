import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const mine = vi.fn()
vi.mock('./api/joinRequests.api', () => ({ joinRequestsApi: { mine: (...a) => mine(...a) } }))

async function fresh(user) {
  vi.resetModules()
  setActivePinia(createPinia())
  const { useAuthStore } = await import('@/features/auth')
  if (user) useAuthStore().setAuth({ accessToken: 't', refreshToken: 'r', email: 'sara@dtt.et', firstName: 'Sara', lastName: 'T', roles: ['REALTOR'], ...user })
  return import('./pendingMembership')
}

describe('membershipReadOnly', () => {
  beforeEach(() => mine.mockReset())

  it('is read-only for an account linked to a company until the server has answered', async () => {
    let answer
    mine.mockReturnValueOnce(new Promise((r) => (answer = r)))
    const m = await fresh({ userId: 'u1', organizationId: 'o1' })
    const loading = m.loadPendingJoinRequest()
    expect(m.membershipReadOnly.value).toBe(true)
    answer(null)
    await loading
    expect(m.membershipReadOnly.value).toBe(false)
  })

  it('never holds back an account with no company (it cannot have a request)', async () => {
    const m = await fresh({ userId: 'u2' })
    expect(m.membershipReadOnly.value).toBe(false)
  })

  it('keeps the last answer while it asks again, then opens once the request is approved', async () => {
    mine.mockResolvedValueOnce({ id: 'j1', status: 'PENDING' })
    const m = await fresh({ userId: 'u1', organizationId: 'o1' })
    await m.loadPendingJoinRequest()
    expect(m.membershipReadOnly.value).toBe(true)

    let answer
    mine.mockReturnValueOnce(new Promise((r) => (answer = r)))
    const again = m.loadPendingJoinRequest()
    expect(m.membershipReadOnly.value).toBe(true)
    answer(null) // approved meanwhile
    await again
    expect(m.membershipReadOnly.value).toBe(false)
  })
})
