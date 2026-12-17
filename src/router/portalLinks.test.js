import { beforeEach, describe, expect, it } from 'vitest'
import { portalOf } from './portalLinks'
import { backPortalDetail, closePortalDetail, detailFor, finishPortalForm, openPortalDetail, portalDetail } from './portalDetail'

const page = (path, meta = {}) => ({ path, meta, matched: [{}] })
const START = { path: '/', meta: {}, matched: [] }
const user = { isAuthenticated: true, isAdmin: false }
const admin = { isAuthenticated: true, isAdmin: true }
const property = { name: 'PropertyDetails', params: { id: 'p1' }, meta: {} }
const workspace = page('/workspace/properties', { requiresAuth: true, hideLayout: true })

describe('detailFor', () => {
  it('turns a card inside the workspace into a pop-up of the page it points at', () => {
    expect(detailFor(property, workspace, user)).toMatchObject({ frame: 'property', name: 'PropertyDetails', params: { id: 'p1' }, portal: 'workspace' })
    expect(detailFor({ name: 'OrganizationDetail', params: { id: 'o1' }, meta: {} }, workspace, user)).toMatchObject({ frame: 'organization' })
    // A company at its address (/directory/<category>/<name>) and at its old one (/organizations/<id>).
    expect(detailFor({ name: 'OrganizationDetail', params: { category: 'developers', slug: 'merit' }, meta: {} }, workspace, user)).toMatchObject({ frame: 'organization', params: { slug: 'merit' } })
    expect(detailFor({ name: 'OrganizationById', params: { id: 'o1' }, meta: {} }, workspace, user)).toMatchObject({ frame: 'organization' })
    expect(detailFor({ name: 'MarketListing', params: { slug: 'cement-42' }, meta: {} }, workspace, user)).toMatchObject({ frame: 'listing', params: { slug: 'cement-42' } })
    expect(detailFor({ name: 'TenderDetail', params: { reference: 'T-1' }, meta: {} }, workspace, user)).toMatchObject({ frame: 'tender' })
    expect(detailFor({ name: 'BuildingDetails', params: { id: 'b1' }, meta: {} }, workspace, user)).toMatchObject({ frame: 'building' })
  })

  it('does the same in the admin portal, in Amharic, and for the older in-portal addresses', () => {
    const from = page('/admin/enquiries', { requiresAuth: true, hideLayout: true })
    expect(detailFor(property, from, admin)).toMatchObject({ frame: 'property', portal: 'admin' })
    expect(detailFor({ name: 'am:PropertyDetails', params: { id: 'p1' }, meta: { baseName: 'PropertyDetails' } }, page('/am/admin/market'), admin)).toMatchObject({ frame: 'property', name: 'am:PropertyDetails' })
    // /admin/view/listings/:slug and /workspace/properties/:id used to be pages of their own.
    expect(detailFor({ name: 'AdminListingView', params: { slug: 's1' }, meta: { frame: 'listing' } }, from, admin)).toMatchObject({ frame: 'listing', name: 'MarketListing', params: { slug: 's1' } })
    expect(detailFor({ name: 'PortalProperty', params: { id: 'p1' }, meta: { frame: 'property' } }, workspace, user)).toMatchObject({ frame: 'property', name: 'PropertyDetails' })
  })

  it('opens an exhibitor\'s own reservation status in the pop-up, and leaves the public forms to the public', () => {
    const from = page('/admin/sponsorship-reservations', { requiresAuth: true, hideLayout: true })
    expect(detailFor({ name: 'ReservationStatus', params: { reference: 'EBC-1' }, query: { email: 'a@b.c' }, meta: {} }, workspace, user)).toMatchObject({ frame: 'reservationStatus', query: { email: 'a@b.c' } })
    // The public reservation and visitor forms are not opened inside a portal: the admin copies their link.
    expect(detailFor({ name: 'ReservePackage', params: {}, query: {}, meta: {} }, from, admin)).toBeNull()
    // A company reserving its own package from its workspace stays in the workspace (a pop-up).
    expect(detailFor({ name: 'ReservePackage', params: {}, query: {}, meta: {} }, workspace, user)).toMatchObject({ frame: 'reservePackage' })
    expect(detailFor({ name: 'RegisterVisitor', params: {}, meta: {} }, from, admin)).toBeNull()
  })

  it('opens the create forms that used to be pages of their own', () => {
    const realtor = { ...user, hasRole: (r) => r === 'REALTOR' }
    expect(detailFor({ name: 'SubmitProperty', params: {}, query: { buildingId: 'b1' }, meta: { requiresRealtor: true } }, workspace, realtor)).toMatchObject({ frame: 'submitProperty', query: { buildingId: 'b1' } })
    expect(detailFor({ name: 'RegisterCompany', params: {}, meta: {} }, workspace, user)).toMatchObject({ frame: 'registerCompany' })
    expect(detailFor({ name: 'ProductOrderCreate', params: {}, query: { listing: 'cement' }, meta: {} }, workspace, user)).toMatchObject({ frame: 'productOrder' })
    expect(detailFor({ name: 'PurchaseOrderCreate', params: { id: 'p1' }, meta: {} }, workspace, user)).toMatchObject({ frame: 'purchaseOrder' })
    // Someone whose role may not open the form is left to the router.
    expect(detailFor({ name: 'SubmitProperty', params: {}, meta: { requiresRealtor: true } }, workspace, { ...user, hasRole: () => false })).toBeNull()
  })

  it('shows the page behind afresh when a form finishes, not when a detail is closed', () => {
    closePortalDetail()
    const before = portalDetail.refresh
    openPortalDetail({ frame: 'property' })
    finishPortalForm()
    expect(portalDetail.refresh).toBe(before)
    openPortalDetail({ frame: 'submitProperty' })
    finishPortalForm()
    expect(portalDetail.refresh).toBe(before + 1)
    expect(portalDetail.stack).toEqual([])
  })

  it('leaves the public site and direct links alone', () => {
    expect(detailFor(property, START, user)).toBeNull()
    expect(detailFor(property, page('/properties'), user)).toBeNull()
    expect(detailFor(property, workspace, { isAuthenticated: false })).toBeNull()
    expect(detailFor(property, page('/admin'), user)).toBeNull()
    expect(detailFor({ name: 'AdminListingView', params: { slug: 's1' }, meta: { frame: 'listing' } }, START, admin)).toBeNull()
    // Pages that are not a detail page go through.
    expect(detailFor({ name: 'Home', params: {}, meta: {} }, page('/admin'), admin)).toBeNull()
  })
})

describe('the pop-up stack', () => {
  beforeEach(() => closePortalDetail())

  it('goes back one step, and closes all at once', () => {
    openPortalDetail({ frame: 'organization' })
    openPortalDetail({ frame: 'property' })
    backPortalDetail()
    expect(portalDetail.stack.map((d) => d.frame)).toEqual(['organization'])
    openPortalDetail({ frame: 'property' })
    closePortalDetail()
    expect(portalDetail.stack).toEqual([])
  })
})

describe('portalOf', () => {
  it('tells the portals apart', () => {
    expect(portalOf(page('/admin'))).toBe('admin')
    expect(portalOf(page('/administrators'))).toBeNull()
    expect(portalOf(page('/workspace/marketplace/listings', { requiresAuth: true, hideLayout: true }))).toBe('workspace')
    expect(portalOf(page('/login', { hideLayout: true }))).toBeNull()
  })
})
