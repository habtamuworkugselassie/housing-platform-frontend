import { reactive } from 'vue'
import { portalOf } from './portalLinks'

/**
 * Detail pages opened from inside the admin portal or the company workspace (a property, a
 * building, a listing, a tender, an organization) open as a closeable pop-up over the page the
 * person is on. The page behind stays where it was; nothing navigates to the public site, and
 * nothing replaces the portal page with the public one.
 *
 * A link opened directly (typed, bookmarked, new tab) has no page to open over and is served by
 * its own route as before.
 */

/** Public route name -> the view the pop-up shows. */
const FRAME_OF = {
  PropertyDetails: 'property',
  BuildingDetails: 'building',
  MarketListing: 'listing',
  TenderDetail: 'tender',
  OrganizationDetail: 'organization',
  OrganizationById: 'organization',
  // An exhibitor following its own reservation (what is due, the agreement).
  ReservationStatus: 'reservationStatus',
  // A company reserving its expo package from the workspace.
  ReservePackage: 'reservePackage',
  // Create forms that used to be pages of their own.
  SubmitProperty: 'submitProperty',
  RegisterCompany: 'registerCompany',
  RegisterAgent: 'registerAgent',
  ProductOrderCreate: 'productOrder',
  PurchaseOrderCreate: 'purchaseOrder',
  // Browsing what is on offer (to buy, to bid on) from inside the workspace.
  Properties: 'browseProperties',
  MarketHub: 'browseMarket',
  MarketProducts: 'browseProducts',
  MarketServices: 'browseServices',
  TenderBoard: 'browseTenders'
}
/** Forms with no record behind them: opened as they are, with nothing in the address to check. */
const NO_PARAMS = new Set(['reservePackage', 'submitProperty', 'registerCompany', 'registerAgent', 'productOrder', 'browseProperties', 'browseMarket', 'browseProducts', 'browseServices', 'browseTenders'])
/** Frames that create something: when one finishes, the page behind is shown afresh. */
export const FORM_FRAMES = new Set(['reservePackage', 'submitProperty', 'registerCompany', 'registerAgent', 'productOrder', 'purchaseOrder'])
const PUBLIC_NAME_OF = Object.fromEntries(Object.entries(FRAME_OF).map(([name, frame]) => [frame, name]))

/** What is open: a stack, so a property opened from an organization goes back to it. */
export const portalDetail = reactive({ stack: [], refresh: 0 })

/**
 * The pop-up a navigation should become, or null to let the navigation through.
 * Returns { frame, name, params, query, portal }.
 */
export function detailFor(to, from, auth) {
  if (!auth?.isAuthenticated) return null
  const portal = portalOf(from)
  if (!portal) return null
  if (portal === 'admin' && !auth.isAdmin) return null
  // A form the person's role may not open is left to the router, which sends them where it always did.
  if (to.meta?.requiresRealtor && !auth.hasRole?.('REALTOR')) return null
  // Either the public page, or its older in-portal twin (/workspace/properties/:id, /admin/view/...).
  // The public route keeps its own name, so an Amharic link stays Amharic in the pop-up.
  const name = to.meta?.frame ? PUBLIC_NAME_OF[to.meta.frame] : to.name
  const frame = to.meta?.frame || FRAME_OF[to.meta?.baseName || to.name]
  if (!name || !PUBLIC_NAME_OF[frame]) return null
  // The public reservation form is the company's own action in its workspace; an admin copies its
  // link instead of opening it (docs/BOUNDARIES.md).
  if (frame === 'reservePackage' && portal === 'admin') return null
  const params = { ...(to.params || {}) }
  if (!NO_PARAMS.has(frame) && !Object.values(params).some(Boolean)) return null
  return { frame, name, params, query: { ...(to.query || {}) }, portal }
}

export function openPortalDetail(detail) {
  portalDetail.stack.push(detail)
}

/** One step back inside the pop-up; closes it when there is nothing to go back to. */
/** The view on top changed its own address (a filter, a tab): same step, new address. */
export function replacePortalDetail(detail) {
  portalDetail.stack.splice(-1, 1, detail)
}

export function backPortalDetail() {
  portalDetail.stack.pop()
}

export function closePortalDetail() {
  portalDetail.stack.splice(0)
}

/** A form in the pop-up has finished: close it and show the page behind with what was just saved. */
export function finishPortalForm() {
  const wasForm = portalDetail.stack.some((d) => FORM_FRAMES.has(d.frame))
  closePortalDetail()
  if (wasForm) portalDetail.refresh++
}
