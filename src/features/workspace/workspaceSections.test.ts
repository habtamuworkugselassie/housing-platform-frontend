import { describe, it, expect } from 'vitest'
import { workspaceGroups, portalKind } from './workspaceSections'

const t = (k: string) => k
function auth(roles: string[], organizationId: string | null, isAdmin = false) {
  return { user: { organizationId }, isAdmin, isExhibitor: Boolean(organizationId) && !isAdmin && !roles.includes('REALTOR') && !roles.includes('BANKER'), hasRole: (r: string) => roles.includes(r) }
}
const keys = (g: ReturnType<typeof workspaceGroups>) => g.map((x) => [x.key, x.items.map((i) => i.key)])

describe('portalKind', () => {
  it('maps organization types to portal kinds', () => {
    expect(portalKind('REAL_ESTATE_COMPANY')).toBe('developer')
    expect(portalKind('CONSULTANT_ARCHITECT')).toBe('builder')
    expect(portalKind('BANK')).toBe('bank')
    expect(portalKind(null)).toBe('none')
  })
})

describe('workspaceGroups', () => {
  it('gives a supplier its catalogue, supply, bids, buy and company sections', () => {
    expect(keys(workspaceGroups(auth(['SUPPLIER'], 'o1'), t, 'SUPPLIER'))).toEqual([
      ['sell', ['listings', 'quotes', 'orders']],
      ['tenders', ['bids']],
      ['supply', ['supplier', 'materialOrders', 'inventory']],
      ['buy', ['myOrders', 'myQuotes']],
      ['company', ['companyProfile', 'profile']]
    ])
  })

  it('gives a developer properties, catalogue, both tender sides and construction', () => {
    const g = workspaceGroups(auth(['REALTOR'], 'o1'), t, 'REAL_ESTATE_COMPANY')
    expect(g.map((x) => x.key)).toEqual(['properties', 'sell', 'tenders', 'construction', 'buy', 'company'])
    expect(g[0].items.map((i) => i.key)).toEqual(['propertiesHome', 'submitProperty', 'buildings', 'messages', 'purchaseOrdersReceived'])
    expect(g[2].items.map((i) => i.key)).toEqual(['myTenders', 'bids'])
    expect(g[3].items.map((i) => i.key)).toEqual(['construction', 'projects', 'materialOrders', 'inventory'])
  })

  it('gives a consultant a services group without orders, bids and projects', () => {
    const g = workspaceGroups(auth(['SUPPLIER'], 'o1'), t, 'CONSULTANT_ARCHITECT')
    expect(g.find((x) => x.key === 'sell')!.label).toBe('workspace.groups.services')
    expect(g.find((x) => x.key === 'sell')!.items.map((i) => i.key)).toEqual(['listings', 'quotes'])
    expect(g.find((x) => x.key === 'construction')!.items.map((i) => i.key)).toEqual(['projects', 'materialOrders', 'inventory'])
    expect(g.find((x) => x.key === 'supply')).toBeUndefined()
  })

  it('gives a bank only banking, buy and company', () => {
    expect(keys(workspaceGroups(auth(['BANKER'], 'o1'), t, 'BANK'))).toEqual([
      ['banking', ['banking', 'loanApplications']],
      ['buy', ['myOrders', 'myQuotes']],
      ['company', ['companyProfile', 'profile']]
    ])
  })

  it('falls back to the roles when the type is not known yet', () => {
    const g = workspaceGroups(auth(['REALTOR'], 'o1'), t)
    expect(g.map((x) => x.key)).toContain('properties')
    expect(g.map((x) => x.key)).toContain('construction')
  })

  it('gives a plain buyer only the buy group, and an admin nothing', () => {
    const g = workspaceGroups(auth(['BUYER'], null), t)
    expect(keys(g)).toEqual([['buy', ['myOrders', 'myQuotes', 'purchases', 'loans']]])
    expect(workspaceGroups(auth(['ADMIN'], null, true), t)).toEqual([])
  })
})
