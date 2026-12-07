import { describe, it, expect } from 'vitest'
import { workspaceGroups } from './workspaceSections'

const t = (k: string) => k
function auth(roles: string[], organizationId: string | null, isAdmin = false) {
  return { user: { organizationId }, isAdmin, isExhibitor: Boolean(organizationId) && !isAdmin && !roles.includes('REALTOR') && !roles.includes('BANKER'), hasRole: (r: string) => roles.includes(r) }
}

describe('workspaceGroups', () => {
  it('gives a supplier the sell, tenders (bids only), buy and company groups', () => {
    const g = workspaceGroups(auth(['SUPPLIER'], 'o1'), t)
    expect(g.map((x) => x.key)).toEqual(['sell', 'tenders', 'buy', 'company'])
    expect(g[1].items.map((i) => i.key)).toEqual(['bids'])
    expect(g[3].items.map((i) => i.key)).toEqual(['supplier', 'exhibitor'])
  })

  it('gives a developer both tender sides and the property tools', () => {
    const g = workspaceGroups(auth(['REALTOR'], 'o1'), t)
    expect(g.find((x) => x.key === 'tenders')!.items.map((i) => i.key)).toEqual(['myTenders', 'bids'])
    expect(g.find((x) => x.key === 'company')!.items.map((i) => i.key)).toEqual(['buildings', 'submitProperty', 'messages', 'construction'])
  })

  it('gives a plain buyer only the buy group, without the bank-only and seller items', () => {
    const g = workspaceGroups(auth(['BUYER'], null), t)
    expect(g.map((x) => x.key)).toEqual(['buy'])
    expect(g[0].items.map((i) => i.key)).toEqual(['myOrders', 'myQuotes', 'purchases', 'loans'])
  })

  it('gives an admin nothing (admins use the admin portal)', () => {
    expect(workspaceGroups(auth(['ADMIN'], null, true), t)).toEqual([])
  })
})
