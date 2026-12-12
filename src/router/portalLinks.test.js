import { describe, expect, it } from 'vitest'
import { portalOf, portalPathFor } from './portalLinks'

const page = (path, meta = {}) => ({ path, meta, matched: [{}] })
const START = { path: '/', meta: {}, matched: [] }
const user = { isAuthenticated: true, isAdmin: false }
const admin = { isAuthenticated: true, isAdmin: true }
const property = { name: 'PropertyDetails', params: { id: 'p1' }, meta: {} }

describe('portalPathFor', () => {
  it('keeps a workspace user inside the workspace when a card points at a public page', () => {
    const from = page('/workspace/properties', { requiresAuth: true, hideLayout: true })
    expect(portalPathFor(property, from, user)).toBe('/workspace/properties/p1')
    expect(portalPathFor({ name: 'OrganizationDetail', params: { id: 'o1' }, meta: {} }, from, user)).toBe('/workspace/organizations/o1')
    expect(portalPathFor({ name: 'MarketListing', params: { slug: 'cement-42' }, meta: {} }, from, user)).toBe('/workspace/listings/cement-42')
    expect(portalPathFor({ name: 'TenderDetail', params: { reference: 'T-1' }, meta: {} }, from, user)).toBe('/workspace/tenders/T-1')
  })

  it('keeps an admin inside the admin portal', () => {
    expect(portalPathFor(property, page('/admin/enquiries', { requiresAuth: true, hideLayout: true }), admin)).toBe('/admin/view/properties/p1')
    // Also from an admin page that is itself an in-portal view, and in Amharic.
    expect(portalPathFor({ name: 'am:PropertyDetails', params: { id: 'p1' }, meta: { baseName: 'PropertyDetails' } }, page('/am/admin/view/buildings/b1'), admin)).toBe('/admin/view/properties/p1')
  })

  it('leaves the public site alone', () => {
    // Opened directly, from a public page, or signed out.
    expect(portalPathFor(property, START, user)).toBeNull()
    expect(portalPathFor(property, page('/properties'), user)).toBeNull()
    expect(portalPathFor(property, page('/workspace', { requiresAuth: true, hideLayout: true }), { isAuthenticated: false })).toBeNull()
    // Pages with no in-portal twin go through.
    expect(portalPathFor({ name: 'PropertyList', params: {}, meta: {} }, page('/admin'), admin)).toBeNull()
  })

  it('tells the portals apart', () => {
    expect(portalOf(page('/admin'))).toBe('admin')
    expect(portalOf(page('/administrators'))).toBeNull()
    expect(portalOf(page('/seller/listings', { requiresAuth: true, hideLayout: true }))).toBe('workspace')
    expect(portalOf(page('/login', { hideLayout: true }))).toBeNull()
  })
})
