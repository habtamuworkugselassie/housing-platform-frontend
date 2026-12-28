import { describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { categoryOf, companyPath, developerPropertiesPath, propertyPath, buildingPath } from '@/shared/publicPaths'

vi.mock('@/utils/analytics', () => ({ trackPageView: vi.fn() }))

/**
 * Where public records live: companies under /directory/<category>/<name>, properties and
 * buildings on the marketplace. Every address they had before must still lead to them.
 */
describe('public addresses', () => {
  it('puts a company under the directory category of its type, by its name', () => {
    expect(companyPath({ id: 'o1', slug: 'merit-properties-plc', type: 'REAL_ESTATE_COMPANY' })).toBe('/directory/developers/merit-properties-plc')
    expect(companyPath({ id: 'o2', slug: 'abay', type: 'DEVELOPER' })).toBe('/directory/developers/abay')
    expect(companyPath({ id: 'o3', slug: 'cbe', type: 'BANK' })).toBe('/directory/banks/cbe')
    expect(companyPath({ id: 'o4', slug: 'x', type: 'CONSULTANT_ARCHITECT' })).toBe('/directory/consultants-and-architects/x')
    // Only an id: the old address, which leads to the company's own.
    expect(companyPath('o5')).toBe('/organizations/o5')
    expect(companyPath({ id: 'o6' })).toBe('/organizations/o6')
    expect(categoryOf('FINISHING_CONTRACTOR')).toBe('finishing-work')
    expect(propertyPath('p1')).toBe('/marketplace/properties/p1')
    expect(buildingPath('b1')).toBe('/marketplace/buildings/b1')
    expect(developerPropertiesPath({ slug: 'merit-properties-plc' })).toBe('/marketplace/properties?developer=merit-properties-plc')
  })

  it('sends every old address to the new one, in the same language', async () => {
    setActivePinia(createPinia())
    const { default: router } = await import('./index.js')
    const redirectOf = (path) => {
      const to = router.resolve(path)
      const record = to.matched[to.matched.length - 1]
      expect(record?.redirect, path).toBeTypeOf('function')
      return record.redirect(to).path
    }
    expect(redirectOf('/real-estate')).toBe('/marketplace/properties')
    expect(redirectOf('/am/real-estate')).toBe('/am/marketplace/properties')
    expect(redirectOf('/marketplace/real-estate')).toBe('/marketplace/properties')
    expect(redirectOf('/properties')).toBe('/marketplace/properties')
    expect(redirectOf('/properties/p1')).toBe('/marketplace/properties/p1')
    expect(redirectOf('/am/buildings/b1')).toBe('/am/marketplace/buildings/b1')
    expect(redirectOf('/properties/p1/tour')).toBe('/marketplace/properties/p1/tour')
    expect(redirectOf('/buildings/b1/tour')).toBe('/marketplace/buildings/b1/tour')

    expect(router.resolve('/directory/developers/merit-properties-plc').name).toBe('OrganizationDetail')
    expect(router.resolve('/directory/developers').name).toBe('DirectoryCategory')
    expect(router.resolve('/organizations/o1').name).toBe('OrganizationById')
    expect(router.resolve('/marketplace/properties').name).toBe('Properties')
    expect(router.resolve('/marketplace/properties/p1').name).toBe('PropertyDetails')
    expect(router.resolve('/marketplace/buildings/b1').name).toBe('BuildingDetails')
    // Retired pages and portal pages that moved.
    expect(redirectOf('/exhibition')).toBe('/')
    expect(redirectOf('/am/exhibition')).toBe('/am')
    const interest = router.resolve('/register-interest')
    expect(interest.matched.at(-1).redirect(interest)).toMatchObject({ path: '/', hash: '#register' })
    expect(redirectOf('/exhibitors')).toBe('/directory')
    const go = (p) => { const r = router.resolve(p); return r.matched.at(-1).redirect(r) }
    expect(go('/admin/market').path).toBe('/admin/marketplace')
    expect(go('/admin/market/orders/o1').path).toBe('/admin/marketplace/orders/o1')
    expect(go('/seller/listings').path).toBe('/workspace/marketplace/listings')
    expect(go('/seller/orders/o1').path).toBe('/workspace/marketplace/orders/o1')
    expect(go('/seller/payouts').path).toBe('/workspace/marketplace/payouts')
    expect(go('/my/orders/o1?payment=return')).toMatchObject({ path: '/workspace/marketplace/my-orders/o1', query: { payment: 'return' } })
    expect(go('/my/quotes/q1').path).toBe('/workspace/marketplace/my-quotes/q1')
    expect(router.resolve('/workspace/marketplace/my-orders/o1').name).toBe('MyProductOrder')
    expect(router.resolve('/workspace/marketplace/listings/new').name).toBe('SellerListingForm')
    expect(router.resolve('/admin/marketplace').name).toBe('AdminMarket')
    // A signed-out visitor who opens /buildings lands on the public marketplace (which lists
    // buildings), not the private workspace. Signed-in users still get their own buildings page.
    expect(router.resolve('/buildings').matched.at(-1).redirect()).toBe('/marketplace/properties')
    expect(router.resolve('/am/buildings').matched.at(-1).redirect()).toBe('/am/marketplace/properties')
    expect(router.resolve('/workspace/buildings').name).toBe('Buildings')
    // The signed-in purchase form keeps its address.
    expect(router.resolve('/marketplace/properties/p1/purchase').name).toBe('PurchaseOrderCreate')
    expect(redirectOf('/properties/p1/purchase')).toBe('/marketplace/properties/p1/purchase')
    // Signed-in pages that moved into the workspace.
    for (const [from, to] of [
      ['/submit-property', '/workspace/properties/new'],
      ['/seller/purchase-orders/o1', '/workspace/properties/purchase-orders/o1'],
      ['/developer/tenders/t1/edit', '/workspace/my-tenders/t1/edit'],
      ['/bids/t1', '/workspace/bids/t1'],
      ['/construction/dashboard', '/workspace/construction'],
      ['/construction/projects/p1/boq', '/workspace/construction/projects/p1/boq'],
      ['/supplier/dashboard', '/workspace/supply'],
      ['/banking/dashboard', '/workspace/banking'],
      ['/banking/b1/credit-products', '/workspace/banking/b1/credit-products'],
      ['/purchase-orders/o1', '/workspace/purchases/o1'],
      ['/loan-applications', '/workspace/loans'],
      ['/exhibitor', '/workspace/company'],
      ['/profile', '/workspace/profile']
    ]) expect(go(from).path, from).toBe(to)
    expect(router.resolve('/workspace/properties/new').name).toBe('SubmitProperty')
    // Company registration is in the workspace; its old address sends a visitor to make an account first.
    expect(router.resolve('/workspace/register-company').name).toBe('RegisterCompany')
    const reg = router.resolve('/register-company?type=BANK')
    expect(reg.matched.at(-1).redirect(reg)).toMatchObject({ path: '/register', query: { type: 'BANK' } })
    // An admin's own addresses for screens a company also has.
    expect(router.resolve('/admin/profile').name).toBe('AdminProfile')
    expect(router.resolve('/admin/purchase-orders/o1').name).toBe('AdminPurchaseOrder')
    expect(router.resolve('/admin/loans/l1').name).toBe('AdminLoanApplication')
    expect(router.resolve('/workspace/construction/projects/p1').matched.at(-1).redirect).toBeUndefined()
  })
})

describe('links to records', () => {
  it('are built with publicPaths.js, not written with an old address', async () => {
    const fs = await import('node:fs')
    const path = await import('node:path')
    const root = path.resolve(__dirname, '..')
    const files = []
    const walk = (d) => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const p = path.join(d, e.name)
        if (e.isDirectory()) { if (e.name !== 'i18n') walk(p) } else if (/\.(vue|js|ts)$/.test(e.name) && !/\.test\./.test(e.name)) files.push(p)
      }
    }
    walk(root)
    // A page link (not an API call) to /properties/<x>, /buildings/<x> or /organizations/<x>.
    const OLD = /`\/(properties|buildings|organizations)\/\$\{[^}]+\}(\/tour)?`|['"`]\/(real-estate|properties)['"`]/
    const API = /\bapi\b|apiClient|\.(get|put|post|delete|patch)[<(]/
    const found = []
    for (const f of files) {
      if (f.endsWith(path.join('shared', 'publicPaths.js'))) continue
      fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
        if (OLD.test(line) && !API.test(line) && !line.trim().startsWith('//') && !line.trim().startsWith('*') && !/path: '\/(real-estate|properties)'/.test(line)) found.push(`${path.relative(root, f)}:${i + 1}: ${line.trim()}`)
      })
    }
    expect(found).toEqual([])
  })
})

describe('an admin stays in the admin portal', () => {
  it('opens the admin twin of a workspace address', async () => {
    setActivePinia(createPinia())
    const { adminTwin } = await import('./index.js')
    expect(adminTwin('/workspace/profile')).toBe('/admin/profile')
    expect(adminTwin('/workspace/purchases/o1')).toBe('/admin/purchase-orders/o1')
    expect(adminTwin('/workspace/properties/purchase-orders/o1')).toBe('/admin/purchase-orders/o1')
    expect(adminTwin('/workspace/loans/l1')).toBe('/admin/loans/l1')
    expect(adminTwin('/workspace/marketplace/my-orders/o1')).toBe('/admin/marketplace/orders/o1')
    expect(adminTwin('/workspace/marketplace/listings/x')).toBe('/admin/marketplace/listings/x')
    expect(adminTwin('/workspace/buildings')).toBe('/admin/buildings')
    expect(adminTwin('/am/workspace/profile')).toBe('/admin/profile')
    expect(adminTwin('/workspace/bids/t1')).toBe('/admin')
  })
})
