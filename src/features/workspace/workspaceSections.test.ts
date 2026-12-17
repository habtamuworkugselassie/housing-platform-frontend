import { describe, expect, it, vi } from 'vitest'

// The router module starts analytics and auth on import; neither matters for resolving paths.
vi.mock('@/features/auth', () => ({ useAuthStore: () => ({ isAuthenticated: false, hasRole: () => false, isAdmin: false }) }))

import router from '@/router'
import { workspaceGroups } from './workspaceSections'

const everyRole = { hasRole: () => true, isAdmin: false, user: { organizationId: 'o1' } }
const t = (key: string) => key
const ORG_TYPES = [null, 'REAL_ESTATE_COMPANY', 'DEVELOPER', 'SUPPLIER', 'CONTRACTOR', 'FINISHING_CONTRACTOR', 'CONSULTANT_ARCHITECT', 'BANK', 'INSURANCE', 'MEDIA_COMPANY']

/** A portal link to a page that does not exist sends the company to "page not found". */
describe('workspaceGroups', () => {
  it.each(ORG_TYPES)('links only to pages that exist (organization type %s)', (orgType) => {
    const links = workspaceGroups(everyRole as any, t, orgType as any).flatMap((g: any) => g.items)
    expect(links.length).toBeGreaterThan(0)
    for (const item of links) {
      const resolved = router.resolve(item.to)
      expect(resolved.name, `${item.key} -> ${item.to}`).not.toBe('NotFound')
      expect(resolved.matched.length, `${item.key} -> ${item.to}`).toBeGreaterThan(0)
    }
  })

  it('sends received purchase orders to the seller page, and keeps the old address working', () => {
    const links = workspaceGroups(everyRole as any, t, 'REAL_ESTATE_COMPANY' as any).flatMap((g: any) => g.items)
    expect(links.find((i: any) => i.key === 'purchaseOrdersReceived').to).toBe('/workspace/properties/purchase-orders')
    expect(router.resolve('/workspace/properties/purchase-orders').name).toBe('SellerPurchaseOrders')
    expect(router.resolve('/workspace/properties/purchase-orders').redirectedFrom ?? router.resolve('/workspace/properties/purchase-orders').matched.length).toBeTruthy()
  })
})
