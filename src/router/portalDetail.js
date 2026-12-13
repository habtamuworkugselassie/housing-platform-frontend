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
  // The public forms staff open from the portal: reserve a package, follow a reservation,
  // register a visitor.
  ReservePackage: 'reserve',
  ReservationStatus: 'reservationStatus',
  RegisterVisitor: 'registerVisitor'
}
/** Forms with no record behind them: opened as they are, with nothing in the address to check. */
const NO_PARAMS = new Set(['reserve', 'registerVisitor'])
const PUBLIC_NAME_OF = Object.fromEntries(Object.entries(FRAME_OF).map(([name, frame]) => [frame, name]))

/** What is open: a stack, so a property opened from an organization goes back to it. */
export const portalDetail = reactive({ stack: [] })

/**
 * The pop-up a navigation should become, or null to let the navigation through.
 * Returns { frame, name, params, query, portal }.
 */
export function detailFor(to, from, auth) {
  if (!auth?.isAuthenticated) return null
  const portal = portalOf(from)
  if (!portal) return null
  if (portal === 'admin' && !auth.isAdmin) return null
  // Either the public page, or its older in-portal twin (/workspace/properties/:id, /admin/view/...).
  // The public route keeps its own name, so an Amharic link stays Amharic in the pop-up.
  const name = to.meta?.frame ? PUBLIC_NAME_OF[to.meta.frame] : to.name
  const frame = to.meta?.frame || FRAME_OF[to.meta?.baseName || to.name]
  if (!name || !PUBLIC_NAME_OF[frame]) return null
  if (!frame) return null
  const params = { ...(to.params || {}) }
  if (!NO_PARAMS.has(frame) && !Object.values(params).some(Boolean)) return null
  return { frame, name, params, query: { ...(to.query || {}) }, portal }
}

export function openPortalDetail(detail) {
  portalDetail.stack.push(detail)
}

/** One step back inside the pop-up; closes it when there is nothing to go back to. */
export function backPortalDetail() {
  portalDetail.stack.pop()
}

export function closePortalDetail() {
  portalDetail.stack.splice(0)
}
